# AGENTS.md — Memoria Persistente y Guía de Ingeniería de WorkIn (`workin-web`)

> **Propósito de este archivo:** Servir como fuente de verdad viva y memoria compartida entre agentes (Antigravity, Claude Code, Codex, Cursor, Gemini CLI, etc.).
> **Regla de continuidad:** Cualquier agente que entre a este repositorio **debe leer este archivo primero**, usar el grafo de conocimiento en `graphify-out/` antes de explorar a ciegas, y **actualizar la sección `## 8. Registro de Sesiones y Cambios`** cada vez que se tomen decisiones de diseño, se implementen cambios o se cierre una tarea importante.

---

## 1. Resumen Ejecutivo del Proyecto

**WorkIn** es una plataforma freelance híbrida orientada al mercado boliviano e internacional (multimoneda `BOB`/`USD`, bilingüe `ES`/`EN`) con **Escrow simulado**, **hitos**, **billetera interna**, **verificación KYC**, **chat en tiempo real con filtro anti-evasión**, **proyectos abiertos con propuestas**, **reseñas bilaterales** y **backoffice segregado (Soporte vs SuperAdmin)**.

- **Estado actual del repositorio (v3 en working tree):**
  - El último commit en `main` (`6922347`) corresponde al despliegue anterior (`byworkin.vercel.app`).
  - Actualmente existe una **gran implementación de WorkIn v3 sin commitear** en el working tree (KYC, Billetera interna + retiros, Proyectos abiertos + propuestas en chat, Comisiones divididas 5%+5%, Multimoneda BOB/USD, i18n ES/EN, Moderación de contenido, `PlatformSettingsPage`, y 2 nuevas migraciones SQL `20261122000100_*` y `20261122000200_*`).
  - **Cuidado:** Nunca ejecutar `git checkout -- .`, `git reset --hard` ni limpiar cambios sin autorización explícita del usuario.

---

## 2. Navegación Rápida de Código (Graphify)

Este repositorio cuenta con un grafo de conocimiento actualizado en `graphify-out/` (**1,193 nodos, 3,710 aristas, 54 comunidades**, reducción de **45.7x** en tokens por consulta).

### Reglas para agentes al buscar código
1. **Primera consulta (CLI):**
   - Preguntas de arquitectura/flujo: `graphify query "<pregunta>"` (añadir `--dfs` para trazar un camino o `--budget N` para ajustar detalle).
   - Trazar conexión entre dos símbolos: `graphify path "<A>" "<B>"`
   - Explicar un símbolo y sus vecinos: `graphify explain "<Símbolo>"`
   - Leer una sección de Markdown sin abrir todo el archivo: `graphify section "<Título>"`
2. **Navegación estructurada (Wiki):** Abrir `graphify-out/wiki/index.md` y saltar al artículo de la comunidad correspondiente.
3. **Mapas visuales para humanos (abrir directo en navegador):**
   - `graphify-out/graph.html` — Grafo interactivo completo (búsqueda y filtro por comunidad).
   - `graphify-out/workin-web-callflow.html` — Diagramas Mermaid interactivos de arquitectura y flujos de llamadas (18 secciones, 16 diagramas, 15 tablas de llamadas).
   - `graphify-out/GRAPH_REPORT.md` — Reporte completo (God Nodes, conexiones sorprendentes, cohesión y ciclos de importación).
   - `graphify-out/graph.graphml` y `graphify-out/cypher.txt` — Exportaciones para Gephi/yEd y Neo4j.
4. **Mantenimiento obligatorio:** Después de modificar archivos de código, ejecutar:
   ```bash
   graphify update .
   ```
   *(Re-extrae AST en segundos, costo 0 de LLM).*

---

## 3. Stack Tecnológico, Puertos y Comandos Locales

| Capa | Tecnología |
|---|---|
| Monorepo | `pnpm@9.7.0` + `Turborepo 2` (`pnpm-workspace.yaml`, `turbo.json`) |
| Frontend | React 18 + TypeScript 5.5 + Vite 5 + React Router v6 + Tailwind CSS 3 (`apps/web`) |
| Diseño UI | Sistema **"Obsidian & Emerald Trust"** (`#0F172A` Obsidian, `#059669` Emerald, `#4F46E5` Indigo, `#F8FAFC` Surface; fuentes `Inter`, `Plus Jakarta Sans`, `JetBrains Mono`) |
| Backend | Supabase Local (PostgreSQL 17, Auth/GoTrue, RLS, RPCs atómicas, Realtime, Storage, Deno Edge Functions) |

