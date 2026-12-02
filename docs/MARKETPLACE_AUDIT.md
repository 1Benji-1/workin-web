# Auditoría Integral del Marketplace Actual — WorkIn (`workin-web`)

> **Propósito:** Diagnóstico exhaustivo del estado actual del repositorio `workin-web`, sus capacidades técnicas, problemas de UX/estructura, fugas de jerga técnica/código en textos visibles, y matriz de decisiones comparada frente a Fiverr.
> **Fecha de auditoría:** 2026-12-02 (base: working tree WorkIn v3 + grafo Graphify `1,193 nodos · 3,710 aristas · 54 comunidades`).

---

## 1. Inventario Técnico del Repositorio

### 1.1 Stack y Arquitectura
- **Monorepo:** `pnpm@9.7.0` + `Turborepo 2` (`pnpm-workspace.yaml`, `turbo.json`).
- **Frontend (`apps/web`):** React 18, TypeScript 5.5, Vite 5 (`envDir: "../../"`), React Router v6, Tailwind CSS 3.
- **Paquetes compartidos (`packages/`):**
  - `@freelance/core` (`packages/core/src/index.ts`): lógica pura (cálculo 5%+5%, BOB/USD, máquina de estados de órdenes, disputas, anti-evasión, notificaciones, RBAC).
  - `@freelance/api` (`packages/api/src/`): 16 módulos tipados contra Supabase (`auth`, `profile`, `kyc`, `services`, `categories`, `projects`, `favorites`, `orders`, `payments`, `wallet`, `disputes`, `reviews`, `messaging`, `notifications`, `admin`, `settings`).
  - `@freelance/types` (`packages/types/src/`): tipos de dominio (`index.ts`) + tipos Postgres (`database.types.ts`).
  - `@freelance/ui` (`packages/ui/src/`): `Button`, `Input`, `Card`, `Badge`, `Modal`, `Feedback` (`StatCard`, `EmptyState`, etc.).
- **Backend (`supabase/`):** Supabase local (PostgreSQL 17, Auth, RLS, Realtime, Storage `media` y `kyc-documents`, 16 migraciones hasta WorkIn v3, 4 Edge Functions Deno, puertos `55321-55324`).
- **Sistema de rutas (`apps/web/src/App.tsx`):** 27 rutas agrupadas en públicas, autenticadas (`RoleGuard`), dashboards por rol (`/client/dashboard`, `/freelancer/dashboard`), soporte (`SupportGuard`) y superadmin (`SuperAdminGuard`).
- **Identidad visual vigente (CONSERVAR):** Sistema *"Obsidian & Emerald Trust"* (`#0F172A` Obsidian, `#059669` Emerald, `#4F46E5` Indigo, `#F8FAFC` Surface; `Inter`, `Plus Jakarta Sans`, `JetBrains Mono`).

### 1.2 Capacidades de Base de Datos YA Disponibles y Desaprovechadas
Verificado directamente en migraciones SQL y PostgreSQL local (`supabase_db_workin-web`):
1. **Tabla `public.service_packages` (`20260917180000_services_tables.sql`):** Ya existe con columnas `id`, `service_id`, `tier` (`basico | estandar | premium`), `title`, `description`, `price`, `delivery_days`, `revisions`, índice único `(service_id, tier)` y políticas RLS completas (`select_public`, `insert_own`, `update_own`, `delete_own`). Además, `services.api.ts` ya hace `packages:service_packages(*)` en `getServiceById` y `orders.api.ts` ya guarda `package_id` y `revisions_included`. **Problema:** ni `ServiceForm.tsx`, ni `ServiceDetail.tsx`, ni `OrderRequestPage.tsx` la usan todavía.
2. **Vista `public.public_profiles` (`20261122000100_v3_core_schema_kyc_marketplace.sql`):** Ya existe con `GRANT SELECT TO anon, authenticated` y oculta datos sensibles (`phone`, `solana_wallet_address`, suspendidos). **Problema:** solo se usa para cargar un perfil individual (`/freelancers/:id`), pero no existe ninguna query para listar **Freelancers Destacados** en el Home.
3. **Semilla actual en BD local:** 6 categorías reales (`desarrollo-web`, `diseno-grafico`, `aplicaciones-moviles`, `marketing-digital`, `redaccion-traduccion`, `video-animacion`), 0 servicios cargados aún. Por ello, todas las vistas deben tener **estados vacíos útiles y honestos** (cero datos ficticios disfrazados de reales).

