# Orders & Escrow SQL Schema

> 47 nodes · cohesion 0.14

## Key Concepts

- **public.orders** (43 connections) — `supabase/migrations/20260917190000_orders_tables.sql`
- **public.order_status_history** (25 connections) — `supabase/migrations/20260917190000_orders_tables.sql`
- **public.escrow_holds** (25 connections) — `supabase/migrations/20260917200000_payments_escrow.sql`
- **public.payments** (21 connections) — `supabase/migrations/20260917200000_payments_escrow.sql`
- **public.resolve_order_dispute()** (18 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **20260917200000_payments_escrow.sql** (17 connections) — `supabase/migrations/20260917200000_payments_escrow.sql`
- **public.payouts** (17 connections) — `supabase/migrations/20260917200000_payments_escrow.sql`
- **v_order** (17 connections)
- **public.process_simulated_escrow_payment()** (16 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **public.release_escrow_payment()** (15 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **public.platform_fees** (13 connections) — `supabase/migrations/20260917200000_payments_escrow.sql`
- **public.resolve_order_dispute()** (13 connections) — `supabase/migrations/20260917210000_disputes_tables.sql`
- **public.partial_release_escrow_payment()** (13 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **public.request_or_confirm_mutual_cancel()** (11 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **public.process_simulated_escrow_payment()** (10 connections) — `supabase/migrations/20260917200000_payments_escrow.sql`
- **public.process_simulated_escrow_payment()** (10 connections) — `supabase/migrations/20260918033000_pricing_model_v2.sql`
- **public.partial_release_escrow_payment()** (9 connections) — `supabase/migrations/20260917200000_payments_escrow.sql`
- **public.release_escrow_payment()** (9 connections) — `supabase/migrations/20260917200000_payments_escrow.sql`
- **v_escrow** (9 connections)
- **public.release_escrow_payment()** (9 connections) — `supabase/migrations/20260918033000_pricing_model_v2.sql`
- **20260917190000_orders_tables.sql** (8 connections) — `supabase/migrations/20260917190000_orders_tables.sql`
- **public.request_order_revision()** (7 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **v_payout_id** (6 connections)
- **public.order_requirements** (5 connections) — `supabase/migrations/20260917190000_orders_tables.sql`
- **public.activate_order_payment()** (4 connections) — `supabase/migrations/20260918033000_pricing_model_v2.sql`
- *... and 22 more nodes in this community*

## Relationships

- [V3 KYC & Marketplace SQL](V3_KYC_&_Marketplace_SQL.md) (25 shared connections)
- [Disputes SQL & Escrow Tests](Disputes_SQL_&_Escrow_Tests.md) (23 shared connections)
- [V3 Wallet & Escrow SQL](V3_Wallet_&_Escrow_SQL.md) (18 shared connections)
- [Initial Schema & Services SQL](Initial_Schema_&_Services_SQL.md) (13 shared connections)
- [Admin Metrics SQL Functions](Admin_Metrics_SQL_Functions.md) (6 shared connections)
- [Notifications SQL & Triggers](Notifications_SQL_&_Triggers.md) (5 shared connections)
- [Bilateral Reviews SQL Schema](Bilateral_Reviews_SQL_Schema.md) (1 shared connections)
- [Messaging SQL Schema](Messaging_SQL_Schema.md) (1 shared connections)

## Source Files

- `supabase/migrations/20260917190000_orders_tables.sql`
- `supabase/migrations/20260917200000_payments_escrow.sql`
- `supabase/migrations/20260917210000_disputes_tables.sql`
- `supabase/migrations/20260918033000_pricing_model_v2.sql`
- `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`

## Audit Trail

- EXTRACTED: 244 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*