### ⚠️ Puertos Locales (NO usar 5432x)
Otro proyecto local (`supabase_*_packages`) ocupa los puertos estándar `54321-54324`. Por eso `workin-web` está configurado en `supabase/config.toml` y `.env` en el rango **5532x**:

| Servicio | URL / Puerto | Notas |
|---|---|---|
| **Frontend Web (Vite)** | `http://localhost:5173` | Arranca con `pnpm dev` |
| **Supabase API (Kong)** | `http://127.0.0.1:55321` | `VITE_SUPABASE_URL` en `.env` |
| **PostgreSQL DB** | `127.0.0.1:55322` | `user: postgres`, `pass: postgres`, contenedor `supabase_db_workin-web` |
| **Supabase Studio** | `http://127.0.0.1:55323` | Panel visual de tablas y SQL |
| **Mailpit (Emails)** | `http://127.0.0.1:55324` | Captura de correos locales |
| **Edge Runtime Inspector** | `8084` | `supabase/config.toml` |

### Comandos Frecuentes
```bash
# Levantar entorno completo
supabase start
pnpm dev

# Verificar compilación y linter
pnpm build
pnpm lint

# Regenerar tipos TypeScript de la base de datos
supabase gen types typescript --local > packages/types/src/database.types.ts

# Ejecutar suites SQL de auditoría RLS y estrés Escrow
docker exec -i supabase_db_workin-web psql -U postgres -d postgres < supabase/tests/rls_audit_test.sql
docker exec -i supabase_db_workin-web psql -U postgres -d postgres < supabase/tests/escrow_stress_test.sql

# Actualizar grafo tras cambios de código
graphify update .
```

---

## 4. Arquitectura del Monorepo

```text
workin-web/
├── apps/web/                     # SPA React + Vite + Tailwind (envDir: "../../")
│   └── src/
│       ├── App.tsx               # Definición central de rutas y guards RBAC
│       ├── features/             # 19 módulos funcionales:
│       │   ├── admin/            # Backoffice: Dashboard, KYC, Disputes, Moderation, Payments, Users, Settings
│       │   ├── auth/             # Login, RoleSelection, Client/Freelancer Register, ForgotPassword
│       │   ├── categories/       # Exploración y filtrado de catálogo
│       │   ├── client-panel/     # ClientDashboard
│       │   ├── disputes/         # DisputeModal, DisputeThread, DisputeResolutionModal, DisputesQueuePage
│       │   ├── errors/           # NotFoundPage
│       │   ├── favorites/        # Servicios y freelancers guardados
│       │   ├── freelancer-panel/ # FreelancerDashboard
│       │   ├── home/             # HomePage (landing y marketplace)
│       │   ├── messaging/        # MessagesPage, ChatWindow, ConversationList, ChatProposalModal
│       │   ├── notifications/    # NotificationBell, NotificationItem, NotificationsPage
│       │   ├── orders/           # OrderRequestPage, OrdersListPage, OrderDetailPage, Timeline, Checklist, SetFinalPricePanel
│       │   ├── payments/         # PaymentModal, EscrowStatusBadge, PayoutHistory
│       │   ├── profile/          # ProfilePage, ProfileForm, KycVerificationCard, PublicFreelancerProfilePage, Portfolio, Skills
│       │   ├── projects/         # OpenProjectsPage, CreateProjectPage, ProjectDetailPage (marketplace híbrido)
│       │   ├── reviews/          # ReviewsList, ReviewFormModal, RatingStars, RatingSummaryCard
│       │   ├── search/           # SearchBar, FilterPanel
│       │   ├── services/         # ServiceCard, ServiceDetail, ServiceForm
│       │   └── wallet/           # WalletPage (saldos BOB/USD, historial y retiros)
│       ├── hooks/                # useCategories, useChat, useConversations, useDispute, useNotifications, useOrderDetail, useOrders, useReviews, useServices
│       └── shared/
│           ├── components/       # Navbar, DashboardLayout, BrandLogo, ImageUpload, LocaleCurrencySwitcher, ErrorBoundary
│           ├── context/          # AuthContext, CurrencyContext, LocaleContext
│           ├── guards/           # RoleGuard, SupportGuard, SuperAdminGuard
│           ├── i18n/             # translations.ts (ES / EN)
│           └── lib/              # supabaseClient.ts, storage.ts
├── packages/
│   ├── core/src/index.ts         # Lógica de negocio pura (sin UI ni Supabase): fees 5%+5%, BOB/USD, estados, disputas, anti-evasión, RBAC
│   ├── api/src/                  # 16 módulos tipados contra Supabase (auth, profile, kyc, services, categories, projects, favorites, orders, payments, wallet, disputes, reviews, messaging, notifications, admin, settings)
│   ├── types/src/                # Tipos del dominio (`index.ts`) + tipos generados de Postgres (`database.types.ts`)
│   └── ui/src/                   # Kit UI compartido: Button, Input, Card, Badge, Modal, Feedback
├── supabase/
│   ├── config.toml               # Configuración local (project_id: "workin-web", puertos 5532x, buckets `media` público y `kyc-documents` privado)
│   ├── migrations/               # 16 migraciones SQL (schema base → v2 pricing → v3 KYC, marketplace, hitos, wallet, escrow y RLS)
│   ├── functions/                # 4 Edge Functions Deno: create-payment-intent, release-payment, partial-release-payment, send-notification-email
│   └── tests/                    # rls_audit_test.sql y escrow_stress_test.sql
└── docs/schema-erd.md            # ERD completo y modelos de referencia
```

