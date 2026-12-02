# Orders & Payments API Hooks

> 40 nodes · cohesion 0.08

## Key Concepts

- **useOrderDetail.ts** (28 connections) — `apps/web/src/hooks/useOrderDetail.ts`
- **orders.api.ts** (19 connections) — `packages/api/src/orders.api.ts`
- **useOrderDetail()** (15 connections) — `apps/web/src/hooks/useOrderDetail.ts`
- **payments.api.ts** (14 connections) — `packages/api/src/payments.api.ts`
- **OrderStatusTimeline.tsx** (11 connections) — `apps/web/src/features/orders/OrderStatusTimeline.tsx`
- **OrderStatus** (6 connections) — `packages/types/src/index.ts`
- **EscrowStatusBadgeProps** (4 connections) — `apps/web/src/features/payments/EscrowStatusBadge.tsx`
- **EscrowHold** (4 connections) — `packages/types/src/index.ts`
- **activateOrderPayment()** (3 connections) — `packages/api/src/orders.api.ts`
- **addOrderRequirement()** (3 connections) — `packages/api/src/orders.api.ts`
- **createOrder()** (3 connections) — `packages/api/src/orders.api.ts`
- **getOrderById()** (3 connections) — `packages/api/src/orders.api.ts`
- **getOrdersByUser()** (3 connections) — `packages/api/src/orders.api.ts`
- **requestOrConfirmMutualCancel()** (3 connections) — `packages/api/src/orders.api.ts`
- **requestOrderRevision()** (3 connections) — `packages/api/src/orders.api.ts`
- **submitOrderDelivery()** (3 connections) — `packages/api/src/orders.api.ts`
- **toggleRequirementCompleted()** (3 connections) — `packages/api/src/orders.api.ts`
- **getEscrowByOrderId()** (3 connections) — `packages/api/src/payments.api.ts`
- **processSimulatedEscrowPayment()** (3 connections) — `packages/api/src/payments.api.ts`
- **releaseEscrowPayment()** (3 connections) — `packages/api/src/payments.api.ts`
- **Payout** (3 connections) — `packages/types/src/index.ts`
- **handleSubmit()** (2 connections) — `apps/web/src/features/orders/OrderRequestPage.tsx`
- **OrderStatusTimelineProps** (2 connections) — `apps/web/src/features/orders/OrderStatusTimeline.tsx`
- **mapOrderDetail()** (2 connections) — `apps/web/src/hooks/useOrderDetail.ts`
- **activatePayment()** (2 connections) — `apps/web/src/hooks/useOrderDetail.ts`
- *... and 15 more nodes in this community*

## Relationships

- [Shared Domain TypeScript Types](Shared_Domain_TypeScript_Types.md) (10 shared connections)
- [Client & Admin Dashboards](Client_&_Admin_Dashboards.md) (6 shared connections)
- [Order Request & Checkout Flow](Order_Request_&_Checkout_Flow.md) (5 shared connections)
- [Chat & Messaging System](Chat_&_Messaging_System.md) (5 shared connections)
- [Supabase Client & Data Hooks](Supabase_Client_&_Data_Hooks.md) (5 shared connections)
- [Order Detail & Requirements UI](Order_Detail_&_Requirements_UI.md) (4 shared connections)
- [Services & Categories API Layer](Services_&_Categories_API_Layer.md) (4 shared connections)
- [Admin Users & Content Moderation](Admin_Users_&_Content_Moderation.md) (3 shared connections)
- [Freelancer Panel & Payouts UI](Freelancer_Panel_&_Payouts_UI.md) (3 shared connections)
- [App Routing & Auth Pages](App_Routing_&_Auth_Pages.md) (2 shared connections)
- [Marketplace Browse & Favorites](Marketplace_Browse_&_Favorites.md) (1 shared connections)
- [Core Business & Fee Rules](Core_Business_&_Fee_Rules.md) (1 shared connections)

## Source Files

- `apps/web/src/features/orders/OrderRequestPage.tsx`
- `apps/web/src/features/orders/OrderStatusTimeline.tsx`
- `apps/web/src/features/payments/EscrowStatusBadge.tsx`
- `apps/web/src/hooks/useOrderDetail.ts`
- `packages/api/src/orders.api.ts`
- `packages/api/src/payments.api.ts`
- `packages/types/src/index.ts`

## Audit Trail

- EXTRACTED: 112 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*