-- ==============================================================================
-- WORKIN v3 — FASE 1 (PARTE A):
-- Configuración de plataforma, Perfiles públicos, KYC obligatorio,
-- Marketplace Híbrido (Servicios + Proyectos Abiertos + Favoritos),
-- Propuestas Formales, Hitos (Milestones), Entregas y Reseñas Bilaterales
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. CONFIGURACIÓN GLOBAL DE PLATAFORMA (Singleton editable solo por Admin)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_settings (
    id TEXT PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
    usd_to_bob_rate NUMERIC(10, 4) NOT NULL DEFAULT 6.9600 CHECK (usd_to_bob_rate > 0),
    client_fee_rate NUMERIC(5, 4) NOT NULL DEFAULT 0.0500 CHECK (client_fee_rate >= 0 AND client_fee_rate <= 0.5),
    freelancer_fee_rate NUMERIC(5, 4) NOT NULL DEFAULT 0.0500 CHECK (freelancer_fee_rate >= 0 AND freelancer_fee_rate <= 0.5),
    auto_approve_days INTEGER NOT NULL DEFAULT 5 CHECK (auto_approve_days >= 1 AND auto_approve_days <= 30),
    review_reveal_days INTEGER NOT NULL DEFAULT 7 CHECK (review_reveal_days >= 1 AND review_reveal_days <= 30),
    min_order_bob NUMERIC(10, 2) NOT NULL DEFAULT 20.00 CHECK (min_order_bob > 0),
    min_order_usd NUMERIC(10, 2) NOT NULL DEFAULT 5.00 CHECK (min_order_usd > 0),
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.platform_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "platform_settings_select_public" ON public.platform_settings;
CREATE POLICY "platform_settings_select_public"
    ON public.platform_settings FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "platform_settings_update_admin" ON public.platform_settings;
CREATE POLICY "platform_settings_update_admin"
    ON public.platform_settings FOR UPDATE
    TO authenticated
    USING (public.has_role(auth.uid(), 'admin'::role_type))
    WITH CHECK (public.has_role(auth.uid(), 'admin'::role_type));

-- ------------------------------------------------------------------------------
-- 2. EXTENSIÓN DE PROFILES + PROTECCIÓN DE CAMPOS ADMIN + VISTA PÚBLICA
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS country TEXT NOT NULL DEFAULT 'BO',
    ADD COLUMN IF NOT EXISTS city TEXT,
    ADD COLUMN IF NOT EXISTS languages TEXT[] NOT NULL DEFAULT ARRAY['es']::TEXT[],
    ADD COLUMN IF NOT EXISTS education TEXT,
    ADD COLUMN IF NOT EXISTS availability TEXT NOT NULL DEFAULT 'available'
        CHECK (availability IN ('available', 'busy', 'unavailable')),
    ADD COLUMN IF NOT EXISTS response_time_hours INTEGER NOT NULL DEFAULT 2 CHECK (response_time_hours >= 1),
    ADD COLUMN IF NOT EXISTS kyc_status TEXT NOT NULL DEFAULT 'not_submitted'
        CHECK (kyc_status IN ('not_submitted', 'pending', 'approved', 'rejected')),
    ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS client_rating_avg NUMERIC(3, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS client_reviews_count INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS preferred_language TEXT NOT NULL DEFAULT 'es'
        CHECK (preferred_language IN ('es', 'en')),
    ADD COLUMN IF NOT EXISTS preferred_currency TEXT NOT NULL DEFAULT 'BOB'
        CHECK (preferred_currency IN ('BOB', 'USD')),
    ADD COLUMN IF NOT EXISTS solana_wallet_address TEXT;

-- Trigger de protección: usuarios normales no pueden auto-verificarse ni alterar métricas/suspensión
CREATE OR REPLACE FUNCTION public.protect_profile_admin_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF current_user = 'authenticated' AND NOT public.is_support_or_admin(auth.uid()) THEN
        IF NEW.kyc_status IS DISTINCT FROM OLD.kyc_status
           OR NEW.is_verified IS DISTINCT FROM OLD.is_verified
           OR NEW.is_suspended IS DISTINCT FROM OLD.is_suspended
           OR NEW.rating_avg IS DISTINCT FROM OLD.rating_avg
           OR NEW.reviews_count IS DISTINCT FROM OLD.reviews_count
           OR NEW.client_rating_avg IS DISTINCT FROM OLD.client_rating_avg
           OR NEW.client_reviews_count IS DISTINCT FROM OLD.client_reviews_count THEN
            RAISE EXCEPTION 'No tienes permisos para modificar campos administrativos o de verificación del perfil.';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_admin_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_admin_fields
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.protect_profile_admin_fields();

-- Permitir lectura pública (visitantes sin login) de perfiles no suspendidos para Marketplace y /freelancers/:id
DROP POLICY IF EXISTS "profiles_select_public_anon" ON public.profiles;
CREATE POLICY "profiles_select_public_anon"
    ON public.profiles FOR SELECT
    TO anon
    USING (is_suspended = false);

-- Permitir a admin/soporte actualizar campos de moderación/suspensión de perfiles
DROP POLICY IF EXISTS "profiles_update_support_admin" ON public.profiles;
CREATE POLICY "profiles_update_support_admin"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (public.is_support_or_admin(auth.uid()))
    WITH CHECK (public.is_support_or_admin(auth.uid()));

-- Vista pública limpia (oculta phone, phone_verified, solana_wallet_address y usuarios suspendidos)
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT
    id,
    full_name,
    avatar_url,
    headline,
    bio,
    hourly_rate,
    skills,
    portfolio,
    country,
    city,
    languages,
    education,
    availability,
    response_time_hours,
    kyc_status,
    is_verified,
    rating_avg,
    reviews_count,
    client_rating_avg,
    client_reviews_count,
    created_at
FROM public.profiles
WHERE is_suspended = false;

GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- ------------------------------------------------------------------------------
-- 3. KYC OBLIGATORIO PARA FREELANCERS + BUCKET PRIVADO 'kyc-documents'
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.freelancer_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL CHECK (document_type IN ('ci', 'pasaporte', 'credencial_universitaria')),
    document_number TEXT NOT NULL,
    country TEXT NOT NULL DEFAULT 'BO',
    city TEXT NOT NULL,
    university_or_institution TEXT,
    document_front_url TEXT NOT NULL,
    document_back_url TEXT,
    selfie_url TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    rejection_reason TEXT,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_freelancer_verifications_status ON public.freelancer_verifications(status);
CREATE INDEX IF NOT EXISTS idx_freelancer_verifications_user_id ON public.freelancer_verifications(user_id);

DROP TRIGGER IF EXISTS trg_freelancer_verifications_updated_at ON public.freelancer_verifications;
CREATE TRIGGER trg_freelancer_verifications_updated_at
    BEFORE UPDATE ON public.freelancer_verifications
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.freelancer_verifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "kyc_select_own_or_support" ON public.freelancer_verifications;
CREATE POLICY "kyc_select_own_or_support"
    ON public.freelancer_verifications FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id OR public.is_support_or_admin(auth.uid()));

DROP POLICY IF EXISTS "kyc_insert_own" ON public.freelancer_verifications;
CREATE POLICY "kyc_insert_own"
    ON public.freelancer_verifications FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id AND status = 'pending');

