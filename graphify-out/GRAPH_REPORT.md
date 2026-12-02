# Graph Report - workin-web  (2026-12-02)

## Corpus Check
- 179 files · ~145,158 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 20 file(s) not represented in the graph (top: (none) 17, .example 2, .toml 1)

## Summary
- 1437 nodes · 4187 edges · 80 communities (71 shown, 9 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 152 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6922347f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Chat & Messaging System
- Architecture & Business Docs
- Web App Package Config
- Orders & Escrow SQL Schema
- Button
- Layout, Locale & Notifications UI
- Core Business & Fee Rules
- App.tsx
- useOrderDetail.ts
- Marketplace Browse & Favorites
- Auth Context & User Profiles
- V3 KYC & Marketplace SQL
- formatCurrency
- Disputes API & Admin Mediation
- DisputeModal.tsx
- Order Detail & Requirements UI
- Shared Domain TypeScript Types
- Initial Schema & Services SQL
- Admin Metrics SQL Functions
- admin.api.ts
- database.types.ts
- Database
- TypeScript Workspace Configs
- Bilateral Reviews SQL Schema
- ServiceForm.tsx
- Disputes SQL & Escrow Tests
- V3 Wallet & Escrow SQL
- Search Bar & Shared UI Kit
- services.api.ts
- KycApprovalQueue
- Notifications SQL & Triggers
- Reviews API & Hook
- Internal Wallet & Withdrawals
- Veluno UI Reference Mockup
- Messaging SQL Schema
- FreelancerDashboard.tsx
- apps_web_node_modules_types_react_index_d
- Notifications API & Hook
- Root Monorepo Package Config
- React Error Boundary
- UI Package Manifest
- API Package Manifest
- Supabase Edge Functions
- Turborepo Pipeline Config
- Core Package Manifest
- Types Package Manifest
- Vercel Deployment Rewrites
- PNPM Workspace Config
- Plan 03 — Shell Global de Navegación, Sub-barra de Categorías, Footer y Barra Móvil
- DisputeThread.tsx
- Plan 05 — Detalle del Servicio con Paquetes Sticky, Galería, Publicación por Paquetes y Perfil Público
- AGENTS.md — Memoria Persistente y Guía de Ingeniería de WorkIn (`workin-web`)
- Plan 04 — Reestructuración de Home, Catálogo Marketplace, Filtros URL y Tarjetas
- 3. Análisis Estructural por Sección y Página
- Plan 06 — Flujo de Contratación, Pedidos, Pagos Seguros, Proyectos Abiertos y Mensajería
- useServices.ts
- IMPLEMENTATION_PLAN.md
- CurrencyCode
- NotificationItem.tsx
- Plan 01 — Sistema de Lenguaje Humano, Glosario y Terminología Base (`@freelance/core` + i18n)
- Arquitectura Objetivo del Marketplace — WorkIn
- projects.api.ts
- Auditoría Integral del Marketplace Actual — WorkIn (`workin-web`)
- Plan 02 — Capa API y Hooks para Paquetes de Servicios, Paginación y Profesionales Destacados
- Plan 07 — Paneles Privados, Billetera, Perfil, Autenticación, Disputas, Backoffice y QA Integral
- PaymentsOverview
- payments.api.ts
- 3. Diseño Detallado por Módulo del Marketplace
- 6. Instrucciones técnicas detalladas
- EscrowStatusBadge.tsx
- 6. Instrucciones técnicas detalladas
- useOrderDetail
- FreelancerHighlightCard.tsx
- FilterPanel.tsx

## God Nodes (most connected - your core abstractions)
1. `Button()` - 97 edges
2. `useAuth()` - 80 edges
3. `Badge()` - 74 edges
4. `CurrencyCode` - 52 edges
5. `formatCurrency()` - 50 edges
6. `App()` - 46 edges
7. `Card()` - 45 edges
8. `public.orders` - 43 edges
9. `OrderDetailPage()` - 42 edges
10. `react-router-dom` - 41 edges

## Surprising Connections (you probably didn't know these)
- `6.5 `apps/web/src/features/categories/CategoryPage.tsx` y `apps/web/src/features/search/FilterPanel.tsx`` --references--> `CategoryPage()`  [INFERRED]
  docs/plans/04-home-and-marketplace-catalog.md → apps/web/src/features/categories/CategoryPage.tsx
- `3. Estado actual` --references--> `HomePage()`  [INFERRED]
  docs/plans/04-home-and-marketplace-catalog.md → apps/web/src/features/home/HomePage.tsx
- `6.5 `apps/web/src/features/payments/EscrowStatusBadge.tsx`` --references--> `EscrowStatusBadge()`  [INFERRED]
  docs/plans/06-checkout-orders-projects-and-messaging-ux.md → apps/web/src/features/payments/EscrowStatusBadge.tsx
- `3.1 Home (`apps/web/src/features/home/HomePage.tsx`)` --references--> `useCategories()`  [INFERRED]
  docs/MARKETPLACE_ARCHITECTURE.md → apps/web/src/hooks/useCategories.ts
- `6.3 `apps/web/src/shared/components/CategorySubnav.tsx` (Nuevo)` --references--> `useCategories()`  [INFERRED]
  docs/plans/03-navigation-shell-footer-and-mobile-bar.md → apps/web/src/hooks/useCategories.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Escrow Financial Ledger & Settlement Flow** — docs_schema_erd_orders, docs_schema_erd_payments, docs_schema_erd_escrow_holds, docs_schema_erd_platform_fees, docs_schema_erd_payouts [EXTRACTED 1.00]
- **Pricing Model V2 Full-Stack Rollout (SQL to UI)** — plan_implementation_modelo_negocio_1_orders_schema_migration, plan_implementation_modelo_negocio_1_activate_order_payment_rpc, plan_implementation_modelo_negocio_1_escrow_payment_update, plan_implementation_modelo_negocio_1_core_pricing_helpers, plan_implementation_modelo_negocio_1_api_types_updates, plan_implementation_modelo_negocio_1_set_final_price_panel [EXTRACTED 1.00]
- **Dispute Mediation & Evidence Resolution Flow** — docs_schema_erd_disputes, docs_schema_erd_dispute_messages, docs_schema_erd_dispute_resolutions, fases_proyecto_freelance_web_dispute_mediation, fases_proyecto_freelance_web_support_backoffice [INFERRED 0.85]

## Communities (80 total, 9 thin omitted)

### Community 0 - "Chat & Messaging System"
Cohesion: 0.08
Nodes (36): ChatWindow(), handleKeyDown(), handleSend(), ConversationList(), ConversationListProps, MessagesPage(), handleOpenOrderChat(), handleContact() (+28 more)

### Community 1 - "Architecture & Business Docs"
Cohesion: 0.06
Nodes (51): WorkIn Web SPA Entry HTML, BOB Currency & SetFinalPricePanel Rollout, End-to-End V2 Pricing & Escrow Operational Flow, 20260918033000_pricing_model_v2.sql Execution, Pricing Model V2 Implementation Completion Report, auth.users Table, public.categories Table, public.conversations Table (+43 more)

### Community 2 - "Web App Package Config"
Cohesion: 0.05
Nodes (52): dependencies, @freelance/api@workspace:*, @freelance/core@workspace:*, @freelance/types@workspace:*, @freelance/ui@workspace:*, react@^18.3.1, react-dom@^18.3.1, react-router-dom@^6.26.1 (+44 more)

### Community 3 - "Orders & Escrow SQL Schema"
Cohesion: 0.14
Nodes (35): idx_order_requirements_order_id, idx_order_status_history_order_id, idx_orders_client_id, idx_orders_freelancer_id, idx_orders_status, public.order_requirements, public.order_status_history, public.orders (+27 more)

### Community 4 - "Button"
Cohesion: 0.09
Nodes (29): PlatformSettingsPage(), ClientRegisterForm(), ForgotPasswordPage(), FreelancerRegisterForm(), LoginPage(), OrderRequestPage(), KycVerificationCard(), PortfolioSection() (+21 more)

### Community 5 - "Layout, Locale & Notifications UI"
Cohesion: 0.13
Nodes (21): AdminLayout(), AdminLayoutProps, NotificationBell(), BrandLogo(), BrandLogoProps, DashboardLayout(), DashboardLayoutProps, Footer() (+13 more)

### Community 6 - "Core Business & Fee Rules"
Cohesion: 0.05
Nodes (50): CurrencyContext, CurrencyContextType, CurrencyProvider(), DEFAULT_SETTINGS, getInitialCurrency(), 8. Restricciones, 6.5 Backoffice (`apps/web/src/features/admin/*.tsx`), AutoApproveCountdown (+42 more)

### Community 7 - "App.tsx"
Cohesion: 0.11
Nodes (22): App(), AdminDashboard(), ContentModerationPage(), DisputesQueue(), UserManagement(), handleToggleRole(), handleToggleSuspend(), RoleSelectionPage() (+14 more)

### Community 8 - "useOrderDetail.ts"
Cohesion: 0.15
Nodes (14): mapOrderDetail(), activatePayment(), addRequirement(), mutualCancel(), toggleRequirement(), activateOrderPayment(), addOrderRequirement(), getOrderById() (+6 more)

### Community 9 - "Marketplace Browse & Favorites"
Cohesion: 0.08
Nodes (41): CategoryPage(), handleToggleFavorite(), VALID_SORTS, FavoritesPage(), handleRemoveFreelancer(), handleRemoveService(), FreelancerHighlightCard(), HomePage() (+33 more)

### Community 10 - "Auth Context & User Profiles"
Cohesion: 0.09
Nodes (25): AuthProvider(), ensureRoleActive(), login(), loginWithGoogle(), logout(), register(), resetPassword(), switchActiveMode() (+17 more)

### Community 11 - "V3 KYC & Marketplace SQL"
Cohesion: 0.09
Nodes (26): idx_freelancer_verifications_status, idx_freelancer_verifications_user_id, public.chat_proposals, public.favorites, public.freelancer_verifications, public.open_projects, public.order_deliveries, public.order_milestones (+18 more)

### Community 12 - "formatCurrency"
Cohesion: 0.23
Nodes (15): DisputeResolutionModal(), ChatProposalModal(), handleSubmit(), ChatProposalModalProps, SetFinalPricePanel(), handleSubmit(), EscrowStatusBadge(), PaymentModal() (+7 more)

### Community 13 - "Disputes API & Admin Mediation"
Cohesion: 0.13
Nodes (20): handleResolve(), DisputeMediationModalProps, useDispute(), createDispute(), postMessage(), resolve(), DisputeQueueItem, getDisputeByOrderId() (+12 more)

### Community 14 - "DisputeModal.tsx"
Cohesion: 0.16
Nodes (12): DISPUTE_REASONS, DisputeModal(), handleFileChange(), handleFileChange(), handleDeliveryFileUpload(), handleFileUpload(), handleFileChange(), fileToDataUrl() (+4 more)

### Community 15 - "Order Detail & Requirements UI"
Cohesion: 0.12
Nodes (26): MILESTONE_STATUS_LABELS, OrderDetailPage(), handleActivatePayment(), handleApprove(), handleCancelSubmit(), handleConfirmPayment(), handleCreateDispute(), handleDeliverSubmit() (+18 more)

### Community 16 - "Shared Domain TypeScript Types"
Cohesion: 0.07
Nodes (32): RequirementsChecklistProps, PaymentModalProps, handleSubmit(), RawOrderItem, 3. Estado actual, submitFreelancerKyc(), CreateConversationPayload, DisputeReason (+24 more)

### Community 17 - "Initial Schema & Services SQL"
Cohesion: 0.14
Nodes (17): on_auth_user_created, profiles_set_updated_at, public.handle_new_user(), public.profiles, public.set_updated_at(), public.user_roles, public.categories, public.service_packages (+9 more)

### Community 19 - "admin.api.ts"
Cohesion: 0.12
Nodes (16): fetchMetrics(), handleToggleProject(), handleToggleService(), AuthContextType, RoleGuardProps, getAdminDashboardMetrics(), getAdminPaymentsList(), getAdminUsersList() (+8 more)

### Community 20 - "database.types.ts"
Cohesion: 0.22
Nodes (8): CompositeTypes, Constants, DatabaseWithoutInternals, DefaultSchema, Enums, Json, Tables, TablesInsert

### Community 21 - "Database"
Cohesion: 0.24
Nodes (5): handleSubmit(), getPlatformSettings(), updatePlatformSettings(), Database, FavoriteItem

### Community 22 - "TypeScript Workspace Configs"
Cohesion: 0.10
Nodes (19): compilerOptions, jsx, noEmit, paths, extends, include, react, react-dom (+11 more)

### Community 23 - "Bilateral Reviews SQL Schema"
Cohesion: 0.15
Nodes (13): idx_reviews_client_id, idx_reviews_created_at, idx_reviews_freelancer_id, idx_reviews_order_id, idx_reviews_rating, idx_reviews_service_id, public.reviews, public.update_review_stats() (+5 more)

### Community 24 - "ServiceForm.tsx"
Cohesion: 0.14
Nodes (12): DEFAULT_PACKAGES, PackageDraft, ServiceForm(), TierKey, TIERS, useCategories(), ImageUpload(), handleDrop() (+4 more)

### Community 25 - "Disputes SQL & Escrow Tests"
Cohesion: 0.18
Nodes (14): idx_dispute_messages_created_at, idx_dispute_messages_dispute_id, idx_dispute_resolutions_dispute_id, idx_disputes_initiator_id, idx_disputes_order_id, idx_disputes_respondent_id, idx_disputes_status, public.dispute_messages (+6 more)

### Community 26 - "V3 Wallet & Escrow SQL"
Cohesion: 0.18
Nodes (15): idx_escrow_holds_unique_milestone, idx_escrow_holds_unique_single_order, idx_wallet_transactions_user, idx_wallet_transactions_wallet, idx_wallets_user, idx_withdrawal_requests_status, idx_withdrawal_requests_user, public.admin_process_withdrawal() (+7 more)

### Community 27 - "Search Bar & Shared UI Kit"
Cohesion: 0.13
Nodes (7): BadgeProps, ButtonProps, CardProps, EmptyStateProps, StatCardProps, InputProps, ModalProps

### Community 28 - "services.api.ts"
Cohesion: 0.16
Nodes (18): handleToggleServiceStatus(), handleSubmit(), 3.3 Detalle del Servicio y Paquetes (`ServiceDetail.tsx`, `ServiceForm.tsx`), 11. Criterios de aceptación, 2. Contexto necesario, 3. Estado actual, 4. Resultado esperado, 8. Restricciones (+10 more)

### Community 29 - "KycApprovalQueue"
Cohesion: 0.50
Nodes (5): KycApprovalQueue(), handleApprove(), handleRejectSubmit(), getKycVerificationQueue(), reviewFreelancerKyc()

### Community 30 - "Notifications SQL & Triggers"
Cohesion: 0.18
Nodes (9): idx_notifications_user_created, idx_notifications_user_unread, public.notifications, public.trigger_notify_dispute_event(), public.trigger_notify_new_message(), public.trigger_notify_order_status_change(), trg_notify_dispute_event, trg_notify_order_status_change (+1 more)

### Community 31 - "Reviews API & Hook"
Cohesion: 0.13
Nodes (20): RatingStarsProps, sizeClasses, RatingSummaryCardProps, ReviewFormModalProps, handleSendReply(), ReviewsListProps, useReviews(), UseReviewsOptions (+12 more)

### Community 32 - "Internal Wallet & Withdrawals"
Cohesion: 0.33
Nodes (9): TX_TYPE_LABELS, WalletPage(), handleWithdrawSubmit(), getUserWallets(), getWalletTransactions(), requestWalletWithdrawal(), Wallet, WalletTransaction (+1 more)

### Community 33 - "Veluno UI Reference Mockup"
Cohesion: 0.22
Nodes (15): Header Utility Controls (Search, Wishlist, Cart, Profile Avatar), Hero Carousel Five-Dot Pagination, Hero Copy Block (Smart Tech, Smarter Living), Full-Bleed Rounded Hero Banner, Minimalist White-Chrome and Warm-Editorial Color Palette, Primary Navigation Menu (Home, About, Shop, New Arrivals, Contact Us), Interactive Product Hotspot Pin on Headphones, Rounded Container and Pill Control Geometry (+7 more)

### Community 34 - "Messaging SQL Schema"
Cohesion: 0.24
Nodes (15): conversations_set_updated_at, idx_conversations_client_id, idx_conversations_freelancer_id, idx_conversations_last_message_at, idx_conversations_order_id, idx_conversations_unique_direct, idx_conversations_unique_order, idx_messages_conversation_id (+7 more)

### Community 35 - "FreelancerDashboard.tsx"
Cohesion: 0.16
Nodes (16): ClientDashboard(), FreelancerDashboard(), ACTIVE_STATUSES, matchesStatusGroup(), OrdersListPage(), StatusGroup, PayoutHistory(), PayoutHistoryProps (+8 more)

### Community 36 - "apps_web_node_modules_types_react_index_d"
Cohesion: 0.19
Nodes (16): POPULAR_SEARCHES_EN, POPULAR_SEARCHES_ES, RequestedPackage, TIER_ORDER, TierKey, BOLIVIA_CITIES, DOC_TYPE_OPTIONS, SearchBarProps (+8 more)

### Community 37 - "Notifications API & Hook"
Cohesion: 0.25
Nodes (11): useNotifications(), createNotification(), getUnreadNotificationsCount(), getUserNotifications(), mapNotificationRow(), markAllNotificationsAsRead(), markNotificationAsRead(), subscribeToNotifications() (+3 more)

### Community 38 - "Root Monorepo Package Config"
Cohesion: 0.18
Nodes (12): devDependencies, turbo@^2.1.0, typescript@^5.5.4, typescript, name, packageManager, private, scripts (+4 more)

### Community 39 - "React Error Boundary"
Cohesion: 0.17
Nodes (3): ErrorBoundary, Props, State

### Community 40 - "UI Package Manifest"
Cohesion: 0.20
Nodes (11): devDependencies, @types/react@^18.3.4, react, @types/react, main, name, peerDependencies, react@^18.3.1 (+3 more)

### Community 41 - "API Package Manifest"
Cohesion: 0.22
Nodes (10): dependencies, @freelance/types@workspace:*, @supabase/supabase-js@^2.45.4, @freelance/types, @supabase/supabase-js, main, name, private (+2 more)

### Community 42 - "Supabase Edge Functions"
Cohesion: 0.20
Nodes (5): corsHeaders, corsHeaders, corsHeaders, corsHeaders, EmailNotificationPayload

### Community 43 - "Turborepo Pipeline Config"
Cohesion: 0.20
Nodes (9): dependsOn, outputs, cache, persistent, $schema, tasks, build, dev (+1 more)

### Community 44 - "Core Package Manifest"
Cohesion: 0.25
Nodes (8): dependencies, @freelance/types@workspace:*, @freelance/types, main, name, private, types, version

### Community 45 - "Types Package Manifest"
Cohesion: 0.33
Nodes (5): main, name, private, types, version

### Community 54 - "Plan 03 — Shell Global de Navegación, Sub-barra de Categorías, Footer y Barra Móvil"
Cohesion: 0.10
Nodes (21): handleSearchSubmit(), 10. Pruebas necesarias, 11. Criterios de aceptación, 12. Definición de tarea completada, 1. Objetivo, 2. Contexto necesario, 3. Estado actual, 4. Resultado esperado (+13 more)

### Community 55 - "DisputeThread.tsx"
Cohesion: 0.16
Nodes (17): DisputeMediationModal(), loadEvidence(), DisputeResolutionModalProps, DisputesQueuePage(), DisputeThread(), handleFileUpload(), DisputeThreadProps, getDisputeMessages() (+9 more)

### Community 56 - "Plan 05 — Detalle del Servicio con Paquetes Sticky, Galería, Publicación por Paquetes y Perfil Público"
Cohesion: 0.12
Nodes (19): loadService(), loadService(), 10. Pruebas necesarias, 11. Criterios de aceptación, 12. Definición de tarea completada, 1. Objetivo, 2. Contexto necesario, 3. Estado actual (+11 more)

### Community 57 - "AGENTS.md — Memoria Persistente y Guía de Ingeniería de WorkIn (`workin-web`)"
Cohesion: 0.12
Nodes (16): 1. Resumen Ejecutivo del Proyecto, 2026-12-01 — Arranque de Entorno, Instalación de Graphify, Mapeo Total y Creación de `AGENTS.md`, 2026-12-02 — Investigación Fiverr, Auditoría Integral y Planes de Reestructuración Marketplace (Solo Plans), 2. Navegación Rápida de Código (Graphify), 3. Stack Tecnológico, Puertos y Comandos Locales, 4. Arquitectura del Monorepo, 5. Reglas de Negocio Invariantes (WorkIn v3), 7. Hallazgos Técnicos y Deuda Conocida (+8 more)

### Community 58 - "Plan 04 — Reestructuración de Home, Catálogo Marketplace, Filtros URL y Tarjetas"
Cohesion: 0.12
Nodes (16): 10. Pruebas necesarias, 11. Criterios de aceptación, 12. Definición de tarea completada, 1. Objetivo, 3. Estado actual, 4. Resultado esperado, 5. Archivos que deben crearse o modificarse, 6.1 `apps/web/src/features/home/FreelancerHighlightCard.tsx` (Nuevo) (+8 more)

### Community 59 - "3. Análisis Estructural por Sección y Página"
Cohesion: 0.13
Nodes (14): 1.1 Inspección directa y barreras de protección, 1. Metodología y Limitaciones de la Investigación, 2. Anatomía del Marketplace Fiverr (Vista Global), 3.1 Página de Inicio (Home), 3.2 Navbar y Menú de Categorías, 3.3 Buscador, Categorías, Filtros y Ordenamiento, 3.4 Tarjeta de Servicio (`Gig Card`), 3.5 Detalle del Servicio (`Gig Page`) y Paquetes (`Básico / Estándar / Premium`) (+6 more)

### Community 60 - "Plan 06 — Flujo de Contratación, Pedidos, Pagos Seguros, Proyectos Abiertos y Mensajería"
Cohesion: 0.18
Nodes (15): 11. Criterios de aceptación, 10. Pruebas necesarias, 11. Criterios de aceptación, 12. Definición de tarea completada, 1. Objetivo, 2. Contexto necesario, 4. Resultado esperado, 5. Archivos que deben crearse o modificarse (+7 more)

### Community 61 - "useServices.ts"
Cohesion: 0.18
Nodes (13): ServiceCardProps, mapServiceRow(), RawServiceItem, RawServicePackage, TIER_ORDER, useServices(), 1. Objetivo, 6.4 `apps/web/src/hooks/useServices.ts` (+5 more)

### Community 62 - "IMPLEMENTATION_PLAN.md"
Cohesion: 0.14
Nodes (6): 1. Principios y Restricciones Globales, 2. Mapa de Olas, Prioridades y Dependencias, 3. Matriz de Propiedad Exclusiva de Archivos (Cero Colisiones), 4. Riesgos Identificados y Mitigaciones, 5. Orden Recomendado de Ejecución (Una vez Aprobado), Plan Maestro de Implementación — Reestructuración Marketplace WorkIn

### Community 63 - "CurrencyCode"
Cohesion: 0.22
Nodes (12): 6. Convenciones de Código y Patrones, DisputeModalProps, FreelancerServiceItem, ChatProposalFormValues, ChatWindowProps, RequestedService, SetFinalPricePanelProps, ModerationServiceItem (+4 more)

### Community 64 - "NotificationItem.tsx"
Cohesion: 0.27
Nodes (9): NotificationItem(), handleClick(), NotificationItemProps, FilterTab, NotificationsPage(), formatNotificationTime(), getNotificationActionUrl(), getNotificationVisualConfig() (+1 more)

### Community 65 - "Plan 01 — Sistema de Lenguaje Humano, Glosario y Terminología Base (`@freelance/core` + i18n)"
Cohesion: 0.17
Nodes (12): 10. Pruebas necesarias, 12. Definición de tarea completada, 1. Objetivo, 2. Contexto necesario, 4. Resultado esperado, 5. Archivos que deben crearse o modificarse, 6.1 `apps/web/index.html`, 6.3 `packages/core/src/index.ts` (+4 more)

### Community 66 - "Arquitectura Objetivo del Marketplace — WorkIn"
Cohesion: 0.18
Nodes (10): 1.1 Regla de Arquitectura, 1.2 Glosario Canónico de Producto (ES / EN), 1. Sistema de Lenguaje Claro ("Pago Seguro / Cero Jerga Técnica"), 2.1 Reglas de Visibilidad por Ruta, 2. Arquitectura de Navegación y Shells de Layout, 4.1 Resumen del sistema LUNA inspeccionado (`luna.1lumen.dev`), 4.2 Encaje futuro previsto con WorkIn (fase posterior, bajo aprobación), 4. Preparación Arquitectónica para LUNA (`https://luna.1lumen.dev`) [Solo Referencia — No Implementar Aún] (+2 more)

### Community 67 - "projects.api.ts"
Cohesion: 0.27
Nodes (9): handleSubmit(), handleAcceptProposal(), CreateChatProposalPayload, acceptProjectProposal(), createOpenProject(), SubmitProposalPayload, MilestonePlanInput, PaymentMode (+1 more)

### Community 68 - "Auditoría Integral del Marketplace Actual — WorkIn (`workin-web`)"
Cohesion: 0.20
Nodes (9): 1.1 Stack y Arquitectura, 1.2 Capacidades de Base de Datos YA Disponibles y Desaprovechadas, 1. Inventario Técnico del Repositorio, 2.1 Fugas literales de código y enums de base de datos en pantalla, 2.2 Notas de desarrollo y arquitectura expuestas en el checkout y billetera, 2.3 Jerga financiera/legal incomprensible repetida en +28 archivos, 2. Hallazgo Crítico #1 — Lenguaje Técnico, Fugas de Código y Jerga "Escrow / KYC / Simulado", 4. Matriz de Decisiones Estratégicas (WorkIn vs. Fiverr) (+1 more)

### Community 69 - "Plan 02 — Capa API y Hooks para Paquetes de Servicios, Paginación y Profesionales Destacados"
Cohesion: 0.20
Nodes (10): 10. Pruebas necesarias, 12. Definición de tarea completada, 5. Archivos que deben crearse o modificarse, 6.1 `packages/types/src/index.ts`, 6.2 `packages/api/src/services.api.ts`, 6.3 `packages/api/src/kyc.api.ts`, 6. Instrucciones técnicas detalladas, 7. Componentes afectados (+2 more)

### Community 70 - "Plan 07 — Paneles Privados, Billetera, Perfil, Autenticación, Disputas, Backoffice y QA Integral"
Cohesion: 0.20
Nodes (10): 10. Pruebas necesarias, 11. Criterios de aceptación, 12. Definición de tarea completada, 1. Objetivo, 3. Estado actual, 4. Resultado esperado, 5. Archivos que deben crearse o modificarse, 7. Componentes afectados (+2 more)

### Community 71 - "PaymentsOverview"
Cohesion: 0.28
Nodes (8): PaymentsOverview(), handleProcessWithdrawal(), 2. Contexto necesario, 9. Dependencias, adminProcessWithdrawal(), getWithdrawalRequests(), getWithdrawalMethodLabel(), getWithdrawalStatusLabel()

### Community 72 - "payments.api.ts"
Cohesion: 0.25
Nodes (7): approveDelivery(), EscrowPaymentResult, EscrowReleaseResult, getEscrowByOrderId(), PayoutWithOrder, releaseEscrowPayment(), Payout

### Community 73 - "3. Diseño Detallado por Módulo del Marketplace"
Cohesion: 0.25
Nodes (8): handleSubmit(), 3.1 Home (`apps/web/src/features/home/HomePage.tsx`), 3.2 Marketplace y Catálogo (`CategoryPage.tsx`, `FilterPanel.tsx`, `ServiceCard.tsx`), 3.4 Perfil Público del Freelancer (`PublicFreelancerProfilePage.tsx`), 3.5 Flujo de Contratación, Pedidos, Proyectos, Chat y Área Privada, 3. Diseño Detallado por Módulo del Marketplace, 3. Estado actual, createOrder()

### Community 74 - "6. Instrucciones técnicas detalladas"
Cohesion: 0.25
Nodes (8): 6.1 `apps/web/src/features/orders/OrderRequestPage.tsx`, 6.2 `apps/web/src/features/orders/OrderStatusTimeline.tsx`, 6.3 `apps/web/src/features/orders/OrdersListPage.tsx`, 6.4 `apps/web/src/features/payments/PaymentModal.tsx`, 6.5 `apps/web/src/features/payments/EscrowStatusBadge.tsx`, 6.7 `apps/web/src/features/projects/` (`OpenProjectsPage.tsx`, `CreateProjectPage.tsx`, `ProjectDetailPage.tsx`), 6.8 `apps/web/src/features/messaging/` (`MessagesPage.tsx`, `ChatWindow.tsx`, `ChatProposalModal.tsx`), 6. Instrucciones técnicas detalladas

### Community 75 - "EscrowStatusBadge.tsx"
Cohesion: 0.43
Nodes (5): OrderStatusTimelineProps, STEPS, EscrowStatusBadgeProps, EscrowHold, OrderStatus

### Community 76 - "6. Instrucciones técnicas detalladas"
Cohesion: 0.29
Nodes (7): openWithdrawFor(), 6.1 `ClientDashboard.tsx` y `FreelancerDashboard.tsx`, 6.2 `WalletPage.tsx`, 6.3 `ProfilePage.tsx`, `ProfileForm.tsx`, `KycVerificationCard.tsx`, `FavoritesPage.tsx`, `NotificationsPage.tsx`, 6.4 Pantallas de Acceso (`auth/`), Disputas (`disputes/`) y Reseñas (`reviews/`), 6.6 QA Final y Mantenimiento del Grafo (Obligatorio al cierre de toda la implementación), 6. Instrucciones técnicas detalladas

### Community 77 - "useOrderDetail"
Cohesion: 0.70
Nodes (5): useOrderDetail(), depositEscrowPayment(), requestRevision(), submitDelivery(), 6.6 `apps/web/src/features/orders/SetFinalPricePanel.tsx` y `apps/web/src/features/orders/OrderDetailPage.tsx`

### Community 78 - "FreelancerHighlightCard.tsx"
Cohesion: 0.67
Nodes (3): AVAILABILITY_META, FreelancerHighlightCardProps, PublicFreelancerProfile

### Community 79 - "FilterPanel.tsx"
Cohesion: 0.67
Nodes (3): FilterPanelProps, FilterValues, Category

## Ambiguous Edges - Review These
- `Flutter Dart Supabase Serialization Models` → `Pricing Model V2 Orders SQL Migration`  [AMBIGUOUS]
  docs/schema-erd.md · relation: shares_data_with

## Knowledge Gaps
- **12 isolated node(s):** `WorkIn Web SPA Entry HTML`, `role_type PostgreSQL Enum`, `In-App & Email Event Notifications`, `Supabase Local Docker Stack`, `public.categories Table` (+7 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 416 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react-router-dom` connect `App.tsx` to `Chat & Messaging System`, `NotificationItem.tsx`, `Web App Package Config`, `FreelancerDashboard.tsx`, `Button`, `apps_web_node_modules_types_react_index_d`, `Layout, Locale & Notifications UI`, `Marketplace Browse & Favorites`, `FreelancerHighlightCard.tsx`, `Order Detail & Requirements UI`, `ServiceForm.tsx`, `CurrencyCode`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `useAuth()` (e.g. with `6. Convenciones de Código y Patrones` and `6.2 `apps/web/src/shared/components/Navbar.tsx``) actually correct?**
  _`useAuth()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `WorkIn Web SPA Entry HTML`, `role_type PostgreSQL Enum`, `In-App & Email Event Notifications` to the rest of the system?**
  _12 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Chat & Messaging System` be split into smaller, more focused modules?**
  _Cohesion score 0.08181818181818182 - nodes in this community are weakly interconnected._
- **Why does `useAuth()` connect `Button` to `Chat & Messaging System`, `Internal Wallet & Withdrawals`, `FreelancerDashboard.tsx`, `apps_web_node_modules_types_react_index_d`, `Layout, Locale & Notifications UI`, `Notifications API & Hook`, `App.tsx`, `PaymentsOverview`, `Marketplace Browse & Favorites`, `useOrderDetail.ts`, `formatCurrency`, `Disputes API & Admin Mediation`, `useOrderDetail`, `Order Detail & Requirements UI`, `Plan 03 — Shell Global de Navegación, Sub-barra de Categorías, Footer y Barra Móvil`, `ServiceForm.tsx`, `CurrencyCode`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `Architecture & Business Docs` be split into smaller, more focused modules?**
  _Cohesion score 0.06170598911070781 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Flutter Dart Supabase Serialization Models` and `Pricing Model V2 Orders SQL Migration`?**
  _Edge tagged AMBIGUOUS (relation: shares_data_with) - confidence is low._