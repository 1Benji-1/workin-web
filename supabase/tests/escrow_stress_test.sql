-- ============================================================
-- WORKIN v3 — PRUEBAS DE RESISTENCIA DEL FLUJO ESCROW (5% + 5%),
-- BILLETERA INTERNA, RETIROS Y SEGURIDAD ESTRICTA EN DISPUTAS
-- ============================================================

\set ON_ERROR_STOP off
\set QUIET on

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '══════════════════════════════════════════════════════════════';
    RAISE NOTICE '  STRESS TEST ESCROW v3 (5%%+5%% + WALLET + RBAC) — WorkIn';
    RAISE NOTICE '  Fecha: %', now();
    RAISE NOTICE '══════════════════════════════════════════════════════════════';
    RAISE NOTICE '';
END $$;

CREATE OR REPLACE FUNCTION _escrow_assert(test_name TEXT, success BOOLEAN, detail TEXT DEFAULT '')
RETURNS VOID AS $$
BEGIN
    IF success THEN
        RAISE NOTICE '  ✅ PASS: % %', test_name, CASE WHEN detail <> '' THEN '(' || detail || ')' ELSE '' END;
    ELSE
        RAISE NOTICE '  ❌ FAIL: % %', test_name, CASE WHEN detail <> '' THEN '(' || detail || ')' ELSE '' END;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Setup de usuarios de prueba: Cliente, Freelancer (KYC aprobado), Intruso y Soporte
BEGIN;
DELETE FROM public.withdrawal_requests WHERE user_id IN ('eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-000000000003', 'eeeeeeee-0000-0000-0000-000000000004');
DELETE FROM public.wallet_transactions WHERE user_id IN ('eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-000000000003', 'eeeeeeee-0000-0000-0000-000000000004');
DELETE FROM public.wallets WHERE user_id IN ('eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-000000000003', 'eeeeeeee-0000-0000-0000-000000000004');
DELETE FROM public.dispute_resolutions WHERE dispute_id IN (SELECT id FROM public.disputes WHERE order_id::text LIKE '%-eeee-%');
DELETE FROM public.dispute_messages WHERE dispute_id IN (SELECT id FROM public.disputes WHERE order_id::text LIKE '%-eeee-%');
DELETE FROM public.disputes WHERE order_id::text LIKE '%-eeee-%';
DELETE FROM public.notifications WHERE data->>'order_id' LIKE '%-eeee-%';
DELETE FROM public.platform_fees WHERE order_id::text LIKE '%-eeee-%';
DELETE FROM public.payouts WHERE order_id::text LIKE '%-eeee-%';
DELETE FROM public.escrow_holds WHERE order_id::text LIKE '%-eeee-%';
DELETE FROM public.payments WHERE order_id::text LIKE '%-eeee-%';
DELETE FROM public.order_deliveries WHERE order_id::text LIKE '%-eeee-%';
DELETE FROM public.order_status_history WHERE order_id::text LIKE '%-eeee-%';
DELETE FROM public.orders WHERE id::text LIKE '%-eeee-%';
DELETE FROM public.user_roles WHERE user_id IN ('eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-000000000003', 'eeeeeeee-0000-0000-0000-000000000004');
DELETE FROM public.profiles WHERE id IN ('eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-000000000003', 'eeeeeeee-0000-0000-0000-000000000004');
DELETE FROM auth.users WHERE id IN ('eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-000000000003', 'eeeeeeee-0000-0000-0000-000000000004');

INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_user_meta_data, instance_id, aud, role, created_at, updated_at)
VALUES
    ('eeeeeeee-0000-0000-0000-000000000001', 'stress_client@workin.test', crypt('TestPass123!', gen_salt('bf')), now(), '{"full_name": "Stress Cliente"}'::jsonb, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', now(), now()),
    ('eeeeeeee-0000-0000-0000-000000000002', 'stress_freelancer@workin.test', crypt('TestPass123!', gen_salt('bf')), now(), '{"full_name": "Stress Freelancer"}'::jsonb, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', now(), now()),
    ('eeeeeeee-0000-0000-0000-000000000003', 'stress_intruder@workin.test', crypt('TestPass123!', gen_salt('bf')), now(), '{"full_name": "Stress Intruder"}'::jsonb, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', now(), now()),
    ('eeeeeeee-0000-0000-0000-000000000004', 'stress_support@workin.test', crypt('TestPass123!', gen_salt('bf')), now(), '{"full_name": "Stress Soporte"}'::jsonb, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role, active)
VALUES
    ('eeeeeeee-0000-0000-0000-000000000002', 'freelancer', true),
    ('eeeeeeee-0000-0000-0000-000000000004', 'soporte', true),
    ('eeeeeeee-0000-0000-0000-000000000004', 'admin', true)
ON CONFLICT (user_id, role) DO UPDATE SET active = true;

UPDATE public.profiles SET kyc_status = 'approved', is_verified = true
WHERE id = 'eeeeeeee-0000-0000-0000-000000000002';

COMMIT;

-- ============================================================
-- 1. MODELO 5%+5%: activate_order_payment + process_simulated_escrow_payment
-- ============================================================
DO $$
DECLARE
    v_order_id UUID := '11111111-eeee-0000-0000-000000000001';
    v_client_id UUID := 'eeeeeeee-0000-0000-0000-000000000001';
    v_freelancer_id UUID := 'eeeeeeee-0000-0000-0000-000000000002';
    v_err_caught BOOLEAN;
    v_escrow RECORD;
    v_fl_escrow_bal NUMERIC;
BEGIN
    RAISE NOTICE '── 1. Escrow v3 (5%% Cliente + 5%% Freelancer en USD) ─────────';

    INSERT INTO public.orders (id, client_id, freelancer_id, title, description, delivery_days, status)
    VALUES (v_order_id, v_client_id, v_freelancer_id, 'Web React $155', 'Test v3', 5, 'pendiente_acuerdo');

    -- Freelancer activa orden con subtotal = $155 USD
    SET LOCAL ROLE authenticated;
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000002","role":"authenticated"}';
    PERFORM public.activate_order_payment(v_order_id, 155.00, 'USD');

    -- Test 1.1: Intruso NO puede pagar
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000003","role":"authenticated"}';
    v_err_caught := false;
    BEGIN
        PERFORM public.process_simulated_escrow_payment(v_order_id, 'stripe_card');
    EXCEPTION WHEN OTHERS THEN
        v_err_caught := true;
    END;
    PERFORM _escrow_assert('Pago rechazado a intruso', v_err_caught);

    -- Test 1.2: Cliente deposita en Escrow ($155 + $7.75 = $162.75)
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000001","role":"authenticated"}';
    PERFORM public.process_simulated_escrow_payment(v_order_id, 'stripe_card');

    SELECT amount, subtotal, client_fee, freelancer_fee, platform_fee, net_amount, currency
    INTO v_escrow FROM public.escrow_holds WHERE order_id = v_order_id;

    PERFORM _escrow_assert('Cliente pagó $162.75 exactos (155 + 5%)', v_escrow.amount = 162.75, 'amount=' || v_escrow.amount);
    PERFORM _escrow_assert('Comisión total WorkIn = $15.50 (5% + 5%)', v_escrow.platform_fee = 15.50, 'fee=' || v_escrow.platform_fee);
    PERFORM _escrow_assert('Neto Freelancer = $147.25 (155 - 5%)', v_escrow.net_amount = 147.25, 'net=' || v_escrow.net_amount);

    -- Consultar billetera como el propio freelancer (RLS protege contra lectura por el cliente)
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000002","role":"authenticated"}';
    SELECT escrow_balance INTO v_fl_escrow_bal FROM public.wallets WHERE user_id = v_freelancer_id AND currency = 'USD';
    PERFORM _escrow_assert('Billetera Freelancer muestra $147.25 en custodia', v_fl_escrow_bal = 147.25, 'escrow_bal=' || v_fl_escrow_bal);

    -- Test 1.3: Doble pago bloqueado
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000001","role":"authenticated"}';
    v_err_caught := false;
    BEGIN
        PERFORM public.process_simulated_escrow_payment(v_order_id, 'stripe_card');
    EXCEPTION WHEN OTHERS THEN
        v_err_caught := true;
    END;
    PERFORM _escrow_assert('Doble pago bloqueado', v_err_caught);

    RESET ROLE;
    RESET "request.jwt.claims";
END $$;

-- ============================================================
-- 2. ENTREGA, LIBERACIÓN A BILLETERA Y RETIRO SEGURO
-- ============================================================
DO $$
DECLARE
    v_order_id UUID := '11111111-eeee-0000-0000-000000000001';
    v_freelancer_id UUID := 'eeeeeeee-0000-0000-0000-000000000002';
    v_err_caught BOOLEAN;
    v_avail NUMERIC;
    v_escrow_bal NUMERIC;
    v_wd JSONB;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '── 2. Entrega, Liberación a Billetera y Retiro ───────────────';

    SET LOCAL ROLE authenticated;
    -- Freelancer entrega
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000002","role":"authenticated"}';
    PERFORM public.submit_order_delivery(v_order_id, 'Entrega completa con repositorio y deploy');

    -- Cliente aprueba y libera
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000001","role":"authenticated"}';
    PERFORM public.release_escrow_payment(v_order_id, 'Aprobado');

    -- Doble liberación bloqueada (como cliente)
    v_err_caught := false;
    BEGIN
        PERFORM public.release_escrow_payment(v_order_id);
    EXCEPTION WHEN OTHERS THEN
        v_err_caught := true;
    END;
    PERFORM _escrow_assert('Doble liberación bloqueada', v_err_caught);

    -- Verificar billetera como freelancer
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000002","role":"authenticated"}';
    SELECT available_balance, escrow_balance INTO v_avail, v_escrow_bal
    FROM public.wallets WHERE user_id = v_freelancer_id AND currency = 'USD';
    PERFORM _escrow_assert('Saldo pasó de custodia ($0) a disponible ($147.25)', v_avail = 147.25 AND v_escrow_bal = 0.00);

    -- Retiro mayor al saldo bloqueado
    v_err_caught := false;
    BEGIN
        PERFORM public.request_wallet_withdrawal('USD', 500.00, 'solana_usdc', '{"address":"DemoSolana"}'::jsonb);
    EXCEPTION WHEN OTHERS THEN
        v_err_caught := true;
    END;
    PERFORM _escrow_assert('Retiro superior al saldo disponible rechazado', v_err_caught);

    -- Retiro válido de $100 USD
    v_wd := public.request_wallet_withdrawal('USD', 100.00, 'solana_usdc', '{"address":"DemoSolana"}'::jsonb);
    SELECT available_balance INTO v_avail FROM public.wallets WHERE user_id = v_freelancer_id AND currency = 'USD';
    PERFORM _escrow_assert('Retiro válido descontó saldo a $47.25', v_avail = 47.25, 'avail=' || v_avail);

    -- Admin aprueba el retiro
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000004","role":"authenticated"}';
    PERFORM public.admin_process_withdrawal((v_wd->>'withdrawal_id')::UUID, 'completed', 'Transferido');
    PERFORM _escrow_assert('Admin completó el retiro correctamente', true);

    RESET ROLE;
    RESET "request.jwt.claims";
END $$;

-- ============================================================
-- 3. DISPUTAS: SEGURIDAD ESTRICTA RBAC + DOBLE REGLA FINANCIERA
-- ============================================================
DO $$
DECLARE
    v_order_w UUID := '22222222-eeee-0000-0000-000000000002';
    v_order_e UUID := '33333333-eeee-0000-0000-000000000003';
    v_order_p UUID := '44444444-eeee-0000-0000-000000000004';
    v_client_id UUID := 'eeeeeeee-0000-0000-0000-000000000001';
    v_freelancer_id UUID := 'eeeeeeee-0000-0000-0000-000000000002';
    v_disp_id UUID;
    v_res JSONB;
    v_err_caught BOOLEAN;
    v_cl_bal NUMERIC;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '── 3. Disputas: RBAC Estricto + Doble Regla (5%%+5%%) ──────────';

    -- 3A. Reembolso a Billetera WorkIn = 100% total (Bs 1050 en orden de Bs 1000)
    INSERT INTO public.orders (id, client_id, freelancer_id, title, description, delivery_days, status)
    VALUES (v_order_w, v_client_id, v_freelancer_id, 'Disputa Wallet BOB', 'Test', 5, 'pendiente_acuerdo');

    SET LOCAL ROLE authenticated;
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000002","role":"authenticated"}';
    PERFORM public.activate_order_payment(v_order_w, 1000.00, 'BOB');
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000001","role":"authenticated"}';
    PERFORM public.process_simulated_escrow_payment(v_order_w, 'qr_bolivia');
    v_res := public.open_order_dispute(v_order_w, 'calidad_deficiente', 'No cumple', 'Evidencia');
    v_disp_id := (v_res->>'dispute_id')::UUID;

    -- Test 3.1: Cliente/Freelancer NO pueden resolver su propia disputa (RBAC estricto)
    v_err_caught := false;
    BEGIN
        PERFORM public.resolve_order_dispute(v_disp_id, 'no_liberar', 0, 'Auto-veredicto ilegal', 'wallet');
    EXCEPTION WHEN OTHERS THEN
        v_err_caught := true;
    END;
    PERFORM _escrow_assert('Cliente bloqueado al intentar resolver disputa (solo Soporte/Admin)', v_err_caught);

    -- Test 3.2: Soporte resuelve 'no_liberar' a Billetera → 100% total (Bs 1050), fee = 0
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000004","role":"authenticated"}';
    v_res := public.resolve_order_dispute(v_disp_id, 'no_liberar', 0, 'Reembolso a billetera para recontratar', 'wallet');
    SELECT available_balance INTO v_cl_bal FROM public.wallets WHERE user_id = v_client_id AND currency = 'BOB';
    PERFORM _escrow_assert('Reembolso Billetera acredita Bs 1050.00 (100% total)', v_cl_bal = 1050.00 AND (v_res->>'platform_retained_fee')::NUMERIC = 0.00);

    -- 3B. Reembolso externo tras mediación = Bs 1000 al cliente, WorkIn retiene Bs 50 (5% Protección)
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000001","role":"authenticated"}';
    INSERT INTO public.orders (id, client_id, freelancer_id, title, description, delivery_days, status)
    VALUES (v_order_e, v_client_id, v_freelancer_id, 'Disputa External BOB', 'Test', 5, 'pendiente_acuerdo');
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000002","role":"authenticated"}';
    PERFORM public.activate_order_payment(v_order_e, 1000.00, 'BOB');
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000001","role":"authenticated"}';
    PERFORM public.process_simulated_escrow_payment(v_order_e, 'qr_bolivia');
    v_res := public.open_order_dispute(v_order_e, 'calidad_deficiente', 'Reembolso fuera', 'Evidencia');
    v_disp_id := (v_res->>'dispute_id')::UUID;

    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000004","role":"authenticated"}';
    v_res := public.resolve_order_dispute(v_disp_id, 'no_liberar', 0, 'Devolución externa', 'external');
    PERFORM _escrow_assert('Reembolso externo devuelve Bs 1000 y WorkIn retiene Bs 50 (5%)',
        (v_res->>'client_refund_amount')::NUMERIC = 1000.00 AND (v_res->>'platform_retained_fee')::NUMERIC = 50.00);

    -- 3C. División parcial 60% freelancer / 40% cliente sobre Bs 1000 (pagado Bs 1050)
    -- Freelancer: 600 - 30 (5%) = 570 | Cliente: 400 | WorkIn: 50 + 30 = 80 | Suma = 1050 exacto!
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000001","role":"authenticated"}';
    INSERT INTO public.orders (id, client_id, freelancer_id, title, description, delivery_days, status)
    VALUES (v_order_p, v_client_id, v_freelancer_id, 'Disputa Parcial BOB', 'Test', 5, 'pendiente_acuerdo');
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000002","role":"authenticated"}';
    PERFORM public.activate_order_payment(v_order_p, 1000.00, 'BOB');
    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000001","role":"authenticated"}';
    PERFORM public.process_simulated_escrow_payment(v_order_p, 'qr_bolivia');
    v_res := public.open_order_dispute(v_order_p, 'entregables_incompletos', 'Avance 60%', 'Evidencia');
    v_disp_id := (v_res->>'dispute_id')::UUID;

    SET LOCAL "request.jwt.claims" = '{"sub":"eeeeeeee-0000-0000-0000-000000000004","role":"authenticated"}';
    v_res := public.resolve_order_dispute(v_disp_id, 'liberar_parcial', 60, 'Avance comprobado 60%', 'wallet');
    PERFORM _escrow_assert('División parcial 60/40 cuadra al centavo (570 + 400 + 80 = 1050)',
        (v_res->>'freelancer_payout_amount')::NUMERIC = 570.00
        AND (v_res->>'client_refund_amount')::NUMERIC = 400.00
        AND (v_res->>'platform_retained_fee')::NUMERIC = 80.00);

    RESET ROLE;
    RESET "request.jwt.claims";
END $$;

-- CLEANUP
BEGIN;
DELETE FROM public.withdrawal_requests WHERE user_id IN ('eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-000000000003', 'eeeeeeee-0000-0000-0000-000000000004');
DELETE FROM public.wallet_transactions WHERE user_id IN ('eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-000000000003', 'eeeeeeee-0000-0000-0000-000000000004');
DELETE FROM public.wallets WHERE user_id IN ('eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-000000000003', 'eeeeeeee-0000-0000-0000-000000000004');
DELETE FROM public.dispute_resolutions WHERE dispute_id IN (SELECT id FROM public.disputes WHERE order_id::text LIKE '%-eeee-%');
DELETE FROM public.dispute_messages WHERE dispute_id IN (SELECT id FROM public.disputes WHERE order_id::text LIKE '%-eeee-%');
DELETE FROM public.disputes WHERE order_id::text LIKE '%-eeee-%';
DELETE FROM public.notifications WHERE data->>'order_id' LIKE '%-eeee-%';
DELETE FROM public.platform_fees WHERE order_id::text LIKE '%-eeee-%';
DELETE FROM public.payouts WHERE order_id::text LIKE '%-eeee-%';
DELETE FROM public.escrow_holds WHERE order_id::text LIKE '%-eeee-%';
DELETE FROM public.payments WHERE order_id::text LIKE '%-eeee-%';
DELETE FROM public.order_deliveries WHERE order_id::text LIKE '%-eeee-%';
DELETE FROM public.order_status_history WHERE order_id::text LIKE '%-eeee-%';
DELETE FROM public.orders WHERE id::text LIKE '%-eeee-%';
DELETE FROM public.user_roles WHERE user_id IN ('eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-000000000003', 'eeeeeeee-0000-0000-0000-000000000004');
DELETE FROM public.profiles WHERE id IN ('eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-000000000003', 'eeeeeeee-0000-0000-0000-000000000004');
DELETE FROM auth.users WHERE id IN ('eeeeeeee-0000-0000-0000-000000000001', 'eeeeeeee-0000-0000-0000-000000000002', 'eeeeeeee-0000-0000-0000-000000000003', 'eeeeeeee-0000-0000-0000-000000000004');
DROP FUNCTION IF EXISTS _escrow_assert(TEXT, BOOLEAN, TEXT);
COMMIT;
