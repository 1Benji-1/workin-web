# Auth Context & User Profiles

> 38 nodes · cohesion 0.09

## Key Concepts

- **AuthContext.tsx** (71 connections) — `apps/web/src/shared/context/AuthContext.tsx`
- **AuthProvider()** (16 connections) — `apps/web/src/shared/context/AuthContext.tsx`
- **auth.api.ts** (13 connections) — `packages/api/src/auth.api.ts`
- **profile.api.ts** (13 connections) — `packages/api/src/profile.api.ts`
- **Role** (8 connections) — `packages/types/src/index.ts`
- **ensureRoleActive()** (7 connections) — `apps/web/src/shared/context/AuthContext.tsx`
- **getUserRoles()** (5 connections) — `packages/api/src/profile.api.ts`
- **setUserRoleActive()** (4 connections) — `packages/api/src/profile.api.ts`
- **TablesUpdate** (4 connections) — `packages/types/src/database.types.ts`
- **AuthContextType** (3 connections) — `apps/web/src/shared/context/AuthContext.tsx`
- **login()** (3 connections) — `apps/web/src/shared/context/AuthContext.tsx`
- **register()** (3 connections) — `apps/web/src/shared/context/AuthContext.tsx`
- **toggleRole()** (3 connections) — `apps/web/src/shared/context/AuthContext.tsx`
- **resetPasswordForEmail()** (3 connections) — `packages/api/src/auth.api.ts`
- **signInWithGoogle()** (3 connections) — `packages/api/src/auth.api.ts`
- **signInWithPassword()** (3 connections) — `packages/api/src/auth.api.ts`
- **signOutUser()** (3 connections) — `packages/api/src/auth.api.ts`
- **signUpWithPassword()** (3 connections) — `packages/api/src/auth.api.ts`
- **addUserRole()** (3 connections) — `packages/api/src/profile.api.ts`
- **getProfileById()** (3 connections) — `packages/api/src/profile.api.ts`
- **updateProfile()** (3 connections) — `packages/api/src/profile.api.ts`
- **UserProfile** (3 connections) — `packages/types/src/index.ts`
- **loginWithGoogle()** (2 connections) — `apps/web/src/shared/context/AuthContext.tsx`
- **logout()** (2 connections) — `apps/web/src/shared/context/AuthContext.tsx`
- **resetPassword()** (2 connections) — `apps/web/src/shared/context/AuthContext.tsx`
- *... and 13 more nodes in this community*

## Relationships

- [App Routing & Auth Pages](App_Routing_&_Auth_Pages.md) (11 shared connections)
- [Supabase Client & Data Hooks](Supabase_Client_&_Data_Hooks.md) (7 shared connections)
- [Client & Admin Dashboards](Client_&_Admin_Dashboards.md) (7 shared connections)
- [Services & Categories API Layer](Services_&_Categories_API_Layer.md) (7 shared connections)
- [Shared Domain TypeScript Types](Shared_Domain_TypeScript_Types.md) (6 shared connections)
- [Admin Users & Content Moderation](Admin_Users_&_Content_Moderation.md) (5 shared connections)
- [Layout, Locale & Notifications UI](Layout,_Locale_&_Notifications_UI.md) (4 shared connections)
- [Chat & Messaging System](Chat_&_Messaging_System.md) (4 shared connections)
- [Marketplace Browse & Favorites](Marketplace_Browse_&_Favorites.md) (4 shared connections)
- [Order Request & Checkout Flow](Order_Request_&_Checkout_Flow.md) (4 shared connections)
- [KYC Verification Queue & API](KYC_Verification_Queue_&_API.md) (3 shared connections)
- [Profile, Skills & Media Upload](Profile,_Skills_&_Media_Upload.md) (3 shared connections)

## Source Files

- `apps/web/src/shared/context/AuthContext.tsx`
- `apps/web/src/shared/guards/RoleGuard.tsx`
- `packages/api/src/auth.api.ts`
- `packages/api/src/profile.api.ts`
- `packages/types/src/database.types.ts`
- `packages/types/src/index.ts`

## Audit Trail

- EXTRACTED: 138 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*