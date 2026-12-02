# Messaging SQL Schema

> 16 nodes · cohesion 0.24

## Key Concepts

- **public.conversations** (16 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **20260917230000_messaging_tables.sql** (14 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **public.messages** (9 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **public.update_conversation_last_message()** (3 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **trg_update_conversation_last_message** (3 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **conversations_set_updated_at** (2 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **idx_conversations_client_id** (2 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **idx_conversations_freelancer_id** (2 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **idx_conversations_last_message_at** (2 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **idx_conversations_order_id** (2 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **idx_conversations_unique_direct** (2 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **idx_conversations_unique_order** (2 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **idx_messages_conversation_id** (2 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **idx_messages_created_at** (2 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **idx_messages_sender_id** (2 connections) — `supabase/migrations/20260917230000_messaging_tables.sql`
- **trg_notify_new_message** (2 connections) — `supabase/migrations/20260917240000_notifications_tables.sql`

## Relationships

- [Initial Schema & Services SQL](Initial_Schema_&_Services_SQL.md) (4 shared connections)
- [Notifications SQL & Triggers](Notifications_SQL_&_Triggers.md) (3 shared connections)
- [Orders & Escrow SQL Schema](Orders_&_Escrow_SQL_Schema.md) (1 shared connections)
- [V3 KYC & Marketplace SQL](V3_KYC_&_Marketplace_SQL.md) (1 shared connections)

## Source Files

- `supabase/migrations/20260917230000_messaging_tables.sql`
- `supabase/migrations/20260917240000_notifications_tables.sql`

## Audit Trail

- EXTRACTED: 38 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*