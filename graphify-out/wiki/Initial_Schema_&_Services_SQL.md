# Initial Schema & Services SQL

> 26 nodes · cohesion 0.14

## Key Concepts

- **public.profiles** (39 connections) — `supabase/migrations/20260917150249_initial_schema.sql`
- **_rls_test_count()** (26 connections) — `supabase/tests/rls_audit_test.sql`
- **public.user_roles** (12 connections) — `supabase/migrations/20260917150249_initial_schema.sql`
- **public.services** (10 connections) — `supabase/migrations/20260917180000_services_tables.sql`
- **20260917150249_initial_schema.sql** (6 connections) — `supabase/migrations/20260917150249_initial_schema.sql`
- **public.handle_new_user()** (4 connections) — `supabase/migrations/20260917150249_initial_schema.sql`
- **auth.users** (4 connections)
- **20260917180000_services_tables.sql** (4 connections) — `supabase/migrations/20260917180000_services_tables.sql`
- **public.service_packages** (4 connections) — `supabase/migrations/20260917180000_services_tables.sql`
- **public.admin_update_user_role()** (4 connections) — `supabase/migrations/20260917250000_admin_support_backoffice.sql`
- **on_auth_user_created** (3 connections) — `supabase/migrations/20260917150249_initial_schema.sql`
- **profiles_set_updated_at** (3 connections) — `supabase/migrations/20260917150249_initial_schema.sql`
- **public.categories** (3 connections) — `supabase/migrations/20260917180000_services_tables.sql`
- **public.public_profiles** (3 connections) — `supabase/migrations/20261122000100_v3_core_schema_kyc_marketplace.sql`
- **_rls_test_assert()** (3 connections) — `supabase/tests/rls_audit_test.sql`
- **public.set_updated_at()** (2 connections) — `supabase/migrations/20260917150249_initial_schema.sql`
- **services_set_updated_at** (2 connections) — `supabase/migrations/20260917180000_services_tables.sql`
- **20260917250000_admin_support_backoffice.sql** (2 connections) — `supabase/migrations/20260917250000_admin_support_backoffice.sql`
- **20260917260000_fix_rls_recursion.sql** (2 connections) — `supabase/migrations/20260917260000_fix_rls_recursion.sql`
- **public.has_role()** (2 connections) — `supabase/migrations/20260917260000_fix_rls_recursion.sql`
- **public.is_support_or_admin()** (2 connections) — `supabase/migrations/20260917260000_fix_rls_recursion.sql`
- **public.is_kyc_approved()** (2 connections) — `supabase/migrations/20261122000100_v3_core_schema_kyc_marketplace.sql`
- **rls_audit_test.sql** (2 connections) — `supabase/tests/rls_audit_test.sql`
- **v_count** (2 connections)
- **v_cat_id** (1 connections)
- *... and 1 more nodes in this community*

## Relationships

- [Orders & Escrow SQL Schema](Orders_&_Escrow_SQL_Schema.md) (13 shared connections)
- [V3 KYC & Marketplace SQL](V3_KYC_&_Marketplace_SQL.md) (10 shared connections)
- [Disputes SQL & Escrow Tests](Disputes_SQL_&_Escrow_Tests.md) (9 shared connections)
- [Bilateral Reviews SQL Schema](Bilateral_Reviews_SQL_Schema.md) (7 shared connections)
- [Notifications SQL & Triggers](Notifications_SQL_&_Triggers.md) (6 shared connections)
- [Admin Metrics SQL Functions](Admin_Metrics_SQL_Functions.md) (5 shared connections)
- [Messaging SQL Schema](Messaging_SQL_Schema.md) (4 shared connections)
- [V3 Wallet & Escrow SQL](V3_Wallet_&_Escrow_SQL.md) (4 shared connections)

## Source Files

- `supabase/migrations/20260917150249_initial_schema.sql`
- `supabase/migrations/20260917180000_services_tables.sql`
- `supabase/migrations/20260917250000_admin_support_backoffice.sql`
- `supabase/migrations/20260917260000_fix_rls_recursion.sql`
- `supabase/migrations/20261122000100_v3_core_schema_kyc_marketplace.sql`
- `supabase/tests/rls_audit_test.sql`

## Audit Trail

- EXTRACTED: 103 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*