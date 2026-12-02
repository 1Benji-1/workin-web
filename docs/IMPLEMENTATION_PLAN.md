# Plan Maestro de Implementación — Reestructuración Marketplace WorkIn

> **Propósito:** Coordinar la ejecución modular, ordenada y sin conflictos de los 7 planes individuales ubicados en `docs/plans/` para transformar **WorkIn** en un marketplace freelance real con lenguaje 100% humano ("Pago Protegido / Cero Jerga Técnica") y estructura inspirada en Fiverr.

---

## 1. Principios y Restricciones Globales

1. **Cero modificaciones al backend SQL sin justificación:** Las tablas `public.service_packages`, `public.public_profiles`, `public.orders` (`package_id`, `revisions_included`) y las RPCs atómicas de Supabase **ya soportan todas las funcionalidades planificadas**.
2. **Identidad visual intacta:** Se conserva el sistema *Obsidian & Emerald Trust* (`#0F172A`, `#059669`, `#4F46E5`, `#F8FAFC`), las tipografías y los componentes base de `@freelance/ui`.
3. **Reglas financieras y seguridad intactas:** El modelo `5% + 5%`, los cálculos de `@freelance/core`, las políticas RLS, el filtro anti-evasión y el RBAC (`RoleGuard`, `SupportGuard`, `SuperAdminGuard`) mantienen su comportamiento exacto.
4. **Cero datos ficticios:** No se inyectan servicios ni freelancers inventados; todas las vistas consumen Supabase y presentan estados vacíos claros y accionables.
5. **Cero dependencias npm nuevas:** Todo se construye con React 18, React Router v6, Tailwind CSS 3 y `@freelance/*`.
6. **Cero conflictos entre archivos:** Cada archivo del repositorio pertenece a un único plan en `docs/plans/`, habilitando ejecución paralela segura (p. ej. con `/swarm` o subagentes).
7. **Método de pago único actual (`USDT`) y preparación para LUNA (`https://luna.1lumen.dev`):** Toda la interfaz pública, el checkout (`PaymentModal`) y los retiros (`WalletPage`) mostrarán únicamente **`USDT`** como método de pago/retiro externo (conservando internamente `'solana_usdc'` para respetar las RPCs y el `CHECK` de PostgreSQL sin migraciones SQL, y mostrando saldo interno de WorkIn únicamente si `walletAvailable > 0`). **No se integra ni adapta LUNA todavía**, porque el sistema aún está en construcción.

---

## 2. Mapa de Olas, Prioridades y Dependencias

```mermaid
flowchart LR
    subgraph Ola1["Ola 1 · Fundamentos (Paralelo)"]
        P01["Plan 01: Copy & Core Terminology (P0)"]
        P02["Plan 02: API Packages, Pagination & Talent (P0)"]
    end

    subgraph Ola2["Ola 2 · Shell Global"]
        P03["Plan 03: Navbar, Subnav, Footer & Mobile Nav (P0)"]
    end

    subgraph Ola3["Ola 3 · Marketplace & Conversión (Paralelo)"]
        P04["Plan 04: Home & Marketplace Catalog (P1)"]
        P05["Plan 05: Service Detail, Packages & Freelancer Profile (P1)"]
        P06["Plan 06: Checkout, Orders, Projects & Messaging UX (P1)"]
    end

    subgraph Ola4["Ola 4 · Área Privada, Backoffice & QA Final"]
        P07["Plan 07: Dashboards, Wallet, Auth, Disputes, Admin & QA (P2)"]
    end

    P01 --> P03
    P02 --> P03
    P03 --> P04
    P02 --> P04
    P03 --> P05
    P02 --> P05
    P03 --> P06
    P01 --> P06
    P04 --> P07
    P05 --> P07
    P06 --> P07
```