DROP POLICY IF EXISTS "kyc_update_own_resubmit" ON public.freelancer_verifications;
CREATE POLICY "kyc_update_own_resubmit"
    ON public.freelancer_verifications FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id AND status = 'rejected')
    WITH CHECK (auth.uid() = user_id AND status = 'pending');

DROP POLICY IF EXISTS "kyc_manage_support" ON public.freelancer_verifications;
CREATE POLICY "kyc_manage_support"
    ON public.freelancer_verifications FOR UPDATE
    TO authenticated
    USING (public.is_support_or_admin(auth.uid()))
    WITH CHECK (public.is_support_or_admin(auth.uid()));

-- Bucket privado para documentos KYC
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'kyc-documents',
    'kyc-documents',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
    public = false,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'KYC Owner Upload'
    ) THEN
        CREATE POLICY "KYC Owner Upload"
        ON storage.objects FOR INSERT
        TO authenticated
        WITH CHECK (
            bucket_id = 'kyc-documents'
            AND (storage.foldername(name))[1] = auth.uid()::text
        );
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'KYC Owner or Support Read'
    ) THEN
        CREATE POLICY "KYC Owner or Support Read"
        ON storage.objects FOR SELECT
        TO authenticated
        USING (
            bucket_id = 'kyc-documents'
            AND (
                (storage.foldername(name))[1] = auth.uid()::text
                OR public.is_support_or_admin(auth.uid())
            )
        );
    END IF;
END $$;

-- Función auxiliar SECURITY DEFINER para chequear KYC aprobado sin recursión
CREATE OR REPLACE FUNCTION public.is_kyc_approved(lookup_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = lookup_user_id
          AND kyc_status = 'approved'
          AND is_verified = true
          AND is_suspended = false
    );
