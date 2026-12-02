# Notifications SQL & Triggers

> 17 nodes · cohesion 0.18

## Key Concepts

- **public.notifications** (15 connections) — `supabase/migrations/20260917240000_notifications_tables.sql`
- **20260917240000_notifications_tables.sql** (9 connections) — `supabase/migrations/20260917240000_notifications_tables.sql`
- **public.trigger_notify_dispute_event()** (7 connections) — `supabase/migrations/20260917240000_notifications_tables.sql`
- **public.trigger_notify_order_status_change()** (7 connections) — `supabase/migrations/20260917240000_notifications_tables.sql`
- **public.trigger_notify_dispute_event()** (7 connections) — `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`
- **public.trigger_notify_new_message()** (6 connections) — `supabase/migrations/20260917240000_notifications_tables.sql`
- **trg_notify_dispute_event** (3 connections) — `supabase/migrations/20260917240000_notifications_tables.sql`
- **conv** (2 connections)
- **idx_notifications_user_created** (2 connections) — `supabase/migrations/20260917240000_notifications_tables.sql`
- **idx_notifications_user_unread** (2 connections) — `supabase/migrations/20260917240000_notifications_tables.sql`
- **initiator_name** (2 connections)
- **ord** (2 connections)
- **trg_notify_order_status_change** (2 connections) — `supabase/migrations/20260917240000_notifications_tables.sql`
- **client_name** (1 connections)
- **freelancer_name** (1 connections)
- **pg_publication_tables** (1 connections)
- **sender_name** (1 connections)

## Relationships

- [Initial Schema & Services SQL](Initial_Schema_&_Services_SQL.md) (6 shared connections)
- [Orders & Escrow SQL Schema](Orders_&_Escrow_SQL_Schema.md) (5 shared connections)
- [Messaging SQL Schema](Messaging_SQL_Schema.md) (3 shared connections)
- [V3 KYC & Marketplace SQL](V3_KYC_&_Marketplace_SQL.md) (2 shared connections)
- [V3 Wallet & Escrow SQL](V3_Wallet_&_Escrow_SQL.md) (2 shared connections)
- [Disputes SQL & Escrow Tests](Disputes_SQL_&_Escrow_Tests.md) (2 shared connections)

## Source Files

- `supabase/migrations/20260917240000_notifications_tables.sql`
- `supabase/migrations/20261122000200_v3_escrow_wallet_disputes_rls.sql`

## Audit Trail

- EXTRACTED: 45 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*