| Ola | Plan | Prioridad | Paralelizable con | Objetivo resumido |
|---|---|---|---|---|
| **Ola 1** | [01-copy-system-and-core-terminology.md](./plans/01-copy-system-and-core-terminology.md) | **P0** | Plan 02 | Glosario humano ES/EN, `index.html`, `translations.ts`, etiquetas visibles y helpers de estado en `@freelance/core`. |
| **Ola 1** | [02-api-packages-pagination-and-talent.md](./plans/02-api-packages-pagination-and-talent.md) | **P0** | Plan 01 | Paginación + conteo en `services.api.ts`/`useServices.ts`, `upsertServicePackages` y `getFeaturedFreelancers` sobre `public_profiles`. |
| **Ola 2** | [03-navigation-shell-footer-and-mobile-bar.md](./plans/03-navigation-shell-footer-and-mobile-bar.md) | **P0** | — (depende de Ola 1) | `Navbar` → `/categories?q=`, `<CategorySubnav />`, `<Footer />` global, `<MobileBottomNav />`, ajuste de `DashboardLayout` y ruptura del ciclo de importación. |
| **Ola 3** | [04-home-and-marketplace-catalog.md](./plans/04-home-and-marketplace-catalog.md) | **P1** | Planes 05 y 06 | Home multi-estantería real, `FreelancerHighlightCard`, `CategoryPage` sincronizado con URL + drawer móvil + paginación, `ServiceCard` con `"Desde"`. |
| **Ola 3** | [05-service-detail-packages-and-freelancer-profile.md](./plans/05-service-detail-packages-and-freelancer-profile.md) | **P1** | Planes 04 y 06 | Galería + caja sticky `Básico/Estándar/Premium` + servicios similares en `ServiceDetail`, editor de 3 paquetes en `ServiceForm` y `PublicFreelancerProfilePage`. |
| **Ola 3** | [06-checkout-orders-projects-and-messaging-ux.md](./plans/06-checkout-orders-projects-and-messaging-ux.md) | **P1** | Planes 04 y 05 | Stepper + paquete en `OrderRequestPage`, filtros en `OrdersListPage`, eliminación de enums crudos y de jerga "Simulada/Adapter/Escrow" en pagos, órdenes, proyectos y chat. |
| **Ola 4** | [07-private-panels-auth-wallet-and-qa.md](./plans/07-private-panels-auth-wallet-and-qa.md) | **P2** | *(código paralelizable con Ola 3; QA final al cierre)* | Paneles Cliente/Freelancer, Billetera sin enums/jerga, Perfil/Identidad, Auth, Disputas, Backoffice, auditoría anti-jerga, `pnpm build`, `pnpm lint` y `graphify update .`. |

---

## 3. Matriz de Propiedad Exclusiva de Archivos (Cero Colisiones)

| Plan | Archivos asignados en exclusiva |
|---|---|
| **Plan 01** | `apps/web/index.html`, `apps/web/src/shared/i18n/translations.ts`, `packages/core/src/index.ts` |
| **Plan 02** | `packages/types/src/index.ts`, `packages/api/src/services.api.ts`, `packages/api/src/kyc.api.ts`, `apps/web/src/hooks/useServices.ts` |
| **Plan 03** | `apps/web/src/App.tsx`, `apps/web/src/shared/components/Navbar.tsx`, `apps/web/src/shared/components/CategorySubnav.tsx` *(nuevo)*, `apps/web/src/shared/components/Footer.tsx` *(nuevo)*, `apps/web/src/shared/components/MobileBottomNav.tsx` *(nuevo)*, `apps/web/src/shared/components/DashboardLayout.tsx`, `apps/web/src/features/notifications/index.ts` |
| **Plan 04** | `apps/web/src/features/home/HomePage.tsx`, `apps/web/src/features/home/FreelancerHighlightCard.tsx` *(nuevo)*, `apps/web/src/features/categories/CategoryPage.tsx`, `apps/web/src/features/search/FilterPanel.tsx`, `apps/web/src/features/search/SearchBar.tsx`, `apps/web/src/features/services/ServiceCard.tsx` |
| **Plan 05** | `apps/web/src/features/services/ServiceDetail.tsx`, `apps/web/src/features/services/ServiceForm.tsx`, `apps/web/src/features/profile/PublicFreelancerProfilePage.tsx` |
| **Plan 06** | `apps/web/src/features/orders/OrderRequestPage.tsx`, `apps/web/src/features/orders/OrderDetailPage.tsx`, `apps/web/src/features/orders/OrdersListPage.tsx`, `apps/web/src/features/orders/OrderStatusTimeline.tsx`, `apps/web/src/features/orders/SetFinalPricePanel.tsx`, `apps/web/src/features/payments/PaymentModal.tsx`, `apps/web/src/features/payments/EscrowStatusBadge.tsx`, `apps/web/src/features/projects/OpenProjectsPage.tsx`, `apps/web/src/features/projects/CreateProjectPage.tsx`, `apps/web/src/features/projects/ProjectDetailPage.tsx`, `apps/web/src/features/messaging/MessagesPage.tsx`, `apps/web/src/features/messaging/ChatWindow.tsx`, `apps/web/src/features/messaging/ChatProposalModal.tsx` |
| **Plan 07** | `apps/web/src/features/client-panel/ClientDashboard.tsx`, `apps/web/src/features/freelancer-panel/FreelancerDashboard.tsx`, `apps/web/src/features/wallet/WalletPage.tsx`, `apps/web/src/features/profile/ProfilePage.tsx`, `apps/web/src/features/profile/ProfileForm.tsx`, `apps/web/src/features/profile/KycVerificationCard.tsx`, `apps/web/src/features/favorites/FavoritesPage.tsx`, `apps/web/src/features/notifications/NotificationsPage.tsx`, `apps/web/src/features/auth/LoginPage.tsx`, `apps/web/src/features/auth/RoleSelectionPage.tsx`, `apps/web/src/features/auth/ClientRegisterForm.tsx`, `apps/web/src/features/auth/FreelancerRegisterForm.tsx`, `apps/web/src/features/disputes/DisputeModal.tsx`, `apps/web/src/features/disputes/DisputeResolutionModal.tsx`, `apps/web/src/features/disputes/DisputeThread.tsx`, `apps/web/src/features/disputes/DisputesQueuePage.tsx`, `apps/web/src/features/reviews/ReviewFormModal.tsx`, `apps/web/src/features/admin/*.tsx` |

