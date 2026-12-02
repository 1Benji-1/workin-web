-- ==============================================================================
-- WORKIN v3 — FASE 1 (PARTE B):
-- Billetera Interna (BOB/USD), Escrow v3 (Comisión Dividida 5% + 5%, Hitos,
-- Adaptadores QR/Tarjeta/Solana), Disputas Endurecidas (Doble Regla Financiera),
-- Propuestas Formales, Entregas/Revisiones, Auto-aprobación y Backoffice Admin
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. BILLETERA INTERNA (Wallets, Ledger de Transacciones y Solicitudes de Retiro)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    currency TEXT NOT NULL CHECK (currency IN ('BOB', 'USD')),
    available_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (available_balance >= 0),
    escrow_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (escrow_balance >= 0),
    total_earned NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (total_earned >= 0),
    total_withdrawn NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (total_withdrawn >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, currency)
);

CREATE TABLE IF NOT EXISTS public.wallet_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    milestone_id UUID REFERENCES public.order_milestones(id) ON DELETE SET NULL,
    type TEXT NOT NULL CHECK (type IN (
        'escrow_hold',
        'escrow_release',
        'escrow_refund_wallet',
        'escrow_refund_external',
        'withdrawal_request',
        'withdrawal_completed',
        'withdrawal_rejected',
        'platform_fee',
        'wallet_payment'
    )),
    amount NUMERIC(12, 2) NOT NULL,
    currency TEXT NOT NULL CHECK (currency IN ('BOB', 'USD')),
    description TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.withdrawal_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    currency TEXT NOT NULL CHECK (currency IN ('BOB', 'USD')),
    method TEXT NOT NULL CHECK (method IN ('banco_bolivia', 'qr_simple', 'solana_usdc')),
    destination_details JSONB NOT NULL DEFAULT '{}'::jsonb,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'completed', 'rejected')),
    processed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    admin_notes TEXT,
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wallets_user ON public.wallets(user_id);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_user ON public.wallet_transactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_wallet ON public.wallet_transactions(wallet_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_user ON public.withdrawal_requests(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_withdrawal_requests_status ON public.withdrawal_requests(status);

DROP TRIGGER IF EXISTS trg_wallets_updated_at ON public.wallets;
CREATE TRIGGER trg_wallets_updated_at
    BEFORE UPDATE ON public.wallets
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_withdrawal_requests_updated_at ON public.withdrawal_requests;
CREATE TRIGGER trg_withdrawal_requests_updated_at
    BEFORE UPDATE ON public.withdrawal_requests
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawal_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "wallets_select_own_or_support" ON public.wallets;
CREATE POLICY "wallets_select_own_or_support"
    ON public.wallets FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id OR public.is_support_or_admin(auth.uid()));

DROP POLICY IF EXISTS "wallet_transactions_select_own_or_support" ON public.wallet_transactions;
CREATE POLICY "wallet_transactions_select_own_or_support"
    ON public.wallet_transactions FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id OR public.is_support_or_admin(auth.uid()));

DROP POLICY IF EXISTS "withdrawal_requests_select_own_or_support" ON public.withdrawal_requests;
CREATE POLICY "withdrawal_requests_select_own_or_support"
    ON public.withdrawal_requests FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id OR public.is_support_or_admin(auth.uid()));