### Mapa de Rutas y Permisos (`apps/web/src/App.tsx`)
- **Públicas:** `/`, `/login`, `/register`, `/register/cliente`, `/register/freelancer`, `/forgot-password`, `/categories`, `/categories/:slug`, `/services/:id`, `/freelancers/:id`, `/projects`, `/projects/:id`.
- **Autenticadas (`RoleGuard`):** `/profile`, `/favorites`, `/wallet`, `/projects/new`, `/services/:serviceId/order`, `/orders`, `/orders/:id`, `/disputes`, `/messages`, `/messages/:id`, `/notifications`.
- **Exclusivas por rol:** `/client/dashboard` (`cliente`), `/freelancer/dashboard`, `/services/new`, `/services/:id/edit` (`freelancer`).
- **Backoffice Soporte (`SupportGuard`: `soporte` + `admin`):** `/admin`, `/admin/kyc`, `/admin/disputes`, `/admin/moderation`, `/admin/payments`.
- **Backoffice SuperAdmin (`SuperAdminGuard`: solo `admin`):** `/admin/users`, `/admin/settings`.

---

## 5. Reglas de Negocio Invariantes (WorkIn v3)

1. **Modelo Financiero 5% + 5% (`packages/core/src/index.ts`):**
   - El **cliente** paga `subtotal + 5%` (Protección Escrow).
   - Al **freelancer** se le descuenta `5%` (Comisión de servicio) al liberar fondos.
   - **Ingreso total de plataforma:** `10%` del subtotal.
   - **Mínimos:** `20 BOB` o `5 USD`. Tasa default `USD → BOB = 6.96` (editable en `platform_settings`).
2. **Ciclo de Vida de Órdenes e Hitos:**
   - Estados: `pendiente_acuerdo` → `acordado` → `esperando_pago` → `en_progreso` → `entregado` → `aprobado` → `cerrado` (y `en_disputa` desde `en_progreso` o `entregado`).
   - Auto-aprobación tras `5 días` de entrega (`DEFAULT_AUTO_APPROVE_DAYS`).
   - Modos de pago: `single` o `milestones` (`order_milestones`, `order_deliveries`).
3. **Resolución de Disputas (Doble Regla Financiera):**
   - `0% freelancer` con reembolso a **Billetera WorkIn**: cliente recupera **100% total pagado** (incluye su 5%), fee plataforma = 0.
   - `0% freelancer` con reembolso **externo**: cliente recupera 100% del subtotal; WorkIn retiene el 5% de protección.
   - `100% freelancer`: freelancer recibe `subtotal - 5%`; WorkIn retiene 10%.
   - **División parcial (X% freelancer):** freelancer recibe `X% - 5%` de esa parte; cliente recupera `(100-X)%` del subtotal; WorkIn retiene 5% protección + 5% de la parte del freelancer.