$$;

-- RPC: Enviar o reenviar solicitud KYC (activa rol freelancer sin desactivar cliente)
CREATE OR REPLACE FUNCTION public.submit_freelancer_kyc(
    p_document_type TEXT,
    p_document_number TEXT,
    p_country TEXT,
    p_city TEXT,
    p_document_front_url TEXT,
    p_document_back_url TEXT DEFAULT NULL,
    p_selfie_url TEXT DEFAULT NULL,
    p_university_or_institution TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID;
    v_verification_id UUID;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuario no autenticado.';
    END IF;

    IF p_document_type NOT IN ('ci', 'pasaporte', 'credencial_universitaria') THEN
        RAISE EXCEPTION 'Tipo de documento inválido.';
    END IF;

    IF trim(coalesce(p_document_number, '')) = '' OR trim(coalesce(p_document_front_url, '')) = '' THEN
        RAISE EXCEPTION 'El número de documento y la imagen frontal son obligatorios.';
    END IF;

    -- Asegurar rol freelancer activo (manteniendo cliente simultáneo)
    INSERT INTO public.user_roles (user_id, role, active)
    VALUES (v_user_id, 'freelancer', true)
    ON CONFLICT (user_id, role) DO UPDATE SET active = true;

    INSERT INTO public.freelancer_verifications (
        user_id,
        document_type,
        document_number,
        country,
        city,
        university_or_institution,
        document_front_url,
        document_back_url,
        selfie_url,
        status,
        rejection_reason,
        submitted_at,
        reviewed_at,
        reviewer_id
    ) VALUES (
        v_user_id,
        p_document_type,
        trim(p_document_number),
        coalesce(nullif(trim(p_country), ''), 'BO'),
        trim(p_city),
        nullif(trim(coalesce(p_university_or_institution, '')), ''),
        p_document_front_url,
        p_document_back_url,
        p_selfie_url,
        'pending',
        NULL,
        now(),
        NULL,
        NULL
    )
    ON CONFLICT (user_id) DO UPDATE SET
        document_type = EXCLUDED.document_type,
        document_number = EXCLUDED.document_number,
        country = EXCLUDED.country,
        city = EXCLUDED.city,
        university_or_institution = EXCLUDED.university_or_institution,
        document_front_url = EXCLUDED.document_front_url,
        document_back_url = EXCLUDED.document_back_url,
        selfie_url = EXCLUDED.selfie_url,
        status = 'pending',
        rejection_reason = NULL,
        submitted_at = now(),
        reviewed_at = NULL,
        reviewer_id = NULL,
        updated_at = now()
    RETURNING id INTO v_verification_id;

    UPDATE public.profiles
    SET kyc_status = 'pending',
        is_verified = false,
        country = coalesce(nullif(trim(p_country), ''), 'BO'),
        city = trim(p_city),
        education = coalesce(nullif(trim(coalesce(p_university_or_institution, '')), ''), education),
        updated_at = now()
    WHERE id = v_user_id;

    RETURN jsonb_build_object(
        'success', true,
        'verification_id', v_verification_id,
        'status', 'pending'
    );
END;
$$;

-- RPC: Aprobar o rechazar KYC (solo Soporte o Admin)
CREATE OR REPLACE FUNCTION public.review_freelancer_kyc(
    p_verification_id UUID,
    p_decision TEXT,
    p_rejection_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_reviewer_id UUID;
    v_verif public.freelancer_verifications%ROWTYPE;
BEGIN
    v_reviewer_id := auth.uid();
    IF v_reviewer_id IS NULL OR NOT public.is_support_or_admin(v_reviewer_id) THEN
        RAISE EXCEPTION 'Acceso denegado. Solo Soporte o Admin pueden revisar solicitudes KYC.';
    END IF;

    IF p_decision NOT IN ('approved', 'rejected') THEN
        RAISE EXCEPTION 'Decisión inválida. Usa approved o rejected.';
    END IF;

    IF p_decision = 'rejected' AND trim(coalesce(p_rejection_reason, '')) = '' THEN
        RAISE EXCEPTION 'Debes especificar el motivo del rechazo.';
    END IF;

    SELECT * INTO v_verif FROM public.freelancer_verifications WHERE id = p_verification_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Solicitud KYC no encontrada.';
    END IF;

    UPDATE public.freelancer_verifications
    SET status = p_decision,
        reviewer_id = v_reviewer_id,
        rejection_reason = CASE WHEN p_decision = 'rejected' THEN trim(p_rejection_reason) ELSE NULL END,
        reviewed_at = now(),
        updated_at = now()
    WHERE id = p_verification_id;

    UPDATE public.profiles
    SET kyc_status = p_decision,
        is_verified = (p_decision = 'approved'),
        updated_at = now()
    WHERE id = v_verif.user_id;

    IF p_decision = 'approved' THEN
        INSERT INTO public.user_roles (user_id, role, active)
        VALUES (v_verif.user_id, 'freelancer', true)
        ON CONFLICT (user_id, role) DO UPDATE SET active = true;

        INSERT INTO public.notifications (user_id, title, message, type, data)
        VALUES (
            v_verif.user_id,
            '¡Verificación KYC Aprobada! ✓',
            'Tu identidad fue verificada. Ya puedes publicar servicios y postular a proyectos en WorkIn.',
            'system',
            jsonb_build_object('kyc_status', 'approved', 'url', '/freelancer/dashboard')
        );
    ELSE
        INSERT INTO public.notifications (user_id, title, message, type, data)
        VALUES (
            v_verif.user_id,
            'Verificación KYC Observada',
            'Tu solicitud KYC requiere correcciones: ' || trim(p_rejection_reason),
            'system',
            jsonb_build_object('kyc_status', 'rejected', 'url', '/profile')
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'verification_id', p_verification_id,
        'user_id', v_verif.user_id,
        'status', p_decision
    );
END;
$$;

-- ------------------------------------------------------------------------------
-- 4. SERVICIOS: MONEDA (BOB/USD), MODERACIÓN Y KYC OBLIGATORIO EN RLS
-- ------------------------------------------------------------------------------
ALTER TABLE public.services
    ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'BOB'
        CHECK (currency IN ('BOB', 'USD')),
    ADD COLUMN IF NOT EXISTS is_moderated_hidden BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS moderation_reason TEXT,
    ADD COLUMN IF NOT EXISTS allow_custom_proposals BOOLEAN NOT NULL DEFAULT true;

DROP POLICY IF EXISTS "services_select_public" ON public.services;
CREATE POLICY "services_select_public"
    ON public.services FOR SELECT
    USING (
        (status = 'active' AND is_moderated_hidden = false)
        OR auth.uid() = freelancer_id
        OR public.is_support_or_admin(auth.uid())
    );

DROP POLICY IF EXISTS "services_insert_freelancer" ON public.services;
CREATE POLICY "services_insert_freelancer"
    ON public.services FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = freelancer_id
        AND public.has_role(auth.uid(), 'freelancer'::role_type)
        AND public.is_kyc_approved(auth.uid())
    );

DROP POLICY IF EXISTS "services_moderate_support" ON public.services;
CREATE POLICY "services_moderate_support"
    ON public.services FOR UPDATE
    TO authenticated
    USING (public.is_support_or_admin(auth.uid()))
    WITH CHECK (public.is_support_or_admin(auth.uid()));

-- ------------------------------------------------------------------------------
-- 5. MARKETPLACE HÍBRIDO: PROYECTOS ABIERTOS, POSTULACIONES Y FAVORITOS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.open_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    budget_min NUMERIC(10, 2) CHECK (budget_min IS NULL OR budget_min > 0),
    budget_max NUMERIC(10, 2) CHECK (budget_max IS NULL OR budget_max > 0),
    currency TEXT NOT NULL DEFAULT 'BOB' CHECK (currency IN ('BOB', 'USD')),
    delivery_days INTEGER NOT NULL DEFAULT 7 CHECK (delivery_days > 0),
    preferred_language TEXT NOT NULL DEFAULT 'es',
    attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'in_progress', 'closed', 'cancelled', 'moderated_hidden')),
    moderation_reason TEXT,
    accepted_proposal_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.project_proposals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.open_projects(id) ON DELETE CASCADE,
    freelancer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    cover_letter TEXT NOT NULL,
    proposed_price NUMERIC(10, 2) NOT NULL CHECK (proposed_price > 0),
    currency TEXT NOT NULL DEFAULT 'BOB' CHECK (currency IN ('BOB', 'USD')),
    delivery_days INTEGER NOT NULL CHECK (delivery_days > 0),
    revisions_included INTEGER NOT NULL DEFAULT 2 CHECK (revisions_included >= 0),
    payment_mode TEXT NOT NULL DEFAULT 'single' CHECK (payment_mode IN ('single', 'milestones')),
    milestones_plan JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'accepted', 'rejected', 'withdrawn')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (project_id, freelancer_id)
);