-- Helper SECURITY DEFINER para garantizar que exista la billetera (BOB o USD)
CREATE OR REPLACE FUNCTION public.ensure_user_wallet(p_user_id UUID, p_currency TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_wallet_id UUID;
BEGIN
    INSERT INTO public.wallets (user_id, currency)
    VALUES (p_user_id, p_currency)
    ON CONFLICT (user_id, currency) DO NOTHING;

    SELECT id INTO v_wallet_id
    FROM public.wallets
    WHERE user_id = p_user_id AND currency = p_currency;

    RETURN v_wallet_id;
END;
$$;

-- ------------------------------------------------------------------------------
-- 2. EXTENSIÓN DE TABLAS FINANCIERAS Y DISPUTAS PARA v3 (5% + 5%, HITOS, BOB/USD)
-- ------------------------------------------------------------------------------
ALTER TABLE public.payments
    ADD COLUMN IF NOT EXISTS milestone_id UUID REFERENCES public.order_milestones(id) ON DELETE CASCADE;

ALTER TABLE public.escrow_holds
    ADD COLUMN IF NOT EXISTS milestone_id UUID REFERENCES public.order_milestones(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'BOB' CHECK (currency IN ('BOB', 'USD')),
    ADD COLUMN IF NOT EXISTS subtotal NUMERIC(10, 2),
    ADD COLUMN IF NOT EXISTS client_fee NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS freelancer_fee NUMERIC(10, 2) NOT NULL DEFAULT 0.00;

-- Reemplazar UNIQUE (order_id) por índices únicos parciales para soportar múltiples hitos por orden
ALTER TABLE public.escrow_holds DROP CONSTRAINT IF EXISTS escrow_holds_order_id_key;
CREATE UNIQUE INDEX IF NOT EXISTS idx_escrow_holds_unique_single_order
    ON public.escrow_holds(order_id) WHERE milestone_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_escrow_holds_unique_milestone
    ON public.escrow_holds(milestone_id) WHERE milestone_id IS NOT NULL;

ALTER TABLE public.payouts
    ADD COLUMN IF NOT EXISTS milestone_id UUID REFERENCES public.order_milestones(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'BOB' CHECK (currency IN ('BOB', 'USD'));

ALTER TABLE public.platform_fees
    ADD COLUMN IF NOT EXISTS milestone_id UUID REFERENCES public.order_milestones(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'BOB' CHECK (currency IN ('BOB', 'USD')),
    ADD COLUMN IF NOT EXISTS client_fee_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS freelancer_fee_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00;

ALTER TABLE public.platform_fees
    ALTER COLUMN fee_percentage SET DEFAULT 10.00;

ALTER TABLE public.disputes
    ADD COLUMN IF NOT EXISTS milestone_id UUID REFERENCES public.order_milestones(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS evidence_attachments JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.dispute_resolutions
    ADD COLUMN IF NOT EXISTS refund_destination TEXT NOT NULL DEFAULT 'wallet'
        CHECK (refund_destination IN ('wallet', 'external')),
    ADD COLUMN IF NOT EXISTS client_refund_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS freelancer_payout_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS platform_retained_fee NUMERIC(10, 2) NOT NULL DEFAULT 0.00;

-- ------------------------------------------------------------------------------
-- 3. RPCs DE PROPUESTAS FORMALES Y PROYECTOS ABIERTOS
-- ------------------------------------------------------------------------------

-- 3.1 Aceptar Propuesta Formal del Chat → Crea Orden (pago único o hitos) en 'esperando_pago'
CREATE OR REPLACE FUNCTION public.accept_chat_proposal(p_proposal_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_prop public.chat_proposals%ROWTYPE;
    v_settings public.platform_settings%ROWTYPE;
    v_order_id UUID;
    v_client_fee NUMERIC(10, 2);
    v_freelancer_fee NUMERIC(10, 2);
    v_total_charged NUMERIC(10, 2);
    v_freelancer_net NUMERIC(10, 2);
    v_milestone JSONB;
    v_pos INTEGER := 0;
    v_m_sub NUMERIC(10, 2);
    v_m_cf NUMERIC(10, 2);
    v_m_ff NUMERIC(10, 2);
    v_deliv TEXT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuario no autenticado.';
    END IF;

    SELECT * INTO v_prop FROM public.chat_proposals WHERE id = p_proposal_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Propuesta no encontrada.';
    END IF;

    IF v_prop.client_id != v_user_id THEN
        RAISE EXCEPTION 'Solo el cliente destinatario puede aceptar la propuesta.';
    END IF;

    IF v_prop.status != 'pending' THEN
        RAISE EXCEPTION 'Esta propuesta ya fue procesada (estado: %).', v_prop.status;
    END IF;

    SELECT * INTO v_settings FROM public.platform_settings WHERE id = 'default';

    v_client_fee := ROUND(v_prop.subtotal * v_settings.client_fee_rate, 2);
    v_freelancer_fee := ROUND(v_prop.subtotal * v_settings.freelancer_fee_rate, 2);
    v_total_charged := v_prop.subtotal + v_client_fee;
    v_freelancer_net := v_prop.subtotal - v_freelancer_fee;

    INSERT INTO public.orders (
        client_id,
        freelancer_id,
        service_id,
        title,
        description,
        currency,
        subtotal,
        client_fee,
        freelancer_fee,
        price,
        freelancer_price,
        commission_amount,
        exchange_rate_snapshot,
        delivery_days,
        revisions_included,
        payment_mode,
        status,
        agreed_at,
        payment_activated_at
    ) VALUES (
        v_prop.client_id,
        v_prop.freelancer_id,
        v_prop.service_id,
        v_prop.title,
        v_prop.description,
        v_prop.currency,
        v_prop.subtotal,
        v_client_fee,
        v_freelancer_fee,
        v_total_charged,
        v_freelancer_net,
        v_client_fee + v_freelancer_fee,
        v_settings.usd_to_bob_rate,
        v_prop.delivery_days,
        v_prop.revisions_included,
        v_prop.payment_mode,
        'esperando_pago',
        now(),
        now()
    ) RETURNING id INTO v_order_id;

    -- Insertar entregables como requerimientos
    IF jsonb_typeof(v_prop.deliverables) = 'array' THEN
        FOR v_deliv IN SELECT jsonb_array_elements_text(v_prop.deliverables)
        LOOP
            IF trim(v_deliv) <> '' THEN
                INSERT INTO public.order_requirements (order_id, description, is_completed)
                VALUES (v_order_id, trim(v_deliv), false);
            END IF;
        END LOOP;
    END IF;

    -- Insertar hitos si el modo es 'milestones'
    IF v_prop.payment_mode = 'milestones' AND jsonb_typeof(v_prop.milestones) = 'array' AND jsonb_array_length(v_prop.milestones) > 0 THEN
        FOR v_milestone IN SELECT jsonb_array_elements(v_prop.milestones)
        LOOP
            v_pos := v_pos + 1;
            v_m_sub := ROUND((v_milestone->>'subtotal')::NUMERIC, 2);
            v_m_cf := ROUND(v_m_sub * v_settings.client_fee_rate, 2);
            v_m_ff := ROUND(v_m_sub * v_settings.freelancer_fee_rate, 2);

            INSERT INTO public.order_milestones (
                order_id,
                position,
                title,
                description,
                subtotal,
                client_fee,
                freelancer_fee,
                total_charged,
                freelancer_net,
                currency,
                delivery_days,
                status
            ) VALUES (
                v_order_id,
                v_pos,
                coalesce(v_milestone->>'title', 'Hito ' || v_pos),
                v_milestone->>'description',
                v_m_sub,
                v_m_cf,
                v_m_ff,
                v_m_sub + v_m_cf,
                v_m_sub - v_m_ff,
                v_prop.currency,
                coalesce((v_milestone->>'delivery_days')::INTEGER, 3),
                CASE WHEN v_pos = 1 THEN 'esperando_pago' ELSE 'pendiente' END
            );
        END LOOP;
    END IF;

    -- Vincular conversación a la orden si aún no tiene una
    UPDATE public.conversations
    SET order_id = COALESCE(order_id, v_order_id),
        updated_at = now()
    WHERE id = v_prop.conversation_id;

    UPDATE public.chat_proposals
    SET status = 'accepted',
        resulting_order_id = v_order_id,
        updated_at = now()
    WHERE id = p_proposal_id;

    INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, comment)
    VALUES (
        v_order_id,
        NULL,
        'esperando_pago',
        v_user_id,
        'Propuesta formal aceptada por el cliente (' || v_prop.currency || ' ' || v_prop.subtotal || ' + 5% Protección Escrow = ' || v_prop.currency || ' ' || v_total_charged || ').'
    );

    RETURN jsonb_build_object(
        'success', true,
        'order_id', v_order_id,
        'proposal_id', p_proposal_id,
        'total_charged', v_total_charged,
        'currency', v_prop.currency
    );
END;
$$;

-- 3.2 Aceptar Postulación en Proyecto Abierto → Crea Orden en 'esperando_pago'
CREATE OR REPLACE FUNCTION public.accept_project_proposal(p_proposal_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_prop public.project_proposals%ROWTYPE;
    v_proj public.open_projects%ROWTYPE;
    v_settings public.platform_settings%ROWTYPE;
    v_order_id UUID;
    v_client_fee NUMERIC(10, 2);
    v_freelancer_fee NUMERIC(10, 2);
    v_total_charged NUMERIC(10, 2);
    v_freelancer_net NUMERIC(10, 2);
    v_milestone JSONB;
    v_pos INTEGER := 0;
    v_m_sub NUMERIC(10, 2);
    v_m_cf NUMERIC(10, 2);
    v_m_ff NUMERIC(10, 2);
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuario no autenticado.';
    END IF;

    SELECT * INTO v_prop FROM public.project_proposals WHERE id = p_proposal_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Postulación no encontrada.';
    END IF;

    SELECT * INTO v_proj FROM public.open_projects WHERE id = v_prop.project_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Proyecto no encontrado.';
    END IF;

    IF v_proj.client_id != v_user_id THEN
        RAISE EXCEPTION 'Solo el dueño del proyecto puede aceptar una postulación.';
    END IF;

    IF v_proj.status != 'open' OR v_prop.status != 'pending' THEN
        RAISE EXCEPTION 'El proyecto o la postulación ya no están disponibles.';
    END IF;

    SELECT * INTO v_settings FROM public.platform_settings WHERE id = 'default';

    v_client_fee := ROUND(v_prop.proposed_price * v_settings.client_fee_rate, 2);
    v_freelancer_fee := ROUND(v_prop.proposed_price * v_settings.freelancer_fee_rate, 2);
    v_total_charged := v_prop.proposed_price + v_client_fee;
    v_freelancer_net := v_prop.proposed_price - v_freelancer_fee;

    INSERT INTO public.orders (
        client_id,
        freelancer_id,
        project_id,
        proposal_id,
        title,
        description,
        currency,
        subtotal,
        client_fee,
        freelancer_fee,
        price,
        freelancer_price,
        commission_amount,
        exchange_rate_snapshot,
        delivery_days,
        revisions_included,
        payment_mode,
        status,
        agreed_at,
        payment_activated_at
    ) VALUES (
        v_proj.client_id,
        v_prop.freelancer_id,
        v_proj.id,
        v_prop.id,
        v_proj.title,
        v_proj.description || E'\n\n--- Propuesta aceptada ---\n' || v_prop.cover_letter,
        v_prop.currency,
        v_prop.proposed_price,
        v_client_fee,
        v_freelancer_fee,
        v_total_charged,
        v_freelancer_net,
        v_client_fee + v_freelancer_fee,
        v_settings.usd_to_bob_rate,
        v_prop.delivery_days,
        v_prop.revisions_included,
        v_prop.payment_mode,
        'esperando_pago',
        now(),
        now()
    ) RETURNING id INTO v_order_id;

    IF v_prop.payment_mode = 'milestones' AND jsonb_typeof(v_prop.milestones_plan) = 'array' AND jsonb_array_length(v_prop.milestones_plan) > 0 THEN
        FOR v_milestone IN SELECT jsonb_array_elements(v_prop.milestones_plan)
        LOOP
            v_pos := v_pos + 1;
            v_m_sub := ROUND((v_milestone->>'subtotal')::NUMERIC, 2);
            v_m_cf := ROUND(v_m_sub * v_settings.client_fee_rate, 2);
            v_m_ff := ROUND(v_m_sub * v_settings.freelancer_fee_rate, 2);

            INSERT INTO public.order_milestones (
                order_id, position, title, description,
                subtotal, client_fee, freelancer_fee, total_charged, freelancer_net,
                currency, delivery_days, status
            ) VALUES (
                v_order_id, v_pos, coalesce(v_milestone->>'title', 'Hito ' || v_pos), v_milestone->>'description',
                v_m_sub, v_m_cf, v_m_ff, v_m_sub + v_m_cf, v_m_sub - v_m_ff,
                v_prop.currency, coalesce((v_milestone->>'delivery_days')::INTEGER, 3),
                CASE WHEN v_pos = 1 THEN 'esperando_pago' ELSE 'pendiente' END
            );
        END LOOP;
    END IF;

    UPDATE public.project_proposals SET status = 'accepted', updated_at = now() WHERE id = p_proposal_id;
    UPDATE public.project_proposals SET status = 'rejected', updated_at = now() WHERE project_id = v_proj.id AND id != p_proposal_id AND status = 'pending';

    UPDATE public.open_projects
    SET status = 'in_progress',
        accepted_proposal_id = p_proposal_id,
        updated_at = now()
    WHERE id = v_proj.id;

    INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, comment)
    VALUES (v_order_id, NULL, 'esperando_pago', v_user_id, 'Postulación aceptada en proyecto abierto. Orden lista para depósito Escrow.');

    INSERT INTO public.notifications (user_id, title, message, type, data)
    VALUES (
        v_prop.freelancer_id,
        '¡Tu postulación fue aceptada! 🎉',
        'El cliente eligió tu propuesta para "' || v_proj.title || '". Esperando depósito en Escrow.',
        'order_status',
        jsonb_build_object('order_id', v_order_id, 'url', '/orders/' || v_order_id)
    );

    RETURN jsonb_build_object(
        'success', true,
        'order_id', v_order_id,
        'project_id', v_proj.id
    );
END;
$$;

-- ------------------------------------------------------------------------------
-- 4. ESCROW v3 (5% CLIENTE + 5% FREELANCER, BOB/USD, HITOS Y BILLETERA)
-- ------------------------------------------------------------------------------

-- 4.1 Activar pago en orden directa (modelo 5% + 5%)
DROP FUNCTION IF EXISTS public.activate_order_payment(UUID, NUMERIC);
CREATE OR REPLACE FUNCTION public.activate_order_payment(
    p_order_id UUID,
    p_freelancer_price NUMERIC,
    p_currency TEXT DEFAULT 'BOB'
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_order public.orders%ROWTYPE;
    v_settings public.platform_settings%ROWTYPE;
    v_client_fee NUMERIC(10, 2);
    v_freelancer_fee NUMERIC(10, 2);
    v_total NUMERIC(10, 2);
    v_net NUMERIC(10, 2);
    v_min_allowed NUMERIC(10, 2);
    v_currency TEXT;
    v_user_id UUID;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuario no autenticado.';
    END IF;

    v_currency := UPPER(COALESCE(p_currency, 'BOB'));
    IF v_currency NOT IN ('BOB', 'USD') THEN
        RAISE EXCEPTION 'Moneda no soportada (usa BOB o USD).';
    END IF;

    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Orden % no encontrada.', p_order_id;
    END IF;

    IF v_order.freelancer_id != v_user_id THEN
        RAISE EXCEPTION 'Solo el freelancer de la orden puede activar el pago.';
    END IF;

    IF v_order.status NOT IN ('pendiente_acuerdo', 'acordado') THEN
        RAISE EXCEPTION 'La orden no está en un estado válido para activar el pago (estado actual: %).', v_order.status;
    END IF;

    SELECT * INTO v_settings FROM public.platform_settings WHERE id = 'default';
    v_min_allowed := CASE WHEN v_currency = 'USD' THEN v_settings.min_order_usd ELSE v_settings.min_order_bob END;

    IF p_freelancer_price < v_min_allowed THEN
        RAISE EXCEPTION 'El monto mínimo permitido es % %.', v_currency, v_min_allowed;
    END IF;

    v_client_fee := ROUND(p_freelancer_price * v_settings.client_fee_rate, 2);
    v_freelancer_fee := ROUND(p_freelancer_price * v_settings.freelancer_fee_rate, 2);
    v_total := p_freelancer_price + v_client_fee;
    v_net := p_freelancer_price - v_freelancer_fee;

    UPDATE public.orders
    SET currency = v_currency,
        subtotal = p_freelancer_price,
        client_fee = v_client_fee,
        freelancer_fee = v_freelancer_fee,
        price = v_total,
        freelancer_price = v_net,
        commission_amount = v_client_fee + v_freelancer_fee,
        exchange_rate_snapshot = v_settings.usd_to_bob_rate,
        status = 'esperando_pago',
        agreed_at = now(),
        payment_activated_at = now(),
        updated_at = now()
    WHERE id = p_order_id
    RETURNING * INTO v_order;

    INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, comment)
    VALUES (
        p_order_id,
        'pendiente_acuerdo',
        'esperando_pago',
        v_user_id,
        'Precio acordado fijado en ' || v_currency || ' ' || p_freelancer_price || ' (+5% Protección Escrow cliente: ' || v_currency || ' ' || v_client_fee || ' · Total: ' || v_currency || ' ' || v_total || ').'
    );

    RETURN v_order;
END;
$$;

-- 4.2 Depositar fondos en Escrow (soporta pago único, hitos, QR Bolivia, Tarjeta/Stripe, Solana/USDC y Billetera WorkIn)
DROP FUNCTION IF EXISTS public.process_simulated_escrow_payment(UUID, TEXT);
CREATE OR REPLACE FUNCTION public.process_simulated_escrow_payment(
    p_order_id UUID,
    p_payment_method TEXT DEFAULT 'qr_bolivia',
    p_milestone_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_order public.orders%ROWTYPE;
    v_milestone public.order_milestones%ROWTYPE;
    v_settings public.platform_settings%ROWTYPE;
    v_payment_id UUID;
    v_escrow_id UUID;
    v_user_id UUID;
    v_currency TEXT;
    v_subtotal NUMERIC(10, 2);
    v_client_fee NUMERIC(10, 2);
    v_freelancer_fee NUMERIC(10, 2);
    v_total_charged NUMERIC(10, 2);
    v_net_amount NUMERIC(10, 2);
    v_total_fee NUMERIC(10, 2);
    v_fl_wallet_id UUID;
    v_cl_wallet_id UUID;
    v_cl_available NUMERIC(12, 2);
    v_provider_label TEXT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuario no autenticado.';
    END IF;

    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Orden % no encontrada.', p_order_id;
    END IF;

    IF v_order.client_id != v_user_id THEN
        RAISE EXCEPTION 'Solo el cliente de la orden puede realizar el depósito.';
    END IF;

    SELECT * INTO v_settings FROM public.platform_settings WHERE id = 'default';

    IF p_milestone_id IS NOT NULL THEN
        SELECT * INTO v_milestone
        FROM public.order_milestones
        WHERE id = p_milestone_id AND order_id = p_order_id
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Hito no encontrado para esta orden.';
        END IF;

        IF v_milestone.status != 'esperando_pago' THEN
            RAISE EXCEPTION 'El hito no está en estado esperando_pago (estado actual: %).', v_milestone.status;
        END IF;

        IF EXISTS (SELECT 1 FROM public.escrow_holds WHERE milestone_id = p_milestone_id) THEN
            RAISE EXCEPTION 'Ya existe una retención en custodia para este hito.';
        END IF;

        v_currency := v_milestone.currency;
        v_subtotal := v_milestone.subtotal;
        v_client_fee := v_milestone.client_fee;
        v_freelancer_fee := v_milestone.freelancer_fee;
        v_total_charged := v_milestone.total_charged;
        v_net_amount := v_milestone.freelancer_net;
        v_total_fee := v_client_fee + v_freelancer_fee;
    ELSE
        IF v_order.status != 'esperando_pago' THEN
            RAISE EXCEPTION 'La orden no está en estado esperando_pago (estado actual: %).', v_order.status;
        END IF;

        IF EXISTS (SELECT 1 FROM public.escrow_holds WHERE order_id = p_order_id AND milestone_id IS NULL) THEN
            RAISE EXCEPTION 'Ya existe una retención en custodia para esta orden.';
        END IF;

        v_currency := COALESCE(v_order.currency, 'BOB');
        IF v_order.subtotal IS NOT NULL AND v_order.subtotal > 0 THEN
            v_subtotal := v_order.subtotal;
            v_client_fee := COALESCE(v_order.client_fee, ROUND(v_subtotal * v_settings.client_fee_rate, 2));
            v_freelancer_fee := COALESCE(v_order.freelancer_fee, ROUND(v_subtotal * v_settings.freelancer_fee_rate, 2));
            v_total_charged := COALESCE(v_order.price, v_subtotal + v_client_fee);
            v_net_amount := v_subtotal - v_freelancer_fee;
        ELSE
            -- Compatibilidad con órdenes creadas con solo price
            v_subtotal := COALESCE(v_order.price, 0);
            v_client_fee := ROUND(v_subtotal * v_settings.client_fee_rate, 2);
            v_freelancer_fee := ROUND(v_subtotal * v_settings.freelancer_fee_rate, 2);
            v_total_charged := v_subtotal + v_client_fee;
            v_net_amount := v_subtotal - v_freelancer_fee;

            UPDATE public.orders
            SET subtotal = v_subtotal,
                client_fee = v_client_fee,
                freelancer_fee = v_freelancer_fee,
                price = v_total_charged,
                freelancer_price = v_net_amount,
                commission_amount = v_client_fee + v_freelancer_fee
            WHERE id = p_order_id;
        END IF;
        v_total_fee := v_client_fee + v_freelancer_fee;
    END IF;

    -- Si paga con saldo de Billetera WorkIn, verificar y descontar
    IF p_payment_method = 'wallet_balance' THEN
        v_cl_wallet_id := public.ensure_user_wallet(v_user_id, v_currency);
        SELECT available_balance INTO v_cl_available FROM public.wallets WHERE id = v_cl_wallet_id FOR UPDATE;
        IF v_cl_available < v_total_charged THEN
            RAISE EXCEPTION 'Saldo insuficiente en tu Billetera WorkIn (% disponible, % requerido).', v_cl_available, v_total_charged;
        END IF;

        UPDATE public.wallets
        SET available_balance = available_balance - v_total_charged,
            updated_at = now()
        WHERE id = v_cl_wallet_id;

        INSERT INTO public.wallet_transactions (wallet_id, user_id, order_id, milestone_id, type, amount, currency, description)
        VALUES (
            v_cl_wallet_id, v_user_id, p_order_id, p_milestone_id,
            'wallet_payment', -v_total_charged, v_currency,
            'Pago de Escrow desde Billetera WorkIn para "' || v_order.title || '"'
        );
    END IF;

    v_provider_label := CASE p_payment_method
        WHEN 'qr_bolivia' THEN 'simulado_qr_bolivia'
        WHEN 'stripe_card' THEN 'simulado_stripe'
        WHEN 'solana_usdc' THEN 'simulado_solana_usdc'
        WHEN 'wallet_balance' THEN 'workin_wallet'
        ELSE 'simulado'
    END;

    -- 1. Registrar pago
    INSERT INTO public.payments (
        order_id, milestone_id, client_id, amount, currency, status, payment_provider, provider_transaction_id
    ) VALUES (
        p_order_id, p_milestone_id, v_user_id, v_total_charged, v_currency,
        'held_in_escrow', v_provider_label, 'sim_tx_' || substr(gen_random_uuid()::text, 1, 16)
    ) RETURNING id INTO v_payment_id;

    -- 2. Registrar retención en Escrow
    INSERT INTO public.escrow_holds (
        order_id, milestone_id, payment_id, currency,
        subtotal, client_fee, freelancer_fee, amount, platform_fee, net_amount, status
    ) VALUES (
        p_order_id, p_milestone_id, v_payment_id, v_currency,
        v_subtotal, v_client_fee, v_freelancer_fee, v_total_charged, v_total_fee, v_net_amount, 'held'
    ) RETURNING id INTO v_escrow_id;

    -- 3. Registrar comisión (5% cliente + 5% freelancer = 10%)
    INSERT INTO public.platform_fees (
        order_id, milestone_id, escrow_id, currency,
        fee_percentage, client_fee_amount, freelancer_fee_amount, fee_amount
    ) VALUES (
        p_order_id, p_milestone_id, v_escrow_id, v_currency,
        ROUND((v_settings.client_fee_rate + v_settings.freelancer_fee_rate) * 100, 2),
        v_client_fee, v_freelancer_fee, v_total_fee
    );

    -- 4. Acreditar en saldo EN CUSTODIA de la billetera del freelancer
    v_fl_wallet_id := public.ensure_user_wallet(v_order.freelancer_id, v_currency);
    UPDATE public.wallets
    SET escrow_balance = escrow_balance + v_net_amount,
        updated_at = now()
    WHERE id = v_fl_wallet_id;

    INSERT INTO public.wallet_transactions (wallet_id, user_id, order_id, milestone_id, type, amount, currency, description, metadata)
    VALUES (
        v_fl_wallet_id, v_order.freelancer_id, p_order_id, p_milestone_id,
        'escrow_hold', v_net_amount, v_currency,
        'Fondos retenidos en custodia Escrow para "' || v_order.title || '"',
        jsonb_build_object('subtotal', v_subtotal, 'freelancer_fee', v_freelancer_fee, 'provider', v_provider_label)
    );

    -- 5. Actualizar estados
    IF p_milestone_id IS NOT NULL THEN
        UPDATE public.order_milestones
        SET status = 'en_progreso', updated_at = now()
        WHERE id = p_milestone_id;
    END IF;

    UPDATE public.orders
    SET status = 'en_progreso',
        updated_at = now()
    WHERE id = p_order_id;

    INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, comment)
    VALUES (
        p_order_id,
        'esperando_pago',
        'en_progreso',
        v_user_id,
        'Depósito de ' || v_currency || ' ' || v_total_charged || ' asegurado en Escrow (' || v_provider_label || ').'
    );

    RETURN jsonb_build_object(
        'success', true,
        'order_id', p_order_id,
        'milestone_id', p_milestone_id,
        'payment_id', v_payment_id,
        'escrow_id', v_escrow_id,
        'currency', v_currency,
        'subtotal', v_subtotal,
        'client_fee', v_client_fee,
        'freelancer_fee', v_freelancer_fee,
        'amount', v_total_charged,
        'platform_fee', v_total_fee,
        'net_amount', v_net_amount,
        'status', 'held_in_escrow'
    );
END;
$$;

-- 4.3 Entregar trabajo (con archivos/links y programación de auto-aprobación a 5 días)
CREATE OR REPLACE FUNCTION public.submit_order_delivery(
    p_order_id UUID,
    p_notes TEXT,
    p_attachments JSONB DEFAULT '[]'::jsonb,
    p_external_links JSONB DEFAULT '[]'::jsonb,
    p_milestone_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_order public.orders%ROWTYPE;
    v_milestone public.order_milestones%ROWTYPE;
    v_auto_days INTEGER;
    v_auto_at TIMESTAMPTZ;
    v_delivery_id UUID;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuario no autenticado.';
    END IF;

    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Orden no encontrada.';
    END IF;

    IF v_order.freelancer_id != v_user_id THEN
        RAISE EXCEPTION 'Solo el freelancer asignado puede entregar el trabajo.';
    END IF;

    SELECT auto_approve_days INTO v_auto_days FROM public.platform_settings WHERE id = 'default';
    v_auto_days := COALESCE(v_auto_days, 5);
    v_auto_at := now() + (v_auto_days || ' days')::INTERVAL;

    IF p_milestone_id IS NOT NULL THEN
        SELECT * INTO v_milestone FROM public.order_milestones WHERE id = p_milestone_id AND order_id = p_order_id FOR UPDATE;
        IF NOT FOUND OR v_milestone.status != 'en_progreso' THEN
            RAISE EXCEPTION 'El hito no está en progreso para entrega.';
        END IF;

        UPDATE public.order_milestones
        SET status = 'entregado', delivered_at = now(), auto_approve_at = v_auto_at, updated_at = now()
        WHERE id = p_milestone_id;
    ELSE
        IF v_order.status != 'en_progreso' THEN
            RAISE EXCEPTION 'La orden debe estar en progreso para marcarse como entregada.';
        END IF;
    END IF;

    INSERT INTO public.order_deliveries (order_id, milestone_id, sender_id, notes, attachments, external_links, status)
    VALUES (p_order_id, p_milestone_id, v_user_id, trim(p_notes), COALESCE(p_attachments, '[]'::jsonb), COALESCE(p_external_links, '[]'::jsonb), 'submitted')
    RETURNING id INTO v_delivery_id;

    UPDATE public.orders
    SET status = 'entregado',
        delivered_at = now(),
        auto_approve_at = v_auto_at,
        updated_at = now()
    WHERE id = p_order_id;

    INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, comment)
    VALUES (p_order_id, 'en_progreso', 'entregado', v_user_id, trim(p_notes));

    RETURN jsonb_build_object(
        'success', true,
        'delivery_id', v_delivery_id,
        'auto_approve_at', v_auto_at
    );
END;
$$;

-- 4.4 Solicitar cambios / revisión (solo cliente)
CREATE OR REPLACE FUNCTION public.request_order_revision(
    p_order_id UUID,
    p_feedback TEXT,
    p_milestone_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_order public.orders%ROWTYPE;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuario no autenticado.';
    END IF;

    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Orden no encontrada.';
    END IF;

    IF v_order.client_id != v_user_id THEN
        RAISE EXCEPTION 'Solo el cliente puede solicitar cambios sobre una entrega.';
    END IF;

    IF v_order.status != 'entregado' THEN
        RAISE EXCEPTION 'Solo puedes solicitar cambios cuando hay una entrega pendiente.';
    END IF;

    IF v_order.revisions_used >= v_order.revisions_included THEN
        RAISE EXCEPTION 'Ya alcanzaste el límite de % revisiones incluidas en este acuerdo.', v_order.revisions_included;
    END IF;

    UPDATE public.order_deliveries
    SET status = 'changes_requested',
        revision_feedback = trim(p_feedback)
    WHERE id = (
        SELECT id FROM public.order_deliveries
        WHERE order_id = p_order_id
          AND (p_milestone_id IS NULL OR milestone_id = p_milestone_id)
          AND status = 'submitted'
        ORDER BY created_at DESC
        LIMIT 1
    );

    IF p_milestone_id IS NOT NULL THEN
        UPDATE public.order_milestones
        SET status = 'en_progreso', auto_approve_at = NULL, updated_at = now()
        WHERE id = p_milestone_id;
    END IF;

    UPDATE public.orders
    SET status = 'en_progreso',
        revisions_used = revisions_used + 1,
        auto_approve_at = NULL,
        updated_at = now()
    WHERE id = p_order_id;

    INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, comment)
    VALUES (
        p_order_id, 'entregado', 'en_progreso', v_user_id,
        'Cliente solicitó revisión (' || (v_order.revisions_used + 1) || '/' || v_order.revisions_included || '): ' || trim(p_feedback)
    );

    INSERT INTO public.notifications (user_id, title, message, type, data)
    VALUES (
        v_order.freelancer_id,
        'Solicitud de cambios en entrega 🔄',
        'El cliente pidió ajustes en "' || v_order.title || '": ' || left(trim(p_feedback), 120),
        'order_status',
        jsonb_build_object('order_id', p_order_id, 'url', '/orders/' || p_order_id)
    );

    RETURN jsonb_build_object(
        'success', true,
        'revisions_used', v_order.revisions_used + 1,
        'revisions_included', v_order.revisions_included
    );
END;
$$;

-- 4.5 Liberar fondos Escrow a la Billetera Disponible del Freelancer (Aprobación o Auto-aprobación 5 días)
DROP FUNCTION IF EXISTS public.release_escrow_payment(UUID, TEXT);
CREATE OR REPLACE FUNCTION public.release_escrow_payment(
    p_order_id UUID,
    p_comment TEXT DEFAULT NULL,
    p_milestone_id UUID DEFAULT NULL,
    p_is_auto_approve BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_order public.orders%ROWTYPE;
    v_milestone public.order_milestones%ROWTYPE;
    v_escrow public.escrow_holds%ROWTYPE;
    v_payout_id UUID;
    v_user_id UUID;
    v_fl_wallet_id UUID;
    v_next_milestone_id UUID;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuario no autenticado.';
    END IF;

    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Orden % no encontrada.', p_order_id;
    END IF;

    IF p_is_auto_approve THEN
        IF v_user_id != v_order.freelancer_id AND v_user_id != v_order.client_id AND NOT public.is_support_or_admin(v_user_id) THEN
            RAISE EXCEPTION 'No autorizado para ejecutar auto-aprobación.';
        END IF;
        IF v_order.auto_approve_at IS NULL OR v_order.auto_approve_at > now() THEN
            RAISE EXCEPTION 'Aún no ha vencido el plazo de auto-aprobación.';
        END IF;
    ELSE
        IF v_order.client_id != v_user_id THEN
            RAISE EXCEPTION 'Solo el cliente de la orden puede liberar los fondos.';
        END IF;
    END IF;

    IF p_milestone_id IS NOT NULL THEN
        SELECT * INTO v_milestone FROM public.order_milestones WHERE id = p_milestone_id AND order_id = p_order_id FOR UPDATE;
        IF NOT FOUND OR v_milestone.status != 'entregado' THEN
            RAISE EXCEPTION 'El hito debe haber sido entregado antes de liberar fondos.';
        END IF;

        SELECT * INTO v_escrow FROM public.escrow_holds WHERE milestone_id = p_milestone_id AND status = 'held' FOR UPDATE;
    ELSE
        IF v_order.status != 'entregado' THEN
            RAISE EXCEPTION 'La orden debe haber sido entregada antes de liberar fondos (estado actual: %).', v_order.status;
        END IF;

        SELECT * INTO v_escrow FROM public.escrow_holds WHERE order_id = p_order_id AND milestone_id IS NULL AND status = 'held' FOR UPDATE;
    END IF;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No se encontró una retención en custodia activa para esta orden.';
    END IF;

    -- Marcar entrega aprobada
    UPDATE public.order_deliveries
    SET status = 'approved'
    WHERE order_id = p_order_id
      AND (p_milestone_id IS NULL OR milestone_id = p_milestone_id)
      AND status = 'submitted';

    -- Actualizar escrow y payment
    UPDATE public.escrow_holds
    SET status = 'released', released_at = now(), updated_at = now()
    WHERE id = v_escrow.id;

    UPDATE public.payments
    SET status = 'released', updated_at = now()
    WHERE id = v_escrow.payment_id;

    -- Mover fondos en la Billetera Interna del freelancer: En Custodia → Disponible
    v_fl_wallet_id := public.ensure_user_wallet(v_order.freelancer_id, v_escrow.currency);
    UPDATE public.wallets
    SET escrow_balance = GREATEST(0, escrow_balance - v_escrow.net_amount),
        available_balance = available_balance + v_escrow.net_amount,
        total_earned = total_earned + v_escrow.net_amount,
        updated_at = now()
    WHERE id = v_fl_wallet_id;

    INSERT INTO public.wallet_transactions (wallet_id, user_id, order_id, milestone_id, type, amount, currency, description, metadata)
    VALUES (
        v_fl_wallet_id, v_order.freelancer_id, p_order_id, p_milestone_id,
        'escrow_release', v_escrow.net_amount, v_escrow.currency,
        CASE WHEN p_is_auto_approve THEN 'Auto-aprobación tras vencimiento de plazo: "' || v_order.title || '"'
             ELSE 'Fondos liberados a tu Billetera WorkIn por "' || v_order.title || '"' END,
        jsonb_build_object('platform_fee', v_escrow.platform_fee, 'auto_approved', p_is_auto_approve)
    );

    -- Registrar payout en historial
    INSERT INTO public.payouts (
        order_id, milestone_id, freelancer_id, amount, currency, status, payout_provider, provider_payout_id, processed_at
    ) VALUES (
        p_order_id, p_milestone_id, v_order.freelancer_id, v_escrow.net_amount, v_escrow.currency,
        'completed', 'workin_wallet', 'wk_rel_' || substr(gen_random_uuid()::text, 1, 16), now()
    ) RETURNING id INTO v_payout_id;

    -- Actualizar estado de hito u orden completa
    IF p_milestone_id IS NOT NULL THEN
        UPDATE public.order_milestones
        SET status = 'aprobado', completed_at = now(), auto_approve_at = NULL, updated_at = now()
        WHERE id = p_milestone_id;

        SELECT id INTO v_next_milestone_id
        FROM public.order_milestones
        WHERE order_id = p_order_id AND status = 'pendiente'
        ORDER BY position ASC
        LIMIT 1;

        IF v_next_milestone_id IS NOT NULL THEN
            UPDATE public.order_milestones SET status = 'esperando_pago', updated_at = now() WHERE id = v_next_milestone_id;
            UPDATE public.orders SET status = 'esperando_pago', auto_approve_at = NULL, updated_at = now() WHERE id = p_order_id;
        ELSE
            UPDATE public.orders SET status = 'aprobado', completed_at = now(), auto_approve_at = NULL, updated_at = now() WHERE id = p_order_id;
        END IF;
    ELSE
        UPDATE public.orders
        SET status = 'aprobado', completed_at = now(), auto_approve_at = NULL, updated_at = now()
        WHERE id = p_order_id;
    END IF;

    INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, comment)
    VALUES (
        p_order_id,
        'entregado',
        (SELECT status FROM public.orders WHERE id = p_order_id),
        v_user_id,
        COALESCE(
            p_comment,
            CASE WHEN p_is_auto_approve
                THEN 'Entrega auto-aprobada al vencer el plazo. Se acreditaron ' || v_escrow.currency || ' ' || v_escrow.net_amount || ' a la billetera del freelancer.'
                ELSE 'Entrega aprobada. Se acreditaron ' || v_escrow.currency || ' ' || v_escrow.net_amount || ' netos a la billetera del freelancer.'
            END
        )
    );

    RETURN jsonb_build_object(
        'success', true,
        'order_id', p_order_id,
        'milestone_id', p_milestone_id,
        'payout_id', v_payout_id,
        'currency', v_escrow.currency,
        'net_amount', v_escrow.net_amount,
        'platform_fee', v_escrow.platform_fee,
        'status', 'released'
    );
END;
$$;

-- 4.6 Cancelación libre (antes de pago) o por acuerdo mutuo (con Escrow activo → 100% total a Billetera Cliente)
CREATE OR REPLACE FUNCTION public.request_or_confirm_mutual_cancel(
    p_order_id UUID,
    p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_order public.orders%ROWTYPE;
    v_escrow public.escrow_holds%ROWTYPE;
    v_fl_wallet_id UUID;
    v_cl_wallet_id UUID;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuario no autenticado.';
    END IF;

    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Orden no encontrada.';
    END IF;

    IF v_user_id != v_order.client_id AND v_user_id != v_order.freelancer_id THEN
        RAISE EXCEPTION 'No tienes permiso sobre esta orden.';
    END IF;

    -- Caso A: Antes de depositar en Escrow → cualquiera cancela inmediatamente
    IF v_order.status IN ('pendiente_acuerdo', 'acordado', 'esperando_pago') THEN
        UPDATE public.orders
        SET status = 'cerrado',
            cancel_requested_by = v_user_id,
            cancel_reason = COALESCE(NULLIF(trim(p_reason), ''), 'Cancelada antes del depósito en Escrow'),
            completed_at = now(),
            updated_at = now()
        WHERE id = p_order_id;

        INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, comment)
        VALUES (p_order_id, v_order.status, 'cerrado', v_user_id, 'Orden cancelada antes del pago: ' || COALESCE(NULLIF(trim(p_reason), ''), 'Sin motivo adicional'));

        RETURN jsonb_build_object('success', true, 'cancelled', true, 'refunded', false);
    END IF;

    -- Caso B: Con Escrow fondeado ('en_progreso') → requiere acuerdo mutuo
    IF v_order.status != 'en_progreso' THEN
        RAISE EXCEPTION 'No se puede solicitar cancelación mutua en el estado actual (%).', v_order.status;
    END IF;

    IF v_order.cancel_requested_by IS NULL THEN
        UPDATE public.orders
        SET cancel_requested_by = v_user_id,
            cancel_reason = COALESCE(NULLIF(trim(p_reason), ''), 'Solicitud de cancelación por acuerdo mutuo'),
            updated_at = now()
        WHERE id = p_order_id;

        INSERT INTO public.notifications (user_id, title, message, type, data)
        VALUES (
            CASE WHEN v_user_id = v_order.client_id THEN v_order.freelancer_id ELSE v_order.client_id END,
            'Solicitud de cancelación mutua',
            'La otra parte solicitó cancelar "' || v_order.title || '" por acuerdo mutuo.',
            'order_status',
            jsonb_build_object('order_id', p_order_id, 'url', '/orders/' || p_order_id)
        );

        RETURN jsonb_build_object('success', true, 'cancelled', false, 'awaiting_counterparty', true);
    END IF;

    IF v_order.cancel_requested_by = v_user_id THEN
        RAISE EXCEPTION 'Ya enviaste la solicitud de cancelación. Esperando confirmación de la otra parte.';
    END IF;

    -- Confirmación de contraparte → reembolsar 100% total de los escrows 'held' a la Billetera del Cliente
    FOR v_escrow IN SELECT * FROM public.escrow_holds WHERE order_id = p_order_id AND status = 'held' FOR UPDATE
    LOOP
        UPDATE public.escrow_holds SET status = 'refunded', updated_at = now() WHERE id = v_escrow.id;
        UPDATE public.payments SET status = 'refunded', updated_at = now() WHERE id = v_escrow.payment_id;
        UPDATE public.platform_fees SET fee_amount = 0.00, client_fee_amount = 0.00, freelancer_fee_amount = 0.00 WHERE escrow_id = v_escrow.id;

        v_fl_wallet_id := public.ensure_user_wallet(v_order.freelancer_id, v_escrow.currency);
        UPDATE public.wallets
        SET escrow_balance = GREATEST(0, escrow_balance - v_escrow.net_amount), updated_at = now()
        WHERE id = v_fl_wallet_id;

        v_cl_wallet_id := public.ensure_user_wallet(v_order.client_id, v_escrow.currency);
        UPDATE public.wallets
        SET available_balance = available_balance + v_escrow.amount, updated_at = now()
        WHERE id = v_cl_wallet_id;

        INSERT INTO public.wallet_transactions (wallet_id, user_id, order_id, milestone_id, type, amount, currency, description)
        VALUES (
            v_cl_wallet_id, v_order.client_id, p_order_id, v_escrow.milestone_id,
            'escrow_refund_wallet', v_escrow.amount, v_escrow.currency,
            'Reembolso 100% por cancelación mutua de "' || v_order.title || '"'
        );
    END LOOP;

    UPDATE public.order_milestones SET status = 'cancelado', updated_at = now() WHERE order_id = p_order_id AND status IN ('pendiente', 'esperando_pago', 'en_progreso');
    UPDATE public.orders SET status = 'cerrado', completed_at = now(), updated_at = now() WHERE id = p_order_id;

    INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, comment)
    VALUES (p_order_id, 'en_progreso', 'cerrado', v_user_id, 'Cancelación mutua confirmada. Fondos reembolsados 100% a la Billetera WorkIn del cliente.');

    RETURN jsonb_build_object('success', true, 'cancelled', true, 'refunded', true);
END;
$$;

-- ------------------------------------------------------------------------------
-- 5. DISPUTAS ENDURECIDAS (SOLO SOPORTE/ADMIN + DOBLE REGLA FINANCIERA 5%+5%)
-- ------------------------------------------------------------------------------

DROP FUNCTION IF EXISTS public.open_order_dispute(UUID, TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.open_order_dispute(
    p_order_id UUID,
    p_reason TEXT,
    p_description TEXT,
    p_initial_message TEXT DEFAULT NULL,
    p_evidence_attachments JSONB DEFAULT '[]'::jsonb,
    p_milestone_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_order public.orders%ROWTYPE;
    v_user_id UUID;
    v_respondent_id UUID;
    v_dispute_id UUID;
    v_msg_content TEXT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuario no autenticado.';
    END IF;

    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Orden % no encontrada.', p_order_id;
    END IF;

    IF v_order.client_id = v_user_id THEN
        v_respondent_id := v_order.freelancer_id;
    ELSIF v_order.freelancer_id = v_user_id THEN
        v_respondent_id := v_order.client_id;
    ELSE
        RAISE EXCEPTION 'No tienes permiso para abrir una disputa sobre esta orden.';
    END IF;

    IF v_order.status NOT IN ('en_progreso', 'entregado') THEN
        RAISE EXCEPTION 'Solo se puede abrir disputa en órdenes en progreso o entregadas (estado actual: %).', v_order.status;
    END IF;

    IF EXISTS (SELECT 1 FROM public.disputes WHERE order_id = p_order_id AND status IN ('open', 'under_review')) THEN
        RAISE EXCEPTION 'Ya existe una disputa activa en curso para esta orden.';
    END IF;

    INSERT INTO public.disputes (
        order_id, milestone_id, initiator_id, respondent_id, reason, description, evidence_attachments, status
    ) VALUES (
        p_order_id, p_milestone_id, v_user_id, v_respondent_id, p_reason, p_description, COALESCE(p_evidence_attachments, '[]'::jsonb), 'open'
    ) RETURNING id INTO v_dispute_id;

    v_msg_content := COALESCE(p_initial_message, p_description);
    INSERT INTO public.dispute_messages (dispute_id, sender_id, message, attachments, is_support)
    VALUES (v_dispute_id, v_user_id, v_msg_content, COALESCE(p_evidence_attachments, '[]'::jsonb), false);

    IF p_milestone_id IS NOT NULL THEN
        UPDATE public.order_milestones SET status = 'en_disputa', auto_approve_at = NULL, updated_at = now() WHERE id = p_milestone_id;
    END IF;

    UPDATE public.orders
    SET status = 'en_disputa',
        auto_approve_at = NULL,
        updated_at = now()
    WHERE id = p_order_id;

    INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, comment)
    VALUES (
        p_order_id, v_order.status, 'en_disputa', v_user_id,
        'Disputa abierta por motivo: "' || p_reason || '". Fondos de Escrow congelados hasta mediación de Soporte.'
    );

    RETURN jsonb_build_object(
        'success', true,
        'dispute_id', v_dispute_id,
        'order_id', p_order_id,
        'status', 'open'
    );
END;
$$;

-- Resolver Disputa: ESTRICTAMENTE SOLO SOPORTE O ADMIN + DOBLE REGLA FINANCIERA
DROP FUNCTION IF EXISTS public.resolve_order_dispute(UUID, TEXT, NUMERIC, TEXT);
CREATE OR REPLACE FUNCTION public.resolve_order_dispute(
    p_dispute_id UUID,
    p_decision TEXT,
    p_freelancer_percentage NUMERIC,
    p_resolution_notes TEXT,
    p_refund_destination TEXT DEFAULT 'wallet'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_dispute public.disputes%ROWTYPE;
    v_order public.orders%ROWTYPE;
    v_escrow public.escrow_holds%ROWTYPE;
    v_settings public.platform_settings%ROWTYPE;
    v_user_id UUID;
    v_fl_wallet_id UUID;
    v_cl_wallet_id UUID;
    v_subtotal NUMERIC(10, 2);
    v_final_pct NUMERIC(5, 2);
    v_fl_gross NUMERIC(10, 2) := 0.00;
    v_fl_fee_part NUMERIC(10, 2) := 0.00;
    v_fl_net NUMERIC(10, 2) := 0.00;
    v_cl_refund NUMERIC(10, 2) := 0.00;
    v_retained_fee NUMERIC(10, 2) := 0.00;
    v_refund_dest TEXT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuario no autenticado.';
    END IF;

    -- CONTROL ESTRICTO DE SEGURIDAD (Soporte o Admin únicamente)
    IF NOT public.is_support_or_admin(v_user_id) THEN
        RAISE EXCEPTION 'Acceso denegado. Solo operadores de Soporte o Admin pueden resolver disputas.';
    END IF;

    v_refund_dest := COALESCE(p_refund_destination, 'wallet');
    IF v_refund_dest NOT IN ('wallet', 'external') THEN
        RAISE EXCEPTION 'Destino de reembolso inválido (usa wallet o external).';
    END IF;

    IF p_decision NOT IN ('no_liberar', 'liberar_completo', 'liberar_parcial') THEN
        RAISE EXCEPTION 'Decisión inválida. Opciones: no_liberar, liberar_completo, liberar_parcial.';
    END IF;

    SELECT * INTO v_dispute FROM public.disputes WHERE id = p_dispute_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Disputa % no encontrada.', p_dispute_id;
    END IF;

    IF v_dispute.status = 'resolved' THEN
        RAISE EXCEPTION 'Esta disputa ya ha sido resuelta previamente.';
    END IF;

    SELECT * INTO v_order FROM public.orders WHERE id = v_dispute.order_id FOR UPDATE;
    SELECT * INTO v_settings FROM public.platform_settings WHERE id = 'default';

    IF v_dispute.milestone_id IS NOT NULL THEN
        SELECT * INTO v_escrow FROM public.escrow_holds WHERE milestone_id = v_dispute.milestone_id AND status = 'held' FOR UPDATE;
    ELSE
        SELECT * INTO v_escrow FROM public.escrow_holds WHERE order_id = v_dispute.order_id AND status = 'held' ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
    END IF;

    IF v_escrow.id IS NOT NULL THEN
        v_subtotal := COALESCE(v_escrow.subtotal, v_escrow.amount - v_escrow.client_fee);
        v_fl_wallet_id := public.ensure_user_wallet(v_order.freelancer_id, v_escrow.currency);
        v_cl_wallet_id := public.ensure_user_wallet(v_order.client_id, v_escrow.currency);

        -- Liberar retención en escrow_balance del freelancer
        UPDATE public.wallets
        SET escrow_balance = GREATEST(0, escrow_balance - v_escrow.net_amount),
            updated_at = now()
        WHERE id = v_fl_wallet_id;
    END IF;

    IF p_decision = 'no_liberar' THEN
        v_final_pct := 0.00;
        IF v_escrow.id IS NOT NULL THEN
            IF v_refund_dest = 'wallet' THEN
                -- Regla A: Reembolso a Billetera WorkIn = 100% total (subtotal + 5% protección)
                v_cl_refund := v_escrow.amount;
                v_retained_fee := 0.00;

                UPDATE public.wallets
                SET available_balance = available_balance + v_cl_refund, updated_at = now()
                WHERE id = v_cl_wallet_id;

                INSERT INTO public.wallet_transactions (wallet_id, user_id, order_id, milestone_id, type, amount, currency, description)
                VALUES (
                    v_cl_wallet_id, v_order.client_id, v_order.id, v_escrow.milestone_id,
                    'escrow_refund_wallet', v_cl_refund, v_escrow.currency,
                    'Reembolso 100% a Billetera WorkIn por disputa resuelta en "' || v_order.title || '"'
                );
            ELSE
                -- Regla B: Retiro externo tras mediación = 100% subtotal al cliente, WorkIn conserva 5% Protección Escrow
                v_cl_refund := v_subtotal;
                v_retained_fee := v_escrow.client_fee;

                INSERT INTO public.wallet_transactions (wallet_id, user_id, order_id, milestone_id, type, amount, currency, description)
                VALUES (
                    v_cl_wallet_id, v_order.client_id, v_order.id, v_escrow.milestone_id,
                    'escrow_refund_external', v_cl_refund, v_escrow.currency,
                    'Reembolso externo de ' || v_escrow.currency || ' ' || v_cl_refund || ' (5% Protección Escrow retenida por mediación)'
                );
            END IF;

            UPDATE public.escrow_holds SET status = 'refunded', released_at = now(), updated_at = now() WHERE id = v_escrow.id;
            UPDATE public.payments SET status = 'refunded', updated_at = now() WHERE id = v_escrow.payment_id;
            UPDATE public.platform_fees
            SET fee_amount = v_retained_fee,
                client_fee_amount = v_retained_fee,
                freelancer_fee_amount = 0.00
            WHERE escrow_id = v_escrow.id;
        END IF;

        IF v_dispute.milestone_id IS NOT NULL THEN
            UPDATE public.order_milestones SET status = 'reembolsado', updated_at = now() WHERE id = v_dispute.milestone_id;
        END IF;
        UPDATE public.orders SET status = 'cerrado', completed_at = now(), updated_at = now() WHERE id = v_order.id;

    ELSIF p_decision = 'liberar_completo' THEN
        v_final_pct := 100.00;
        IF v_escrow.id IS NOT NULL THEN
            v_fl_net := v_escrow.net_amount;
            v_retained_fee := v_escrow.platform_fee;

            UPDATE public.escrow_holds SET status = 'released', released_at = now(), updated_at = now() WHERE id = v_escrow.id;
            UPDATE public.payments SET status = 'released', updated_at = now() WHERE id = v_escrow.payment_id;

            UPDATE public.wallets
            SET available_balance = available_balance + v_fl_net,
                total_earned = total_earned + v_fl_net,
                updated_at = now()
            WHERE id = v_fl_wallet_id;

            INSERT INTO public.wallet_transactions (wallet_id, user_id, order_id, milestone_id, type, amount, currency, description)
            VALUES (
                v_fl_wallet_id, v_order.freelancer_id, v_order.id, v_escrow.milestone_id,
                'escrow_release', v_fl_net, v_escrow.currency,
                'Liberación 100% tras veredicto de mediación en "' || v_order.title || '"'
            );

            INSERT INTO public.payouts (order_id, milestone_id, freelancer_id, amount, currency, status, payout_provider, provider_payout_id, processed_at)
            VALUES (v_order.id, v_escrow.milestone_id, v_order.freelancer_id, v_fl_net, v_escrow.currency, 'completed', 'workin_wallet', 'wk_disp_' || substr(gen_random_uuid()::text, 1, 14), now());
        END IF;

        IF v_dispute.milestone_id IS NOT NULL THEN
            UPDATE public.order_milestones SET status = 'aprobado', completed_at = now(), updated_at = now() WHERE id = v_dispute.milestone_id;
        END IF;
        UPDATE public.orders SET status = 'aprobado', completed_at = now(), updated_at = now() WHERE id = v_order.id;

    ELSIF p_decision = 'liberar_parcial' THEN
        v_final_pct := GREATEST(0.00, LEAST(100.00, p_freelancer_percentage));
        IF v_escrow.id IS NOT NULL THEN
            v_fl_gross := ROUND(v_subtotal * (v_final_pct / 100.0), 2);
            v_fl_fee_part := ROUND(v_fl_gross * v_settings.freelancer_fee_rate, 2);
            v_fl_net := v_fl_gross - v_fl_fee_part;
            v_cl_refund := v_subtotal - v_fl_gross;
            v_retained_fee := v_escrow.client_fee + v_fl_fee_part;

            UPDATE public.escrow_holds SET status = 'partially_released', released_at = now(), updated_at = now() WHERE id = v_escrow.id;
            UPDATE public.payments SET status = 'partially_refunded', updated_at = now() WHERE id = v_escrow.payment_id;
            UPDATE public.platform_fees
            SET fee_amount = v_retained_fee,
                client_fee_amount = v_escrow.client_fee,
                freelancer_fee_amount = v_fl_fee_part
            WHERE escrow_id = v_escrow.id;

            IF v_fl_net > 0 THEN
                UPDATE public.wallets
                SET available_balance = available_balance + v_fl_net,
                    total_earned = total_earned + v_fl_net,
                    updated_at = now()
                WHERE id = v_fl_wallet_id;

                INSERT INTO public.wallet_transactions (wallet_id, user_id, order_id, milestone_id, type, amount, currency, description)
                VALUES (
                    v_fl_wallet_id, v_order.freelancer_id, v_order.id, v_escrow.milestone_id,
                    'escrow_release', v_fl_net, v_escrow.currency,
                    'Liberación parcial (' || v_final_pct || '%) por mediación en "' || v_order.title || '"'
                );

                INSERT INTO public.payouts (order_id, milestone_id, freelancer_id, amount, currency, status, payout_provider, provider_payout_id, processed_at)
                VALUES (v_order.id, v_escrow.milestone_id, v_order.freelancer_id, v_fl_net, v_escrow.currency, 'completed', 'workin_wallet', 'wk_part_' || substr(gen_random_uuid()::text, 1, 14), now());
            END IF;

            IF v_cl_refund > 0 THEN
                IF v_refund_dest = 'wallet' THEN
                    UPDATE public.wallets
                    SET available_balance = available_balance + v_cl_refund, updated_at = now()
                    WHERE id = v_cl_wallet_id;

                    INSERT INTO public.wallet_transactions (wallet_id, user_id, order_id, milestone_id, type, amount, currency, description)
                    VALUES (
                        v_cl_wallet_id, v_order.client_id, v_order.id, v_escrow.milestone_id,
                        'escrow_refund_wallet', v_cl_refund, v_escrow.currency,
                        'Reembolso parcial (' || (100 - v_final_pct) || '%) a Billetera WorkIn por mediación'
                    );
                ELSE
                    INSERT INTO public.wallet_transactions (wallet_id, user_id, order_id, milestone_id, type, amount, currency, description)
                    VALUES (
                        v_cl_wallet_id, v_order.client_id, v_order.id, v_escrow.milestone_id,
                        'escrow_refund_external', v_cl_refund, v_escrow.currency,
                        'Reembolso parcial externo (' || (100 - v_final_pct) || '%) por mediación'
                    );
                END IF;
            END IF;
        END IF;

        IF v_dispute.milestone_id IS NOT NULL THEN
            UPDATE public.order_milestones SET status = 'reembolsado', completed_at = now(), updated_at = now() WHERE id = v_dispute.milestone_id;
        END IF;
        UPDATE public.orders SET status = 'cerrado', completed_at = now(), updated_at = now() WHERE id = v_order.id;
    END IF;

    -- Registro inmutable del veredicto
    INSERT INTO public.dispute_resolutions (
        dispute_id, resolver_id, decision, freelancer_percentage, resolution_notes,
        refund_destination, client_refund_amount, freelancer_payout_amount, platform_retained_fee
    ) VALUES (
        p_dispute_id, v_user_id, p_decision, v_final_pct, p_resolution_notes,
        v_refund_dest, v_cl_refund, v_fl_net, v_retained_fee
    );

    UPDATE public.disputes SET status = 'resolved', updated_at = now() WHERE id = p_dispute_id;

    INSERT INTO public.dispute_messages (dispute_id, sender_id, message, is_support)
    VALUES (
        p_dispute_id, v_user_id,
        '⚖️ Veredicto Oficial emitido (' || p_decision || ' · ' || v_final_pct || '% freelancer · destino reembolso: ' || v_refund_dest || '). Motivo: ' || p_resolution_notes,
        true
    );

    INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, comment)
    VALUES (
        v_order.id, 'en_disputa', (SELECT status FROM public.orders WHERE id = v_order.id), v_user_id,
        'Disputa resuelta por Soporte: ' || p_decision || ' (' || v_final_pct || '% freelancer). ' || p_resolution_notes
    );

    RETURN jsonb_build_object(
        'success', true,
        'dispute_id', p_dispute_id,
        'order_id', v_order.id,
        'decision', p_decision,
        'freelancer_percentage', v_final_pct,
        'refund_destination', v_refund_dest,
        'freelancer_payout_amount', v_fl_net,
        'client_refund_amount', v_cl_refund,
        'platform_retained_fee', v_retained_fee,
        'status', 'resolved'
    );
END;
$$;

-- Endurecer también partial_release_escrow_payment (SOLO Soporte o Admin)
CREATE OR REPLACE FUNCTION public.partial_release_escrow_payment(
    p_order_id UUID,
    p_freelancer_percentage NUMERIC,
    p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_order public.orders%ROWTYPE;
    v_escrow public.escrow_holds%ROWTYPE;
    v_settings public.platform_settings%ROWTYPE;
    v_user_id UUID;
    v_subtotal NUMERIC(10, 2);
    v_fl_gross NUMERIC(10, 2);
    v_fl_fee_part NUMERIC(10, 2);
    v_payout_amount NUMERIC(10, 2);
    v_cl_refund NUMERIC(10, 2);
    v_fl_wallet_id UUID;
    v_cl_wallet_id UUID;
    v_payout_id UUID;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL OR NOT public.is_support_or_admin(v_user_id) THEN
        RAISE EXCEPTION 'Acceso denegado. Solo Soporte o Admin pueden ejecutar liberaciones parciales.';
    END IF;

    IF p_freelancer_percentage < 0 OR p_freelancer_percentage > 100 THEN
        RAISE EXCEPTION 'El porcentaje debe estar entre 0 y 100.';
    END IF;

    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Orden % no encontrada.', p_order_id;
    END IF;

    SELECT * INTO v_escrow FROM public.escrow_holds WHERE order_id = p_order_id AND status = 'held' ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'No se encontró retención activa para la orden.';
    END IF;

    SELECT * INTO v_settings FROM public.platform_settings WHERE id = 'default';
    v_subtotal := COALESCE(v_escrow.subtotal, v_escrow.amount - v_escrow.client_fee);
    v_fl_gross := ROUND(v_subtotal * (p_freelancer_percentage / 100.0), 2);
    v_fl_fee_part := ROUND(v_fl_gross * v_settings.freelancer_fee_rate, 2);
    v_payout_amount := v_fl_gross - v_fl_fee_part;
    v_cl_refund := v_subtotal - v_fl_gross;

    v_fl_wallet_id := public.ensure_user_wallet(v_order.freelancer_id, v_escrow.currency);
    v_cl_wallet_id := public.ensure_user_wallet(v_order.client_id, v_escrow.currency);

    UPDATE public.wallets
    SET escrow_balance = GREATEST(0, escrow_balance - v_escrow.net_amount),
        available_balance = available_balance + v_payout_amount,
        total_earned = total_earned + v_payout_amount,
        updated_at = now()
    WHERE id = v_fl_wallet_id;

    IF v_cl_refund > 0 THEN
        UPDATE public.wallets
        SET available_balance = available_balance + v_cl_refund, updated_at = now()
        WHERE id = v_cl_wallet_id;
    END IF;

    UPDATE public.escrow_holds SET status = 'partially_released', released_at = now(), updated_at = now() WHERE id = v_escrow.id;
    UPDATE public.payments SET status = 'partially_refunded', updated_at = now() WHERE id = v_escrow.payment_id;
    UPDATE public.platform_fees
    SET fee_amount = v_escrow.client_fee + v_fl_fee_part,
        client_fee_amount = v_escrow.client_fee,
        freelancer_fee_amount = v_fl_fee_part
    WHERE escrow_id = v_escrow.id;

    IF v_payout_amount > 0 THEN
        INSERT INTO public.payouts (order_id, milestone_id, freelancer_id, amount, currency, status, payout_provider, provider_payout_id, processed_at)
        VALUES (p_order_id, v_escrow.milestone_id, v_order.freelancer_id, v_payout_amount, v_escrow.currency, 'completed', 'workin_wallet', 'wk_po_' || substr(gen_random_uuid()::text, 1, 16), now())
        RETURNING id INTO v_payout_id;
    END IF;

    UPDATE public.orders SET status = 'cerrado', completed_at = now(), updated_at = now() WHERE id = p_order_id;

    INSERT INTO public.order_status_history (order_id, previous_status, new_status, changed_by, comment)
    VALUES (p_order_id, v_order.status, 'cerrado', v_user_id, 'Resolución parcial: ' || p_reason || '. ' || p_freelancer_percentage || '% (' || v_escrow.currency || ' ' || v_payout_amount || ' netos) liberado al freelancer.');

    RETURN jsonb_build_object(
        'success', true,
        'order_id', p_order_id,
        'payout_amount', v_payout_amount,
        'client_refund', v_cl_refund,
        'freelancer_percentage', p_freelancer_percentage,
        'status', 'partially_released'
    );
END;
$$;

-- ------------------------------------------------------------------------------
-- 6. RPCs DE RETIROS DE BILLETERA Y CONFIGURACIÓN ADMIN
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.request_wallet_withdrawal(
    p_currency TEXT,
    p_amount NUMERIC,
    p_method TEXT,
    p_destination_details JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_wallet public.wallets%ROWTYPE;
    v_withdrawal_id UUID;
    v_curr TEXT;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuario no autenticado.';
    END IF;

    v_curr := UPPER(p_currency);
    IF v_curr NOT IN ('BOB', 'USD') THEN
        RAISE EXCEPTION 'Moneda inválida.';
    END IF;

    IF p_method NOT IN ('banco_bolivia', 'qr_simple', 'solana_usdc') THEN
        RAISE EXCEPTION 'Método de retiro inválido.';
    END IF;

    IF p_amount IS NULL OR p_amount <= 0 THEN
        RAISE EXCEPTION 'El monto de retiro debe ser mayor a 0.';
    END IF;

    PERFORM public.ensure_user_wallet(v_user_id, v_curr);

    SELECT * INTO v_wallet
    FROM public.wallets
    WHERE user_id = v_user_id AND currency = v_curr
    FOR UPDATE;

    IF v_wallet.available_balance < p_amount THEN
        RAISE EXCEPTION 'Saldo disponible insuficiente (tienes % %, solicitaste % %).', v_curr, v_wallet.available_balance, v_curr, p_amount;
    END IF;

    UPDATE public.wallets
    SET available_balance = available_balance - p_amount,
        updated_at = now()
    WHERE id = v_wallet.id;

    INSERT INTO public.withdrawal_requests (
        wallet_id, user_id, amount, currency, method, destination_details, status
    ) VALUES (
        v_wallet.id, v_user_id, p_amount, v_curr, p_method, COALESCE(p_destination_details, '{}'::jsonb), 'pending'
    ) RETURNING id INTO v_withdrawal_id;

    INSERT INTO public.wallet_transactions (wallet_id, user_id, type, amount, currency, description, metadata)
    VALUES (
        v_wallet.id, v_user_id, 'withdrawal_request', -p_amount, v_curr,
        'Solicitud de retiro vía ' || p_method,
        jsonb_build_object('withdrawal_id', v_withdrawal_id, 'method', p_method)
    );

    RETURN jsonb_build_object(
        'success', true,
        'withdrawal_id', v_withdrawal_id,
        'amount', p_amount,
        'currency', v_curr,
        'status', 'pending'
    );
END;
$$;

-- Solo SuperAdmin puede aprobar/completar o rechazar retiros
CREATE OR REPLACE FUNCTION public.admin_process_withdrawal(
    p_withdrawal_id UUID,
    p_decision TEXT,
    p_admin_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_admin_id UUID;
    v_req public.withdrawal_requests%ROWTYPE;
BEGIN
    v_admin_id := auth.uid();
    IF v_admin_id IS NULL OR NOT public.has_role(v_admin_id, 'admin'::role_type) THEN
        RAISE EXCEPTION 'Acceso denegado. Solo SuperAdmin puede procesar retiros financieros.';
    END IF;

    IF p_decision NOT IN ('completed', 'rejected') THEN
        RAISE EXCEPTION 'Decisión inválida (usa completed o rejected).';
    END IF;

    SELECT * INTO v_req FROM public.withdrawal_requests WHERE id = p_withdrawal_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Solicitud de retiro no encontrada.';
    END IF;

    IF v_req.status NOT IN ('pending', 'approved') THEN
        RAISE EXCEPTION 'Esta solicitud de retiro ya fue procesada (%).', v_req.status;
    END IF;

    UPDATE public.withdrawal_requests
    SET status = p_decision,
        processed_by = v_admin_id,
        admin_notes = p_admin_notes,
        processed_at = now(),
        updated_at = now()
    WHERE id = p_withdrawal_id;

    IF p_decision = 'completed' THEN
        UPDATE public.wallets
        SET total_withdrawn = total_withdrawn + v_req.amount, updated_at = now()
        WHERE id = v_req.wallet_id;

        INSERT INTO public.wallet_transactions (wallet_id, user_id, type, amount, currency, description, metadata)
        VALUES (
            v_req.wallet_id, v_req.user_id, 'withdrawal_completed', 0.00, v_req.currency,
            'Retiro completado (' || v_req.method || '): ' || v_req.currency || ' ' || v_req.amount,
            jsonb_build_object('withdrawal_id', p_withdrawal_id, 'notes', p_admin_notes)
        );

        INSERT INTO public.notifications (user_id, title, message, type, data)
        VALUES (
            v_req.user_id,
            'Retiro procesado exitosamente 💸',
            'Tu retiro de ' || v_req.currency || ' ' || v_req.amount || ' vía ' || v_req.method || ' ha sido completado.',
            'system',
            jsonb_build_object('withdrawal_id', p_withdrawal_id, 'url', '/wallet')
        );
    ELSE
        -- Devolver fondos al saldo disponible
        UPDATE public.wallets
        SET available_balance = available_balance + v_req.amount, updated_at = now()
        WHERE id = v_req.wallet_id;

        INSERT INTO public.wallet_transactions (wallet_id, user_id, type, amount, currency, description, metadata)
        VALUES (
            v_req.wallet_id, v_req.user_id, 'withdrawal_rejected', v_req.amount, v_req.currency,
            'Retiro rechazado — saldo devuelto: ' || COALESCE(p_admin_notes, 'Revisar datos de destino'),
            jsonb_build_object('withdrawal_id', p_withdrawal_id)
        );

        INSERT INTO public.notifications (user_id, title, message, type, data)
        VALUES (
            v_req.user_id,
            'Solicitud de retiro rechazada',
            'Se devolvieron ' || v_req.currency || ' ' || v_req.amount || ' a tu Billetera WorkIn. Motivo: ' || COALESCE(p_admin_notes, 'Datos inválidos'),
            'system',
            jsonb_build_object('withdrawal_id', p_withdrawal_id, 'url', '/wallet')
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'withdrawal_id', p_withdrawal_id,
        'status', p_decision
    );
END;
$$;

-- Actualizar configuración global (Solo Admin)
CREATE OR REPLACE FUNCTION public.admin_update_platform_settings(
    p_usd_to_bob_rate NUMERIC DEFAULT NULL,
    p_auto_approve_days INTEGER DEFAULT NULL,
    p_review_reveal_days INTEGER DEFAULT NULL
)
RETURNS public.platform_settings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_admin_id UUID;
    v_updated public.platform_settings%ROWTYPE;
BEGIN
    v_admin_id := auth.uid();
    IF v_admin_id IS NULL OR NOT public.has_role(v_admin_id, 'admin'::role_type) THEN
        RAISE EXCEPTION 'Acceso denegado. Solo SuperAdmin puede modificar la configuración global.';
    END IF;

    UPDATE public.platform_settings
    SET usd_to_bob_rate = COALESCE(p_usd_to_bob_rate, usd_to_bob_rate),
        auto_approve_days = COALESCE(p_auto_approve_days, auto_approve_days),
        review_reveal_days = COALESCE(p_review_reveal_days, review_reveal_days),
        updated_by = v_admin_id,
        updated_at = now()
    WHERE id = 'default'
    RETURNING * INTO v_updated;

    RETURN v_updated;
END;
$$;

-- Actualizar métricas globales del Backoffice (v3 con KYC, retiros, proyectos y desglose BOB/USD)
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_metrics()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_total_users INTEGER;
    v_clients_count INTEGER;
    v_freelancers_count INTEGER;
    v_support_count INTEGER;
    v_admins_count INTEGER;
    v_kyc_pending INTEGER;
    v_kyc_approved INTEGER;

    v_total_orders INTEGER;
    v_active_orders INTEGER;
    v_completed_orders INTEGER;
    v_disputed_orders INTEGER;
    v_open_projects INTEGER;

    v_open_disputes INTEGER;
    v_resolved_disputes INTEGER;
    v_withdrawals_pending INTEGER;

    v_total_escrow_held NUMERIC(12, 2);
    v_total_escrow_released NUMERIC(12, 2);
    v_total_platform_fees NUMERIC(12, 2);
    v_escrow_held_bob NUMERIC(12, 2);
    v_escrow_held_usd NUMERIC(12, 2);
    v_fees_bob NUMERIC(12, 2);
    v_fees_usd NUMERIC(12, 2);
BEGIN
    IF NOT public.is_support_or_admin(auth.uid()) THEN
        RAISE EXCEPTION 'Acceso denegado. Se requiere rol de soporte o administrador.';
    END IF;

    SELECT COUNT(*) INTO v_total_users FROM public.profiles;
    SELECT COUNT(DISTINCT user_id) INTO v_clients_count FROM public.user_roles WHERE role = 'cliente' AND active = true;
    SELECT COUNT(DISTINCT user_id) INTO v_freelancers_count FROM public.user_roles WHERE role = 'freelancer' AND active = true;
    SELECT COUNT(DISTINCT user_id) INTO v_support_count FROM public.user_roles WHERE role = 'soporte' AND active = true;
    SELECT COUNT(DISTINCT user_id) INTO v_admins_count FROM public.user_roles WHERE role = 'admin' AND active = true;
    SELECT COUNT(*) INTO v_kyc_pending FROM public.freelancer_verifications WHERE status = 'pending';
    SELECT COUNT(*) INTO v_kyc_approved FROM public.freelancer_verifications WHERE status = 'approved';

    SELECT COUNT(*) INTO v_total_orders FROM public.orders;
    SELECT COUNT(*) INTO v_active_orders FROM public.orders WHERE status IN ('esperando_pago', 'en_progreso', 'entregado', 'acordado');
    SELECT COUNT(*) INTO v_completed_orders FROM public.orders WHERE status IN ('aprobado', 'cerrado');
    SELECT COUNT(*) INTO v_disputed_orders FROM public.orders WHERE status = 'en_disputa';
    SELECT COUNT(*) INTO v_open_projects FROM public.open_projects WHERE status = 'open';

    SELECT COUNT(*) INTO v_open_disputes FROM public.disputes WHERE status IN ('open', 'under_review');
    SELECT COUNT(*) INTO v_resolved_disputes FROM public.disputes WHERE status IN ('resolved', 'cancelled');
    SELECT COUNT(*) INTO v_withdrawals_pending FROM public.withdrawal_requests WHERE status = 'pending';

    SELECT COALESCE(SUM(amount), 0.00) INTO v_total_escrow_held FROM public.escrow_holds WHERE status = 'held';
    SELECT COALESCE(SUM(amount), 0.00) INTO v_total_escrow_released FROM public.escrow_holds WHERE status = 'released';
    SELECT COALESCE(SUM(fee_amount), 0.00) INTO v_total_platform_fees FROM public.platform_fees;

    SELECT COALESCE(SUM(amount), 0.00) INTO v_escrow_held_bob FROM public.escrow_holds WHERE status = 'held' AND currency = 'BOB';
    SELECT COALESCE(SUM(amount), 0.00) INTO v_escrow_held_usd FROM public.escrow_holds WHERE status = 'held' AND currency = 'USD';
    SELECT COALESCE(SUM(fee_amount), 0.00) INTO v_fees_bob FROM public.platform_fees WHERE currency = 'BOB';
    SELECT COALESCE(SUM(fee_amount), 0.00) INTO v_fees_usd FROM public.platform_fees WHERE currency = 'USD';

    RETURN jsonb_build_object(
        'users', jsonb_build_object(
            'total', v_total_users,
            'clients', v_clients_count,
            'freelancers', v_freelancers_count,
            'support', v_support_count,
            'admins', v_admins_count,
            'kyc_pending', v_kyc_pending,
            'kyc_approved', v_kyc_approved
        ),
        'orders', jsonb_build_object(
            'total', v_total_orders,
            'active', v_active_orders,
            'completed', v_completed_orders,
            'disputed', v_disputed_orders,
            'open_projects', v_open_projects
        ),
        'disputes', jsonb_build_object(
            'open', v_open_disputes,
            'resolved', v_resolved_disputes
        ),
        'financials', jsonb_build_object(
            'escrow_held', v_total_escrow_held,
            'escrow_released', v_total_escrow_released,
            'platform_fees', v_total_platform_fees,
            'escrow_held_bob', v_escrow_held_bob,
            'escrow_held_usd', v_escrow_held_usd,
            'platform_fees_bob', v_fees_bob,
            'platform_fees_usd', v_fees_usd,
            'withdrawals_pending', v_withdrawals_pending
        )
    );
END;
$$;

-- ------------------------------------------------------------------------------
-- 7. CORREGIR URL DE NOTIFICACIÓN DE DISPUTAS + HABILITAR REALTIME NUEVAS TABLAS
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trigger_notify_dispute_event()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    ord RECORD;
    initiator_name TEXT;
BEGIN
    SELECT title INTO ord FROM public.orders WHERE id = NEW.order_id;
    SELECT COALESCE(full_name, 'La otra parte') INTO initiator_name FROM public.profiles WHERE id = NEW.initiator_id;

    IF TG_OP = 'INSERT' THEN
        INSERT INTO public.notifications (user_id, title, message, type, data)
        VALUES (
            NEW.respondent_id,
            'Disputa abierta en tu pedido ⚠️',
            initiator_name || ' ha iniciado una disputa sobre "' || COALESCE(ord.title, 'el pedido') || '". Motivo: ' || NEW.reason,
            'dispute_opened',
            jsonb_build_object('dispute_id', NEW.id, 'order_id', NEW.order_id, 'url', '/orders/' || NEW.order_id)
        );
    ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'resolved' THEN
        INSERT INTO public.notifications (user_id, title, message, type, data)
        VALUES
        (
            NEW.initiator_id,
            'Disputa Resuelta ✅',
            'El equipo de mediación ha resuelto la disputa de "' || COALESCE(ord.title, 'el pedido') || '".',
            'dispute_resolved',
            jsonb_build_object('dispute_id', NEW.id, 'order_id', NEW.order_id, 'url', '/orders/' || NEW.order_id)
        ),
        (
            NEW.respondent_id,
            'Disputa Resuelta ✅',
            'El equipo de mediación ha resuelto la disputa de "' || COALESCE(ord.title, 'el pedido') || '".',
            'dispute_resolved',
            jsonb_build_object('dispute_id', NEW.id, 'order_id', NEW.order_id, 'url', '/orders/' || NEW.order_id)
        );
    END IF;

    RETURN NEW;
END;
$$;

-- Habilitar Realtime en las nuevas tablas operativas
DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'freelancer_verifications',
        'open_projects',
        'project_proposals',
        'order_milestones',
        'order_deliveries',
        'chat_proposals',
        'wallets',
        'wallet_transactions',
        'withdrawal_requests',
        'platform_settings'
    ]
    LOOP
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime' AND tablename = t
        ) THEN
            EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
        END IF;
    END LOOP;
END $$;
