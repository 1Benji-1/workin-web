# Bilateral Reviews SQL Schema

> 21 nodes · cohesion 0.15

## Key Concepts

- **public.reviews** (19 connections) — `supabase/migrations/20260917220000_reviews_tables.sql`
- **20260917220000_reviews_tables.sql** (10 connections) — `supabase/migrations/20260917220000_reviews_tables.sql`
- **public.update_review_stats()** (9 connections) — `supabase/migrations/20260917220000_reviews_tables.sql`
- **public.update_review_stats()** (7 connections) — `supabase/migrations/20261122000100_v3_core_schema_kyc_marketplace.sql`
- **public.handle_bilateral_review_publish()** (5 connections) — `supabase/migrations/20261122000100_v3_core_schema_kyc_marketplace.sql`
- **trg_reviews_update_stats** (3 connections) — `supabase/migrations/20260917220000_reviews_tables.sql`
- **idx_reviews_client_id** (2 connections) — `supabase/migrations/20260917220000_reviews_tables.sql`
- **idx_reviews_created_at** (2 connections) — `supabase/migrations/20260917220000_reviews_tables.sql`
- **idx_reviews_freelancer_id** (2 connections) — `supabase/migrations/20260917220000_reviews_tables.sql`
- **idx_reviews_order_id** (2 connections) — `supabase/migrations/20260917220000_reviews_tables.sql`
- **idx_reviews_rating** (2 connections) — `supabase/migrations/20260917220000_reviews_tables.sql`
- **idx_reviews_service_id** (2 connections) — `supabase/migrations/20260917220000_reviews_tables.sql`
- **reviews_set_updated_at** (2 connections) — `supabase/migrations/20260917220000_reviews_tables.sql`
- **v_f_avg** (2 connections)
- **v_s_avg** (2 connections)
- **trg_reviews_bilateral_after** (2 connections) — `supabase/migrations/20261122000100_v3_core_schema_kyc_marketplace.sql`
- **v_c_avg** (1 connections)
- **v_f_avg, v_f_count** (1 connections)
- **v_has_counterpart** (1 connections)
- **v_reveal_days** (1 connections)
- **v_s_avg, v_s_count** (1 connections)

## Relationships

- [Initial Schema & Services SQL](Initial_Schema_&_Services_SQL.md) (7 shared connections)
- [V3 KYC & Marketplace SQL](V3_KYC_&_Marketplace_SQL.md) (6 shared connections)
- [Orders & Escrow SQL Schema](Orders_&_Escrow_SQL_Schema.md) (1 shared connections)

## Source Files

- `supabase/migrations/20260917220000_reviews_tables.sql`
- `supabase/migrations/20261122000100_v3_core_schema_kyc_marketplace.sql`

## Audit Trail

- EXTRACTED: 46 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*