CREATE INDEX IF NOT EXISTS idx_open_projects_status ON public.open_projects(status);
CREATE INDEX IF NOT EXISTS idx_open_projects_category ON public.open_projects(category_id);
CREATE INDEX IF NOT EXISTS idx_open_projects_client ON public.open_projects(client_id);
CREATE INDEX IF NOT EXISTS idx_project_proposals_project ON public.project_proposals(project_id);
CREATE INDEX IF NOT EXISTS idx_project_proposals_freelancer ON public.project_proposals(freelancer_id);

DROP TRIGGER IF EXISTS trg_open_projects_updated_at ON public.open_projects;
CREATE TRIGGER trg_open_projects_updated_at
    BEFORE UPDATE ON public.open_projects
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_project_proposals_updated_at ON public.project_proposals;
CREATE TRIGGER trg_project_proposals_updated_at
    BEFORE UPDATE ON public.project_proposals
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.open_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_proposals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "open_projects_select_visible" ON public.open_projects;
CREATE POLICY "open_projects_select_visible"
    ON public.open_projects FOR SELECT
    USING (
        status = 'open'
        OR auth.uid() = client_id
        OR public.is_support_or_admin(auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.project_proposals pp
            WHERE pp.project_id = open_projects.id AND pp.freelancer_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "open_projects_insert_client" ON public.open_projects;
CREATE POLICY "open_projects_insert_client"
    ON public.open_projects FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = client_id);

DROP POLICY IF EXISTS "open_projects_update_owner_or_support" ON public.open_projects;
CREATE POLICY "open_projects_update_owner_or_support"
    ON public.open_projects FOR UPDATE
    TO authenticated
    USING (auth.uid() = client_id OR public.is_support_or_admin(auth.uid()))
    WITH CHECK (auth.uid() = client_id OR public.is_support_or_admin(auth.uid()));

DROP POLICY IF EXISTS "project_proposals_select_involved" ON public.project_proposals;
CREATE POLICY "project_proposals_select_involved"
    ON public.project_proposals FOR SELECT
    TO authenticated
    USING (
        auth.uid() = freelancer_id
        OR public.is_support_or_admin(auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.open_projects op
            WHERE op.id = project_proposals.project_id AND op.client_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "project_proposals_insert_kyc_freelancer" ON public.project_proposals;
CREATE POLICY "project_proposals_insert_kyc_freelancer"
    ON public.project_proposals FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = freelancer_id
        AND public.has_role(auth.uid(), 'freelancer'::role_type)
        AND public.is_kyc_approved(auth.uid())
        AND EXISTS (
            SELECT 1 FROM public.open_projects op
            WHERE op.id = project_id
              AND op.status = 'open'
              AND op.client_id != auth.uid()
        )
    );

DROP POLICY IF EXISTS "project_proposals_update_own" ON public.project_proposals;
CREATE POLICY "project_proposals_update_own"
    ON public.project_proposals FOR UPDATE
    TO authenticated
    USING (auth.uid() = freelancer_id AND status = 'pending')
    WITH CHECK (auth.uid() = freelancer_id AND status IN ('pending', 'withdrawn'));

-- Favoritos (servicios o freelancers)
CREATE TABLE IF NOT EXISTS public.favorites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    service_id UUID REFERENCES public.services(id) ON DELETE CASCADE,
    freelancer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (
        (service_id IS NOT NULL AND freelancer_id IS NULL)
        OR (service_id IS NULL AND freelancer_id IS NOT NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_favorites_unique_service
    ON public.favorites(user_id, service_id) WHERE service_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_favorites_unique_freelancer
    ON public.favorites(user_id, freelancer_id) WHERE freelancer_id IS NOT NULL;

ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "favorites_all_own" ON public.favorites;
CREATE POLICY "favorites_all_own"
    ON public.favorites FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 6. ÓRDENES EXTENDIDAS, HITOS, ENTREGAS Y PROPUESTAS FORMALES EN CHAT
-- ------------------------------------------------------------------------------
ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'BOB'
        CHECK (currency IN ('BOB', 'USD')),
    ADD COLUMN IF NOT EXISTS subtotal NUMERIC(10, 2),
    ADD COLUMN IF NOT EXISTS client_fee NUMERIC(10, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS freelancer_fee NUMERIC(10, 2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS exchange_rate_snapshot NUMERIC(10, 4) NOT NULL DEFAULT 6.9600,
    ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES public.open_projects(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS proposal_id UUID REFERENCES public.project_proposals(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS payment_mode TEXT NOT NULL DEFAULT 'single'
        CHECK (payment_mode IN ('single', 'milestones')),
    ADD COLUMN IF NOT EXISTS revisions_included INTEGER NOT NULL DEFAULT 2 CHECK (revisions_included >= 0),
    ADD COLUMN IF NOT EXISTS revisions_used INTEGER NOT NULL DEFAULT 0 CHECK (revisions_used >= 0),
    ADD COLUMN IF NOT EXISTS auto_approve_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS cancel_requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS cancel_reason TEXT;

-- Hitos / Milestones de orden
CREATE TABLE IF NOT EXISTS public.order_milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 1,
    title TEXT NOT NULL,
    description TEXT,
    subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal > 0),
    client_fee NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    freelancer_fee NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total_charged NUMERIC(10, 2) NOT NULL CHECK (total_charged > 0),
    freelancer_net NUMERIC(10, 2) NOT NULL CHECK (freelancer_net > 0),
    currency TEXT NOT NULL DEFAULT 'BOB' CHECK (currency IN ('BOB', 'USD')),
    delivery_days INTEGER NOT NULL DEFAULT 3 CHECK (delivery_days > 0),
    status TEXT NOT NULL DEFAULT 'pendiente'
        CHECK (status IN ('pendiente', 'esperando_pago', 'en_progreso', 'entregado', 'aprobado', 'en_disputa', 'reembolsado', 'cancelado')),
    delivered_at TIMESTAMPTZ,
    auto_approve_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_milestones_order ON public.order_milestones(order_id, position);

DROP TRIGGER IF EXISTS trg_order_milestones_updated_at ON public.order_milestones;
CREATE TRIGGER trg_order_milestones_updated_at
    BEFORE UPDATE ON public.order_milestones
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.order_milestones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "order_milestones_select_involved" ON public.order_milestones;
CREATE POLICY "order_milestones_select_involved"
    ON public.order_milestones FOR SELECT
    TO authenticated
    USING (
        public.is_support_or_admin(auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.orders o
            WHERE o.id = order_milestones.order_id
              AND (o.client_id = auth.uid() OR o.freelancer_id = auth.uid())
        )
    );

-- Entregas formales con archivos/links y revisiones
CREATE TABLE IF NOT EXISTS public.order_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    milestone_id UUID REFERENCES public.order_milestones(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    notes TEXT NOT NULL,
    attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
    external_links JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'submitted'
        CHECK (status IN ('submitted', 'approved', 'changes_requested')),
    revision_feedback TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_deliveries_order ON public.order_deliveries(order_id, created_at DESC);

ALTER TABLE public.order_deliveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "order_deliveries_select_involved" ON public.order_deliveries;
CREATE POLICY "order_deliveries_select_involved"
    ON public.order_deliveries FOR SELECT
    TO authenticated
    USING (
        public.is_support_or_admin(auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.orders o
            WHERE o.id = order_deliveries.order_id
              AND (o.client_id = auth.uid() OR o.freelancer_id = auth.uid())
        )
    );

-- Tarjetas de Propuesta Formal dentro del chat
CREATE TABLE IF NOT EXISTS public.chat_proposals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    message_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    freelancer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'BOB' CHECK (currency IN ('BOB', 'USD')),
    subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal > 0),
    delivery_days INTEGER NOT NULL CHECK (delivery_days > 0),
    revisions_included INTEGER NOT NULL DEFAULT 2 CHECK (revisions_included >= 0),
    payment_mode TEXT NOT NULL DEFAULT 'single' CHECK (payment_mode IN ('single', 'milestones')),
    deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
    milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'accepted', 'rejected', 'expired', 'withdrawn')),
    resulting_order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chat_proposals_conversation ON public.chat_proposals(conversation_id);

DROP TRIGGER IF EXISTS trg_chat_proposals_updated_at ON public.chat_proposals;
CREATE TRIGGER trg_chat_proposals_updated_at
    BEFORE UPDATE ON public.chat_proposals
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.chat_proposals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "chat_proposals_select_participants" ON public.chat_proposals;
CREATE POLICY "chat_proposals_select_participants"
    ON public.chat_proposals FOR SELECT
    TO authenticated
    USING (
        auth.uid() = client_id
        OR auth.uid() = freelancer_id
        OR public.is_support_or_admin(auth.uid())
    );

DROP POLICY IF EXISTS "chat_proposals_insert_kyc_freelancer" ON public.chat_proposals;
CREATE POLICY "chat_proposals_insert_kyc_freelancer"
    ON public.chat_proposals FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = sender_id
        AND auth.uid() = freelancer_id
        AND public.is_kyc_approved(auth.uid())
        AND EXISTS (
            SELECT 1 FROM public.conversations c
            WHERE c.id = conversation_id
              AND c.client_id = client_id
              AND c.freelancer_id = freelancer_id
        )
    );

DROP POLICY IF EXISTS "chat_proposals_update_participants" ON public.chat_proposals;
CREATE POLICY "chat_proposals_update_participants"
    ON public.chat_proposals FOR UPDATE
    TO authenticated
    USING (
        status = 'pending'
        AND (auth.uid() = client_id OR auth.uid() = freelancer_id)
    )
    WITH CHECK (
        (auth.uid() = freelancer_id AND status = 'withdrawn')
        OR (auth.uid() = client_id AND status = 'rejected')
    );

-- Extensión de messages para Tarjetas de Propuesta y bandera anti-evasión
ALTER TABLE public.messages
    ADD COLUMN IF NOT EXISTS message_type TEXT NOT NULL DEFAULT 'text'
        CHECK (message_type IN ('text', 'proposal', 'system')),
    ADD COLUMN IF NOT EXISTS proposal_id UUID REFERENCES public.chat_proposals(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS flagged_evasion BOOLEAN NOT NULL DEFAULT false;

-- Soporte también puede ver order_requirements y order_status_history para mediación
DROP POLICY IF EXISTS "order_requirements_select_support" ON public.order_requirements;
CREATE POLICY "order_requirements_select_support"
    ON public.order_requirements FOR SELECT
    TO authenticated
    USING (public.is_support_or_admin(auth.uid()));

DROP POLICY IF EXISTS "order_status_history_select_support" ON public.order_status_history;
CREATE POLICY "order_status_history_select_support"
    ON public.order_status_history FOR SELECT
    TO authenticated
    USING (public.is_support_or_admin(auth.uid()));

-- ------------------------------------------------------------------------------
-- 7. RESEÑAS BILATERALES CON REVELACIÓN SIMULTÁNEA (7 DÍAS)
-- ------------------------------------------------------------------------------
ALTER TABLE public.reviews
    ADD COLUMN IF NOT EXISTS reviewer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS reviewee_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS reviewer_role TEXT NOT NULL DEFAULT 'client'
        CHECK (reviewer_role IN ('client', 'freelancer')),
    ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS publish_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '7 days');

-- Backfill seguro para filas existentes
UPDATE public.reviews
SET reviewer_id = COALESCE(reviewer_id, client_id),
    reviewee_id = COALESCE(reviewee_id, freelancer_id),
    is_published = true
WHERE reviewer_id IS NULL;

ALTER TABLE public.reviews DROP CONSTRAINT IF EXISTS reviews_order_id_key;
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'reviews_order_reviewer_role_unique'
    ) THEN
        ALTER TABLE public.reviews
            ADD CONSTRAINT reviews_order_reviewer_role_unique UNIQUE (order_id, reviewer_role);
    END IF;
END $$;

-- Trigger de revelación simultánea bilateral
CREATE OR REPLACE FUNCTION public.handle_bilateral_review_publish()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_reveal_days INTEGER;
    v_has_counterpart BOOLEAN;
BEGIN
    SELECT review_reveal_days INTO v_reveal_days FROM public.platform_settings WHERE id = 'default';
    v_reveal_days := COALESCE(v_reveal_days, 7);

    IF NEW.reviewer_role = 'client' THEN
        NEW.reviewer_id := COALESCE(NEW.reviewer_id, NEW.client_id);
        NEW.reviewee_id := COALESCE(NEW.reviewee_id, NEW.freelancer_id);
    ELSE
        NEW.reviewer_id := COALESCE(NEW.reviewer_id, NEW.freelancer_id);
        NEW.reviewee_id := COALESCE(NEW.reviewee_id, NEW.client_id);
    END IF;

    NEW.publish_at := COALESCE(NEW.publish_at, now() + (v_reveal_days || ' days')::INTERVAL);

    SELECT EXISTS (
        SELECT 1 FROM public.reviews
        WHERE order_id = NEW.order_id
          AND reviewer_role != NEW.reviewer_role
    ) INTO v_has_counterpart;

    IF v_has_counterpart THEN
        NEW.is_published := true;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reviews_bilateral_before ON public.reviews;
CREATE TRIGGER trg_reviews_bilateral_before
    BEFORE INSERT ON public.reviews
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_bilateral_review_publish();

CREATE OR REPLACE FUNCTION public.publish_counterpart_review()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NEW.is_published = true THEN
        UPDATE public.reviews
        SET is_published = true,
            updated_at = now()
        WHERE order_id = NEW.order_id
          AND id != NEW.id
          AND is_published = false;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reviews_bilateral_after ON public.reviews;
CREATE TRIGGER trg_reviews_bilateral_after
    AFTER INSERT ON public.reviews
    FOR EACH ROW
    EXECUTE FUNCTION public.publish_counterpart_review();

-- Actualizar cálculo de estadísticas para reputación bilateral (freelancer y cliente)
CREATE OR REPLACE FUNCTION public.update_review_stats()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_freelancer_id UUID;
    v_client_id UUID;
    v_service_id UUID;
    v_f_avg NUMERIC(3,2);
    v_f_count INTEGER;
    v_c_avg NUMERIC(3,2);
    v_c_count INTEGER;
    v_s_avg NUMERIC(3,2);
    v_s_count INTEGER;
BEGIN
    IF TG_OP = 'DELETE' THEN
        v_freelancer_id := OLD.freelancer_id;
        v_client_id := OLD.client_id;
        v_service_id := OLD.service_id;
    ELSE
        v_freelancer_id := NEW.freelancer_id;
        v_client_id := NEW.client_id;
        v_service_id := NEW.service_id;
    END IF;

    -- Reputación como freelancer (reseñas emitidas por clientes y ya visibles)
    IF v_freelancer_id IS NOT NULL THEN
        SELECT COALESCE(ROUND(AVG(rating)::numeric, 2), 0.00), COUNT(*)
        INTO v_f_avg, v_f_count
        FROM public.reviews
        WHERE freelancer_id = v_freelancer_id
          AND reviewer_role = 'client'
          AND (is_published = true OR publish_at <= now());

        UPDATE public.profiles
        SET rating_avg = v_f_avg,
            reviews_count = v_f_count
        WHERE id = v_freelancer_id;
    END IF;

    -- Reputación como cliente (reseñas emitidas por freelancers y ya visibles)
    IF v_client_id IS NOT NULL THEN
        SELECT COALESCE(ROUND(AVG(rating)::numeric, 2), 0.00), COUNT(*)
        INTO v_c_avg, v_c_count
        FROM public.reviews
        WHERE client_id = v_client_id
          AND reviewer_role = 'freelancer'
          AND (is_published = true OR publish_at <= now());

        UPDATE public.profiles
        SET client_rating_avg = v_c_avg,
            client_reviews_count = v_c_count
        WHERE id = v_client_id;
    END IF;

    -- Reputación del servicio
    IF v_service_id IS NOT NULL THEN
        SELECT COALESCE(ROUND(AVG(rating)::numeric, 2), 0.00), COUNT(*)
        INTO v_s_avg, v_s_count
        FROM public.reviews
        WHERE service_id = v_service_id
          AND reviewer_role = 'client'
          AND (is_published = true OR publish_at <= now());

        UPDATE public.services
        SET rating = CASE WHEN v_s_count = 0 THEN 5.00 ELSE v_s_avg END,
            reviews_count = v_s_count
        WHERE id = v_service_id;
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$$;

-- RLS bilateral en reviews
DROP POLICY IF EXISTS "reviews_select_all" ON public.reviews;
DROP POLICY IF EXISTS "reviews_select_visible" ON public.reviews;
CREATE POLICY "reviews_select_visible"
    ON public.reviews FOR SELECT
    USING (
        is_published = true
        OR publish_at <= now()
        OR auth.uid() = reviewer_id
        OR auth.uid() = client_id AND reviewer_role = 'client'
        OR auth.uid() = freelancer_id AND reviewer_role = 'freelancer'
        OR public.is_support_or_admin(auth.uid())
    );

DROP POLICY IF EXISTS "reviews_insert_client" ON public.reviews;
DROP POLICY IF EXISTS "reviews_insert_bilateral" ON public.reviews;
CREATE POLICY "reviews_insert_bilateral"
    ON public.reviews FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.orders o
            WHERE o.id = order_id
              AND o.status IN ('aprobado', 'cerrado')
              AND (
                  (reviewer_role = 'client' AND o.client_id = auth.uid() AND client_id = auth.uid() AND freelancer_id = o.freelancer_id)
                  OR
                  (reviewer_role = 'freelancer' AND o.freelancer_id = auth.uid() AND freelancer_id = auth.uid() AND client_id = o.client_id)
              )
        )
    );