---

## 2. Hallazgo Crítico #1 — Lenguaje Técnico, Fugas de Código y Jerga "Escrow / KYC / Simulado"

El mayor freno de confianza y usabilidad detectado en la auditoría es que la interfaz habla como un documento técnico de ingeniería en lugar de hablarle a clientes y freelancers reales.

### 2.1 Fugas literales de código y enums de base de datos en pantalla
| Archivo y línea | Texto crudo mostrado hoy al usuario | Impacto UX |
|---|---|---|
| `apps/web/src/features/orders/OrderStatusTimeline.tsx:36` | `<Badge>{status}</Badge>` imprime `pendiente_acuerdo`, `esperando_pago`, `en_progreso`, `en_disputa` junto al título | Expone claves internas de BD con guiones bajos directamente en la línea de tiempo del cliente. |
| `apps/web/src/features/client-panel/ClientDashboard.tsx:139` | `<Badge>{proj.status}</Badge>` imprime `open`, `in_progress`, `closed` | Mezcla inglés técnico de BD dentro de un panel en español. |
| `apps/web/src/features/projects/ProjectDetailPage.tsx:190` | Renderiza `project.status` crudo cuando no es `"open"` | Expone `in_progress` o `moderated_hidden`. |
| `apps/web/src/features/wallet/WalletPage.tsx:248,251` | Imprime `{wd.status}` (`pending`, `completed`, `rejected`) y `{wd.method}` (`banco_bolivia`, `qr_simple`, `solana_usdc`) | Hace que la billetera parezca una tabla de depuración de base de datos. |

### 2.2 Notas de desarrollo y arquitectura expuestas en el checkout y billetera
| Archivo y línea | Texto técnico expuesto | Problema |
|---|---|---|
| `apps/web/src/features/payments/PaymentModal.tsx:124` | `"Método de Pago (Pasarela Simulada — Arquitectura Adapter)"` | Rompe totalmente la credibilidad comercial en el momento exacto del pago. |
| `apps/web/src/features/payments/PaymentModal.tsx:177` | `"💳 Tarjeta Internacional (Stripe Adapter)"` | `"Stripe Adapter"` es jerga de patrón de diseño, no un método de pago entendible. |
| `apps/web/src/features/payments/PaymentModal.tsx:208` | `"◎ Solana Pay / USDC (Web3 Rail)"` | `"Web3 Rail"` confunde a usuarios no técnicos. |
| `apps/web/src/features/payments/PaymentModal.tsx:271,274,282` | `"QR Simple Simulado Generado"`, `"para simular la conciliación bancaria"`, `"Dirección Escrow Solana (Simulada)"` | Expone implementación de simulación en el flujo principal de cobro. |
| `apps/web/src/features/wallet/WalletPage.tsx:132,267` | `"SuperAdmin la procesará"`, `"Libro de Movimientos (Ledger)"` | Roles internos y jerga contable en inglés innecesaria. |