4. **KYC Obligatorio:** Un freelancer necesita `kyc_status = 'approved'` (y no estar suspendido) para publicar servicios o enviar propuestas (`canPublishServices`, `canSubmitProjectProposal`, y políticas RLS `services_insert_freelancer`, `project_proposals_insert_kyc_freelancer`, `chat_proposals_insert_kyc_freelancer`). Documentos en bucket privado `kyc-documents`.
5. **Anti-Evasión Pre-Escrow:** `detectAndSanitizeEvasion()` enmascara correos, teléfonos, apps de mensajería y datos bancarios antes de que exista Escrow activo.
6. **Reseñas Bilaterales:** Cliente y freelancer se califican mutuamente; publicación simultánea o tras `7 días` (`DEFAULT_REVIEW_REVEAL_DAYS`).
7. **Seguridad de Base de Datos:** Todas las operaciones monetarias y transiciones críticas ocurren mediante **funciones RPC atómicas en PostgreSQL** (`process_simulated_escrow_payment`, `release_escrow_payment`, `partial_release_escrow_payment`, `resolve_order_dispute`, `accept_chat_proposal`, `accept_project_proposal`, `request_wallet_withdrawal`, `admin_process_withdrawal`, etc.). Nunca mutar saldos o estados financieros directamente desde el cliente.
8. **Método de Pago Único Actual (`USDT`) y Futura Integración con LUNA (`https://luna.1lumen.dev`):**
   - Por decisión del producto, **el único método de pago y retiro visible por ahora en WorkIn será `USDT`** (ocultando QR Simple, Tarjeta y Bancos en UI; usando internamente `'solana_usdc'` para respetar constraints SQL existentes sin migraciones, y mostrando saldo interno de WorkIn solo cuando `walletAvailable > 0`).
   - El usuario desarrolla en paralelo su propia pasarela **LUNA (`luna.1lumen.dev`, ver `/docs`)** para cobros, bóvedas on-chain y liberación de pagos en **USDT sobre Solana** (API con scopes `charges:*`, `release_events:write`, `beneficiaries:*`, `webhooks:*` y webhooks HMAC `LUNA_WEBHOOK_SECRET`). **Regla estricta:** LUNA sigue en construcción — **NO adaptar ni integrar LUNA en código todavía** hasta recibir autorización explícita.

---

## 6. Convenciones de Código y Patrones

- **Separación estricta de capas:**
  - `packages/core`: funciones puras (sin React, sin Supabase).
  - `packages/api`: queries/mutations tipadas recibiendo instancia `supabase`; mapeo `snake_case` (DB) ↔ `camelCase` (TS).
  - `packages/types`: fuente única de interfaces de dominio.
  - `packages/ui`: componentes presentacionales reutilizables (`Button`, `Badge`, `Card`, `Input`, `Modal`, `Feedback`).
  - `apps/web/src/features/<dominio>`: páginas y componentes de UI por módulo; hooks compartidos en `apps/web/src/hooks/`.
- **God Nodes más acoplados (tocar con cuidado):** `Button()`, `Badge()`, `useAuth()`, `CurrencyCode`, `formatCurrency()`, `Card()`, `public.orders`, `App()`, `OrderDetailPage()`, `supabase`.

---

## 7. Hallazgos Técnicos y Deuda Conocida

- **Ciclo de importación (resuelto el 2026-12-02):** El ciclo previo en `NotificationsPage → DashboardLayout → notifications/index.ts` quedó eliminado importando `NotificationBell` directamente (`GRAPH_REPORT.md`: `Import Cycles: None detected`).
- **Mockup de referencia en raíz:** `diseno.png` es una referencia visual externa (mockup de tienda "Veluno" con estética minimalista blanca + tarjeta redondeada), no pertenece a `apps/web`.
- **Git / `graphify-out/`:** Actualmente `graphify-out/` y `.agents/` aparecen como untracked en `git status`. Definir con el usuario si ignorar `graphify-out/` en `.gitignore` o commitear los reportes/wiki.
- **Integridad del grafo SQL:** Graphify reportó 179 aristas colapsadas en modo no-dirigido (funciones SQL que hacen tanto `reads_from` como `writes_to` sobre la misma tabla, ej. `public.orders` y `public.escrow_holds`) y 228 referencias cruzadas entre migraciones históricas; el grafo es completamente usable para consultas.

---

## 8. Registro de Sesiones y Cambios (Handoff Log)

> **Instrucción para agentes:** Al terminar un bloque de trabajo relevante, agregar una nueva entrada arriba o abajo manteniendo el formato cronológico (`YYYY-MM-DD — Resumen`).

