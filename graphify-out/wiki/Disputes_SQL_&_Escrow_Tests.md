# Disputes SQL & Escrow Tests

> 20 nodes · cohesion 0.18

## Key Concepts

- **_escrow_assert()** (22 connections) — `supabase/tests/escrow_stress_test.sql`
- **public.disputes** (19 connections) — `supabase/migrations/20260917210000_disputes_tables.sql`
- **20260917210000_disputes_tables.sql** (13 connections) — `supabase/migrations/20260917210000_disputes_tables.sql`
- **public.dispute_messages** (11 connections) — `supabase/migrations/20260917210000_disputes_tables.sql`
- **public.open_order_dispute()** (9 connections) — `supabase/migrations/20260917210000_disputes_tables.sql`
- **public.dispute_resolutions** (8 connections) — `supabase/migrations/20260917210000_disputes_tables.sql`
- **public.open_order_dispute()** (8 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **idx_dispute_messages_created_at** (2 connections) — `supabase/migrations/20260917210000_disputes_tables.sql`
- **idx_dispute_messages_dispute_id** (2 connections) — `supabase/migrations/20260917210000_disputes_tables.sql`
- **idx_dispute_resolutions_dispute_id** (2 connections) — `supabase/migrations/20260917210000_disputes_tables.sql`
- **idx_disputes_initiator_id** (2 connections) — `supabase/migrations/20260917210000_disputes_tables.sql`
- **idx_disputes_order_id** (2 connections) — `supabase/migrations/20260917210000_disputes_tables.sql`
- **idx_disputes_respondent_id** (2 connections) — `supabase/migrations/20260917210000_disputes_tables.sql`
- **idx_disputes_status** (2 connections) — `supabase/migrations/20260917210000_disputes_tables.sql`
- **v_dispute_id** (2 connections)
- **trigger_update_disputes_timestamp** (2 connections) — `supabase/migrations/20260917210000_disputes_tables.sql`
- **escrow_stress_test.sql** (1 connections) — `supabase/tests/escrow_stress_test.sql`
- **v_avail** (1 connections)
- **v_cl_bal** (1 connections)
- **v_fl_escrow_bal** (1 connections)

## Relationships

- [Orders & Escrow SQL Schema](Orders_&_Escrow_SQL_Schema.md) (23 shared connections)
- [Initial Schema & Services SQL](Initial_Schema_&_Services_SQL.md) (9 shared connections)
- [V3 Wallet & Escrow SQL](V3_Wallet_&_Escrow_SQL.md) (4 shared connections)
- [Admin Metrics SQL Functions](Admin_Metrics_SQL_Functions.md) (2 shared connections)
- [Notifications SQL & Triggers](Notifications_SQL_&_Triggers.md) (2 shared connections)
- [V3 KYC & Marketplace SQL](V3_KYC_&_Marketplace_SQL.md) (2 shared connections)

## Source Files

- `supabase/migrations/20260917210000_disputes_tables.sql`
- `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- `supabase/tests/escrow_stress_test.sql`

## Audit Trail

- EXTRACTED: 77 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*