### 2.3 Jerga financiera/legal incomprensible repetida en +28 archivos
- **`"Escrow"` / `"Custodia Escrow"` / `"Escrow WorkIn · 5% + 5%"` / `"Pre-Escrow"` / `"Escrow Liquidado"`:** Aparece en `index.html:6`, `translations.ts` (12 ocurrencias), `packages/core/src/index.ts` (líneas 333, 339, 347, 747, 759, 877), `HomePage.tsx` (13 ocurrencias), `CategoryPage.tsx:102`, `ServiceDetail.tsx` (5 ocurrencias), `ServiceForm.tsx` (2), `PublicFreelancerProfilePage.tsx:526`, `OrderRequestPage.tsx` (4), `OrderDetailPage.tsx` (9), `OrdersListPage.tsx:21`, `OrderStatusTimeline.tsx` (2), `SetFinalPricePanel.tsx` (5), `EscrowStatusBadge.tsx` (6), `PaymentModal.tsx` (4), `ChatWindow.tsx` (8), `MessagesPage.tsx:49`, `ChatProposalModal.tsx` (2), `NotificationsPage.tsx:65`, `OpenProjectsPage.tsx` (2), `CreateProjectPage.tsx:92`, `ProjectDetailPage.tsx` (5), `ClientDashboard.tsx` (3), `FreelancerDashboard.tsx:150`, `WalletPage.tsx` (5), `ProfilePage.tsx` (3), `KycVerificationCard.tsx:207`, `LoginPage.tsx:66`, `RoleSelectionPage.tsx` (4), `ClientRegisterForm.tsx:66`, `DisputeModal.tsx:87`, `DisputeResolutionModal.tsx` (2), `DisputesQueuePage.tsx:56` y pantallas de `admin/`.
- **`"KYC"` / `"Verificado KYC"` / `"KYC Obligatorio"` / `"✓ KYC"`:** El usuario común en Bolivia/LATAM no sabe qué significan las siglas *Know Your Customer*; entiende perfectamente **"Identidad verificada"** y **"Verificación de identidad"**.
- **`"Protección Anti-Evasión"` / `"Mensaje sanitizado"` / `"Reseñas Bilaterales"`:** Son nombres de mecanismos internos del sistema; el usuario necesita entender el beneficio (**"Por tu seguridad, mantén tus acuerdos dentro de WorkIn"**, **"Valoraciones mutuas"**).

---

## 3. Hallazgo Crítico #2 — Brechas Estructurales y de UX frente a Fiverr

| Área | Estado actual en WorkIn | Brecha detectada respecto a un Marketplace real |
|---|---|---|
| **Home (`HomePage.tsx`)** | Hero dividido entre buscador + tarjeta oscura gigante de matemáticas (`Escrow WorkIn · 5% + 5%`, `$155 + $7.75 = $162.75`), 3 tarjetas promocionales, 6 categorías, 1 sola lista de `services.slice(0, 8)`, banner de proyectos y footer embebido. | Se percibe como **landing promocional fintech** y no como marketplace vivo. No tiene chips de búsqueda popular, no tiene estanterías separadas (Populares, Recomendados, Freelancers Destacados, Recién Publicados) ni accesos rápidos contextuales para usuarios autenticados. |
| **Navegación y Buscador (`Navbar.tsx`)** | Al buscar ejecuta `navigate('/?q=...')` y hace scroll al Home. Sin sub-barra de categorías. Sin botón de Favoritos en el header. Sin barra inferior móvil. | Buscar desde cualquier página saca al usuario de contexto hacia el Home en lugar de llevarlo al catálogo con filtros (`/categories?q=...`). |
| **Footer** | Hardcodeado solo al final de `HomePage.tsx` (líneas 494–571). | `/categories`, `/services/:id`, `/freelancers/:id` y `/projects` **no tienen footer**, rompiendo coherencia y navegación secundaria. |
| **Catálogo (`CategoryPage.tsx`, `FilterPanel.tsx`, `SearchBar.tsx`)** | `FilterPanel` vive en estado React local (no en URL), sin input de búsqueda dentro de `CategoryPage`, sin drawer móvil (ocupa toda la primera pantalla en celular), sin paginación (`getServices` trae todo sin límite ni conteo). `SearchBar.tsx` es huérfano con colores viejos `#1F363D`/`#40798C`. | Experiencia frágil al recargar/compartir búsqueda, mala ergonomía móvil y no escalable cuando crezca el catálogo. |
| **Tarjeta de Servicio (`ServiceCard.tsx`)** | Muestra `"Precio fijo"` siempre y tooltip `"Identidad KYC Verificada"`. | No refleja el precio mínimo `"Desde Bs. X"` cuando existan paquetes (`service_packages`). |
| **Detalle y Publicación (`ServiceDetail.tsx`, `ServiceForm.tsx`)** | Precio único plano, 1 sola imagen estática, sin paquetes, sin revisiones visibles, sin servicios relacionados, sin barra sticky móvil. | Desaprovecha completamente la tabla `service_packages` ya existente y carece del principal motor de conversión de Fiverr (caja sticky `Básico / Estándar / Premium`). |
| **Perfil Freelancer (`PublicFreelancerProfilePage.tsx`)** | Dibuja una tarjeta manual de servicio en lugar de reutilizar `ServiceCard` (pierde botón de favorito y consistencia visual) y muestra textos `"Verificado KYC"` / `"Protección Escrow WorkIn"`. | Duplicación de UI y jerga técnica en una página clave de confianza. |
| **Contratación y Pedidos (`OrderRequestPage.tsx`, `OrdersListPage.tsx`, `OrderDetailPage.tsx`)** | Sin stepper de pasos en contratación, no recibe `?package=` ni guarda `packageId`/`revisionsIncluded`, `OrdersListPage` no filtra por estado (`Activos`, `Por revisar`, `Finalizados`). | Falta guía espacial en el checkout y filtrado rápido cuando el usuario acumule múltiples pedidos. |
| **Deuda de arquitectura (Graphify)** | Ciclo de importación de 3 archivos: `NotificationsPage.tsx → DashboardLayout.tsx → features/notifications/index.ts → NotificationsPage.tsx`. | Acoplamiento innecesario fácil de romper importando `NotificationBell` directamente. |