---

## 4. Riesgos Identificados y Mitigaciones

| Riesgo | Probabilidad | Impacto | Mitigación definida |
|---|---|---|---|
| Romper firmas de `@freelance/core` o `@freelance/api` usadas en páginas no tocadas en la misma ola | Media | Alto | Prohibido renombrar funciones/tipos/propiedades existentes en Planes 01 y 02; todos los parámetros nuevos (`page`, `pageSize`, `packages`) deben ser opcionales con defaults retrocompatibles. |
| Restricción `CHECK` de PostgreSQL en `withdrawal_requests.method` (`'banco_bolivia'`, `'qr_simple'`, `'solana_usdc'`) al unificar la UI en `USDT` | Baja | Alto | La UI muestra exclusivamente **`USDT (Red Solana)`**, pero envía internamente `'solana_usdc'` en `PaymentModal` y `WalletPage`, garantizando compatibilidad 100% con el SQL actual sin migraciones ni errores de constraint. |
| Servicios existentes sin filas en `service_packages` | Alta | Medio | `ServiceDetail`, `ServiceCard`, `ServiceForm` y `OrderRequestPage` siempre hacen fallback automático a `service.price` y `service.delivery_days` cuando `packages` esté vacío. |
| Catálogo vacío o con pocos servicios en BD duplicando tarjetas entre estanterías del Home | Alta | Medio | `HomePage` deduplica IDs entre *Mejor Valorados* y *Recién Publicados* y omite secciones redundantes cuando el total de servicios es pequeño, sin mostrar jamás datos ficticios. |
| Fugas residuales de `"Escrow"`, `"KYC"`, `"Adapter"` o `"Simulado"` en strings secundarios | Media | Medio | Plan 07 ejecuta un barrido `grep` obligatorio en `apps/web/src/` y `packages/core/src/` antes de dar por cerrada la implementación. |
| Solapamiento de `MobileBottomNav` con la barra fija de checkout en `ServiceDetail` o contenido inferior | Media | Bajo | `ServiceDetail` oculta o eleva su barra CTA sobre `MobileBottomNav`, y el layout añade `pb-20 lg:pb-0`. |

---

## 5. Orden Recomendado de Ejecución (Una vez Aprobado)

1. **Fase A (Ola 1):** Ejecutar **Plan 01** y **Plan 02** (en paralelo o secuencial) → Verificar `pnpm build`.
2. **Fase B (Ola 2):** Ejecutar **Plan 03** → Verificar navegación global, búsqueda → `/categories?q=`, sub-barra, footer y móvil.
3. **Fase C (Ola 3):** Ejecutar **Plan 04**, **Plan 05** y **Plan 06** en paralelo (p. ej. con `/swarm` asignando 1 worker por plan y un `@verifier`) → Verificar `pnpm build` y flujos de catálogo/paquetes/pedidos/pagos.
4. **Fase D (Ola 4):** Ejecutar **Plan 07** → Auditoría final anti-jerga, `pnpm build`, `pnpm lint`, pruebas SQL (`rls_audit_test.sql`, `escrow_stress_test.sql`), `graphify update .` y actualización de `AGENTS.md`.
