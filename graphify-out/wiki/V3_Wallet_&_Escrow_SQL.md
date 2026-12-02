# V3 Wallet & Escrow SQL

> 20 nodes · cohesion 0.18

## Key Concepts

- **20261122000200_v3_escrow_wallet_disputes_rls.sql** (29 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **public.wallets** (16 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **public.wallet_transactions** (14 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **public.withdrawal_requests** (10 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **public.admin_process_withdrawal()** (6 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **public.request_wallet_withdrawal()** (6 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **public.ensure_user_wallet()** (3 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **idx_escrow_holds_unique_milestone** (2 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **idx_escrow_holds_unique_single_order** (2 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **idx_wallet_transactions_user** (2 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **idx_wallet_transactions_wallet** (2 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **idx_wallets_user** (2 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **idx_withdrawal_requests_status** (2 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **idx_withdrawal_requests_user** (2 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **trg_wallets_updated_at** (2 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **trg_withdrawal_requests_updated_at** (2 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **v_req** (1 connections)
- **v_wallet** (1 connections)
- **v_wallet_id** (1 connections)
- **v_withdrawal_id** (1 connections)

## Relationships

- [Orders & Escrow SQL Schema](Orders_&_Escrow_SQL_Schema.md) (18 shared connections)
- [V3 KYC & Marketplace SQL](V3_KYC_&_Marketplace_SQL.md) (6 shared connections)
- [Disputes SQL & Escrow Tests](Disputes_SQL_&_Escrow_Tests.md) (4 shared connections)
- [Initial Schema & Services SQL](Initial_Schema_&_Services_SQL.md) (4 shared connections)
- [Admin Metrics SQL Functions](Admin_Metrics_SQL_Functions.md) (2 shared connections)
- [Notifications SQL & Triggers](Notifications_SQL_&_Triggers.md) (2 shared connections)

## Source Files

- `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`

## Audit Trail

- EXTRACTED: 71 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*