---

## 4. Matriz de Decisiones Estratégicas (WorkIn vs. Fiverr)

| Categoría | Decisión | Detalle |
|---|---|---|
| **Conservar intacto** | Identidad visual + Motor de negocio + Backend | Paleta *Obsidian & Emerald Trust*, `@freelance/ui`, cálculo financiero 5%+5%, visualización multimoneda BOB/USD, Proyectos Abiertos, migraciones SQL, RPCs atómicas y RLS. |
| **Simplificar temporalmente** | Métodos de pago y retiro visibles | Aunque la BD soporta claves heredadas (`qr_bolivia`, `stripe_card`, `solana_usdc`, `banco_bolivia`), por decisión de producto en la UI se **ocultan temporalmente QR Simple, Tarjeta y Bancos** dejando exclusivamente **`USDT`** como método de pago y retiro activo (preparado para conectar a futuro la pasarela propia **LUNA** en `luna.1lumen.dev`, aún en construcción — sin adaptar todavía). |
| **Eliminar** | Jerga técnica, fugas de código y ruido promocional | Todos los textos `"Escrow"`, `"KYC"`, `"Pasarela Simulada"`, `"Arquitectura Adapter"`, `"Stripe Adapter"`, `"Web3 Rail"`, `"Ledger"`, badges con enums crudos (`pendiente_acuerdo`, `open`, `banco_bolivia`) y la tarjeta oscura de calculadora del Hero. |
| **Reorganizar** | Shell global, Home, Catálogo y Perfil | Extraer `<Footer />` global; conectar búsqueda a `/categories?q=...`; convertir Home en estanterías dinámicas reales; reutilizar `ServiceCard` en perfiles; romper ciclo de importación en `notifications`. |
| **Mejorar** | Filtros, Contratación, Pedidos y Paneles | Sincronización de filtros con URL + drawer móvil + paginación progresiva; stepper de 3 pasos en `OrderRequestPage`; filtros por estado en `OrdersListPage`; checklist de activación en `FreelancerDashboard`; textos comerciales humanos en toda la app. |
| **Incorporar** | Patrones de alto impacto inspirados en Fiverr | `<CategorySubnav />` horizontal, `<MobileBottomNav />`, caja sticky de paquetes `Básico / Estándar / Premium` en `ServiceDetail` + editor opcional en `ServiceForm` (usando `service_packages` existente), estantería de **Profesionales Destacados** (usando `public_profiles` existente), galería visual y **Servicios similares**. |
