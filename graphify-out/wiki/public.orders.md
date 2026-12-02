# public.orders

> God node · 43 connections · `supabase/migrations/20260917190000_orders_tables.sql`

**Community:** [Orders & Escrow SQL Schema](Orders_&_Escrow_SQL_Schema.md)

## Connections by Relation

### contains
- 20260917190000_orders_tables.sql `EXTRACTED`

### indexes
- idx_orders_client_id `EXTRACTED`
- idx_orders_freelancer_id `EXTRACTED`
- idx_orders_status `EXTRACTED`

### reads_from
- public.get_admin_dashboard_metrics() `EXTRACTED`
- public.get_admin_dashboard_metrics() `EXTRACTED`
- public.trigger_notify_dispute_event() `EXTRACTED`
- public.trigger_notify_dispute_event() `EXTRACTED`

### references
- public.profiles `EXTRACTED`
- public.order_status_history `EXTRACTED`
- public.escrow_holds `EXTRACTED`
- public.payments `EXTRACTED`
- public.disputes `EXTRACTED`
- public.reviews `EXTRACTED`
- public.payouts `EXTRACTED`
- public.conversations `EXTRACTED`
- public.wallet_transactions `EXTRACTED`
- public.platform_fees `EXTRACTED`
- public.services `EXTRACTED`
- public.order_requirements `EXTRACTED`
- public.service_packages `EXTRACTED`

### triggers
- trg_notify_order_status_change `EXTRACTED`

### writes_to
- _rls_test_count() `EXTRACTED`
- _escrow_assert() `EXTRACTED`
- public.resolve_order_dispute() `EXTRACTED`
- public.process_simulated_escrow_payment() `EXTRACTED`
- public.release_escrow_payment() `EXTRACTED`
- public.resolve_order_dispute() `EXTRACTED`
- public.partial_release_escrow_payment() `EXTRACTED`
- public.accept_project_proposal() `EXTRACTED`
- public.accept_chat_proposal() `EXTRACTED`
- public.request_or_confirm_mutual_cancel() `EXTRACTED`
- public.process_simulated_escrow_payment() `EXTRACTED`
- public.process_simulated_escrow_payment() `EXTRACTED`
- public.submit_order_delivery() `EXTRACTED`
- public.partial_release_escrow_payment() `EXTRACTED`
- public.release_escrow_payment() `EXTRACTED`
- public.open_order_dispute() `EXTRACTED`
- public.release_escrow_payment() `EXTRACTED`
- public.open_order_dispute() `EXTRACTED`
- public.request_order_revision() `EXTRACTED`
- public.activate_order_payment() `EXTRACTED`
- *…and 1 more `writes_to` connection(s) not listed (lowest-degree first to go)*

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*