### 2026-12-01 — Arranque de Entorno, Instalación de Graphify, Mapeo Total y Creación de `AGENTS.md`
- **Entorno encendido y verificado:**
  - Se levantó Supabase local para `workin-web` en puertos `55321-55324` (`supabase start`, DB restaurada desde backup) y el frontend Vite en `http://localhost:5173` (`pnpm dev`). Ambos verificados con HTTP `200 OK`.
- **Skill Graphify instalada globalmente y configurada para Antigravity:**
  - Paquete instalado: `graphifyy[sql,leiden]` `v0.9.124` en `/home/bulaciayoel/.local/bin/graphify`.
  - Skill global: `~/.gemini/config/skills/graphify/SKILL.md` (+ `references/`).
  - Regla always-on del proyecto: `.agents/rules/graphify.md`.
  - Workflow del proyecto: `.agents/workflows/graphify.md`.
- **Grafo de conocimiento y reportes completos generados (`graphify-out/`):**
  - Corpus procesado: **166 archivos** (159 código incluyendo SQL migrations, 6 documentos completos con 100% cobertura de líneas, 1 imagen `diseno.png` con visión).
  - Resultado: **1,193 nodos · 3,710 aristas · 54 comunidades etiquetadas** · **45.7x reducción de tokens**.
  - Artefactos generados: `graph.html`, `workin-web-callflow.html`, `GRAPH_REPORT.md`, `graph.json`, `wiki/` (64 artículos + `index.md`), `graph.graphml`, `cypher.txt`.
- **Exploración integral completada y memoria creada:**
  - Se auditó la arquitectura v3 completa del monorepo (rutas, `packages/core`, `packages/api`, `packages/types`, `packages/ui`, contextos, guards RBAC, migraciones SQL v3, Edge Functions y estado `git status`).
  - Se creó este archivo `AGENTS.md` como punto de arranque persistente para cualquier agente futuro.
- **Próximos pasos pendientes:** Esperando instrucciones del usuario para iniciar las modificaciones planificadas en WorkIn.

### 2026-12-02 — Investigación Fiverr, Auditoría Integral y Planes de Reestructuración Marketplace (Solo Plans)
- **Alcance respetado:** Etapa estrictamente de planificación; **0 modificaciones al código de aplicación** (`apps/`, `packages/`, `supabase/`).
- **Análisis de Fiverr (`docs/FIVERR_ANALYSIS.md`):**
  - Se inspeccionó `https://es.fiverr.com/` (documentando transparentemente el `HTTP/2 403` con PerimeterX/Cloudflare sin evadir protecciones) y se consolidó la anatomía estructural/UX de Home, Navbar + sub-barra de categorías, búsqueda/filtros URL, tarjetas, detalle con caja sticky de 3 paquetes (`Básico/Estándar/Premium`), perfil, checkout con stepper, proyectos/briefs, footer global y barra móvil.
- **Auditoría de WorkIn (`docs/MARKETPLACE_AUDIT.md`):**
  - Se detectaron fugas de enums crudos en UI (`pendiente_acuerdo`, `open`, `pending`, `banco_bolivia`), textos de desarrollo en pagos (`Pasarela Simulada — Arquitectura Adapter`, `Stripe Adapter`, `Web3 Rail`), abuso de jerga `"Escrow"`/`"KYC"` en +28 archivos, y oportunidades clave sin tocar SQL (tablas `public.service_packages` y vista `public.public_profiles` ya existen en PostgreSQL pero estaban desconectadas de la UI).
- **Arquitectura y Plan Maestro (`docs/MARKETPLACE_ARCHITECTURE.md`, `docs/IMPLEMENTATION_PLAN.md` y 7 planes autónomos en `docs/plans/01-*.md` a `07-*.md`):**
  - **Decisión de lenguaje:** Eliminar toda jerga técnica/código visible hacia lenguaje humano de confianza (*"Pago Protegido"*, *"Tu pago está seguro hasta que apruebes el trabajo"*, *"Identidad verificada"*), conservando intactos los identificadores internos de BD/RPCs y la identidad visual *Obsidian & Emerald Trust*.
  - **Ejecución por 4 Olas sin colisiones de archivos:** Ola 1 (`01` Copy/Core + `02` API paquetes/paginación/talento en paralelo) → Ola 2 (`03` Shell global, CategorySubnav, Footer, MobileBottomNav y ruptura de ciclo en `notifications`) → Ola 3 (`04` Home/Catálogo + `05` Detalle/Paquetes/Perfil + `06` Checkout/Pedidos/Pagos/Proyectos/Chat en paralelo) → Ola 4 (`07` Paneles privados, Billetera, Auth, Disputas, Admin y QA final).
- **Actualización de Pagos (Solo USDT + Contexto LUNA `luna.1lumen.dev`):**
  - Se inspeccionó `https://luna.1lumen.dev` (cobros y bóvedas en USDT sobre Solana con API + webhooks HMAC `charge.funded`, `charge.released`, `charge.refunded`, `charge.needs_review`, `withdrawal.finalized`).
  - Se actualizaron `MARKETPLACE_ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, `MARKETPLACE_AUDIT.md` y los planes `01`, `03`, `04`, `05`, `06` y `07` para dejar **`USDT`** como único método de pago/retiro visible por ahora (usando `'solana_usdc'` internamente sin tocar SQL) y registrar el encaje futuro con **LUNA sin integrarlo todavía**.
- **Estado actual:** Planes aprobados y ejecutados en la sesión siguiente.

### 2026-12-02 — Ejecución Completa de Reestructuración Marketplace (Planes 01–07, Solo USDT)
- **Alcance ejecutado (4 Olas, 0 migraciones SQL, identidad *Obsidian & Emerald Trust* intacta):**
  - **Ola 1 (Planes 01 y 02):** Copy humano ES/EN en `translations.ts`, `index.html` y `packages/core/src/index.ts` (+ helpers `getOpenProjectStatusLabel`, `getWithdrawalStatusLabel`, `getWithdrawalMethodLabel`, `getServiceTierLabel`); paquetes (`service_packages`), paginación (`totalCount`, `hasMore`, `loadMore`), `excludeServiceId`, `upsertServicePackages` y `getFeaturedFreelancers` en `packages/api`, `packages/types` y `useServices.ts`.
  - **Ola 2 (Plan 03):** Nuevos `CategorySubnav.tsx`, `Footer.tsx` (USDT-only) y `MobileBottomNav.tsx`; `Navbar.tsx` conectado a `/categories?q=...` con accesos a Favoritos/Mensajes; ruptura del ciclo de importación en `DashboardLayout.tsx` / `Navbar.tsx` / `AdminLayout.tsx`.
  - **Ola 3 (Planes 04, 05 y 06):** `HomePage.tsx` multi-estantería (barra contextual autenticada, Hero buscador + chips populares, tarjeta 3 pasos USDT, servicios destacados, `FreelancerHighlightCard.tsx` reales, recientes deduplicados, sin footer duplicado); `CategoryPage.tsx` sincronizado por URL con drawer móvil y `loadMore`; `ServiceDetail.tsx` con galería + lightbox, caja sticky de 3 paquetes (`Básico`/`Estándar`/`Premium`), tabla comparativa y servicios similares; editor de paquetes en `ServiceForm.tsx`; `PublicFreelancerProfilePage.tsx` reutilizando `ServiceCard`; `OrderRequestPage.tsx` con stepper 3 pasos y `?package=`; `OrdersListPage.tsx` con filtros por estado; `PaymentModal.tsx` solo **USDT** (usando `'solana_usdc'` internamente sin integrar LUNA aún, y saldo WorkIn solo si `> 0`); limpieza total de enums crudos y jerga en pedidos, proyectos y chat.
  - **Ola 4 (Plan 07):** Paneles Cliente/Freelancer (+ checklist de primeros pasos), `WalletPage.tsx` (retiros solo USDT y etiquetas humanas), `ProfilePage`/`ProfileForm`/`KycVerificationCard`, `FavoritesPage`, `NotificationsPage`, `PayoutHistory`, pantallas `auth/`, `disputes/`, `reviews/` y backoffice `admin/*.tsx`.
- **Verificación QA final:**
  - Barrido `grep` anti-jerga: **0 textos visibles** con `"Escrow"`, `"KYC"`, `"Adapter"`, `"Web3 Rail"`, `"Simulado"`, `"QR Simple"`, `"Stripe"`, `"USDC"` o enums crudos.
  - `pnpm build`: **PASS (exit 0)** · `pnpm lint`: **PASS (exit 0)**.
  - Suites SQL: `rls_audit_test.sql` (**20/20 PASS**) y `escrow_stress_test.sql` (**3/3 PASS**).
  - Servidores activos verificados: Vite `http://localhost:5173` (`200`) y Supabase API `http://127.0.0.1:55321` (`200`).
  - Grafo actualizado con `graphify update .` (**1,437 nodos, 4,187 aristas, 80 comunidades, 0 ciclos de importación**).
