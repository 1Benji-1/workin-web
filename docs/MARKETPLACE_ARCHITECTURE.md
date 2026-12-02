# Arquitectura Objetivo del Marketplace — WorkIn

> **Propósito:** Definir la estructura objetivo de navegación, páginas, componentes, lenguaje de producto y flujos de usuario de **WorkIn** para operar como un marketplace freelance moderno, claro y comercialmente listo, **sin modificar el backend SQL ni alterar la identidad visual Obsidian & Emerald Trust**.

---

## 1. Sistema de Lenguaje Claro ("Pago Seguro / Cero Jerga Técnica")

### 1.1 Regla de Arquitectura
- **Internamente (código, tipos, APIs, SQL):** Se conservan intactos los nombres de tablas, RPCs, props y funciones (`escrow_holds`, `kyc_status`, `EscrowStatusBadge`, `processSimulatedEscrowPayment`, `calculateSplitFees`, etc.) para **no romper integraciones ni migraciones**.
- **Externamente (toda cadena visible en UI, `<title>`, badges, botones, tooltips, toasts y `packages/core`):** Se elimina el vocabulario técnico/financiero y los enums crudos, sustituyéndolos por beneficios claros en español (y su equivalente natural en inglés).

### 1.2 Glosario Canónico de Producto (ES / EN)

| Concepto interno / Texto actual | Texto visible objetivo (ES) | Texto visible objetivo (EN) |
|---|---|---|
| `Escrow` / `Protección Escrow` / `Custodia Escrow` | **Pago Protegido** / **Tu pago está seguro** | **Protected Payment** / **Your payment is protected** |
| `Protección Escrow Cliente (5%)` | **Garantía de Pago Seguro (5%)** | **Buyer Protection Guarantee (5%)** |
| `Esperando Pago en Escrow` | **Pendiente de pago** | **Awaiting payment** |
| `Depositar en Escrow` / `Contratar con Escrow` | **Pagar de forma segura** / **Contratar con Pago Protegido** | **Pay securely** / **Hire with Payment Protection** |
| `Fondos Protegidos en Escrow` / `Custodia Activa` | **Pago asegurado por WorkIn** | **Payment secured by WorkIn** |
| `Escrow Liquidado` | **Pago liberado al profesional** | **Payment released to freelancer** |
| `En Escrow` (en Billetera) | **En pedidos activos** | **In active orders** |
| `Verificación KYC` / `KYC Obligatorio` | **Verificación de identidad** | **Identity verification** |
| `✓ KYC` / `Verificado KYC` | **Identidad verificada** / **✓ Verificado** | **Identity verified** / **✓ Verified** |
| `KYC Pendiente` / `KYC en Revisión` | **Verificación pendiente** / **En revisión** | **Verification pending** / **Under review** |
| `Pasarela Simulada — Arquitectura Adapter` | **Pago seguro en USDT** | **Secure USDT payment** |
| `Tarjeta Internacional (Stripe Adapter)` / `QR Simple` | *(Ocultos por ahora — solo USDT activo)* | *(Hidden for now — USDT only)* |
| `Solana Pay / USDC (Web3 Rail)` | **USDT (Red Solana)** | **USDT (Solana Network)** |
| `QR Simple Simulado Generado` / `Dirección Escrow Solana (Simulada)` | **Pago protegido en USDT** | **Protected USDT payment** |
| `banco_bolivia` / `qr_simple` / `solana_usdc` (retiros) | **Billetera USDT (Red Solana)** *(único método activo para nuevos retiros)* | **USDT Wallet (Solana Network)** |
| `Protección Anti-Evasión (pre-Escrow)` | **Protección en tus conversaciones** | **Conversation safety** |
| `Mensaje sanitizado por protección anti-evasión` | **Por tu seguridad, ocultamos datos de contacto directo hasta que confirmes el pedido.** | **For your safety, direct contact details are hidden until the order is confirmed.** |
| `Reseñas Bilaterales` | **Valoraciones mutuas** | **Mutual reviews** |
| `Libro de Movimientos (Ledger)` | **Historial de transacciones** | **Transaction history** |
| `SuperAdmin la procesará` | **Nuestro equipo de pagos la procesará a la brevedad.** | **Our payments team will process it shortly.** |
| Enums crudos (`open`, `in_progress`, `pending`, `banco_bolivia`, `pendiente_acuerdo`) | **Etiquetas legibles vía helpers de `@freelance/core`** (`Abierto`, `En curso`, `Pendiente`, `Transferencia bancaria`, `En acuerdo`) | **Readable labels via `@freelance/core` helpers** |

---

## 2. Arquitectura de Navegación y Shells de Layout

```mermaid
flowchart TD
    App["App.tsx (ErrorBoundary → Locale → Currency → Auth)"] --> PublicShell["Shell Público Marketplace"]
    App --> PrivateShell["Shell Privado (DashboardLayout)"]
    App --> AdminShell["Shell Backoffice (AdminLayout)"]

    PublicShell --> Nav["Navbar (Logo + Buscador → /categories?q= + Enlaces + Auth/Panel)"]
    PublicShell --> Subnav["CategorySubnav (Barra horizontal de categorías reales)"]
    PublicShell --> PublicPages["Home | Categorías | Detalle Servicio | Perfil Freelancer | Proyectos"]
    PublicShell --> Footer["Footer Global (Categorías, Clientes, Freelancers, Confianza)"]
    PublicShell --> MobNav["MobileBottomNav (< lg: Inicio, Explorar, Encargos, Mensajes, Cuenta)"]

    PrivateShell --> Sidebar["Sidebar Modo Cliente ↔ Modo Freelancer + Identidad Verificada"]
    PrivateShell --> PrivatePages["Dashboards | Pedidos | Mensajes | Billetera | Favoritos | Perfil | Notificaciones"]
    PrivateShell --> MobNavPriv["MobileBottomNav (< lg)"]
```

### 2.1 Reglas de Visibilidad por Ruta
- **`Navbar` + `Footer`:** Visibles en todas las rutas públicas (`/`, `/categories`, `/categories/:slug`, `/services/:id`, `/freelancers/:id`, `/projects`, `/projects/:id`, `/services/new`, `/services/:id/edit`, `/projects/new`, `/services/:serviceId/order`, y páginas de auth sin footer invasivo si se prefiere compacto).
- **`CategorySubnav`:** Visible exclusivamente en las rutas de exploración del marketplace (`/`, `/categories`, `/categories/:slug`, `/services/:id`, `/freelancers/:id`, `/projects`, `/projects/:id`).
- **`MobileBottomNav`:** Fija en la parte inferior solo en pantallas `< lg` (`pb-16 lg:pb-0` en el contenedor principal), oculta únicamente en `/admin/*` y pantallas de login/registro.
- **Ruptura de ciclo de importación:** `DashboardLayout.tsx` y `Navbar.tsx` importan `NotificationBell` directamente desde `../../features/notifications/NotificationBell` en lugar del barrel `features/notifications/index.ts`.

---

## 3. Diseño Detallado por Módulo del Marketplace

### 3.1 Home (`apps/web/src/features/home/HomePage.tsx`)
Se transforma de landing fintech a **marketplace vivo de múltiples estanterías reales**:

1. **Barra Contextual Dinámica (solo si `user` está autenticado):**
   - Saludo personalizado + accesos rápidos según modo activo: `Mis pedidos`, `Mensajes`, `Favoritos`, `+ Publicar encargo` (Cliente) o `+ Publicar servicio` (Freelancer verificada).
2. **Hero Orientado a Búsqueda (2 columnas equilibradas):**
   - *Izquierda (7 cols):* Insignia de confianza (`"Tu pago está seguro hasta que apruebes el trabajo"`), H1 orientado al cliente (`"Encuentra profesionales digitales verificados para tu próximo proyecto"`), subtítulo breve con pago seguro en **USDT**, **Buscador principal** que navega a `/categories?q=...`, y **chips de búsquedas frecuentes** clicables derivados de categorías/skills reales (`Desarrollo web`, `Diseño UI/UX`, `Logo y marca`, `App móvil`, `Edición de video`, `SEO`).
   - *Derecha (5 cols):* Reemplaza la tabla oscura de fórmulas `5%+5%` por una **Tarjeta de Garantía y Confianza en 3 pasos claros** (`1. Elige un servicio o pide propuesta`, `2. WorkIn protege tu dinero al pagar en USDT`, `3. Apruebas la entrega y se libera el pago`), mostrando **USDT (Red Solana)** como método de pago activo y la tasa referencial en un pie discreto.
3. **Explora por Categoría:** Grid limpio de las categorías reales desde `useCategories()` con conteo/acceso a `/categories/:slug`.
4. **Estantería 1 — Servicios Mejor Valorados / Populares:** Consulta real con `sortBy: "rating"` (hasta 8 tarjetas usando `ServiceCard` con favoritos).
5. **Estantería 2 — Profesionales Destacados:** Nueva consulta `getFeaturedFreelancers(supabase, 6)` sobre `public.public_profiles` renderizada con `<FreelancerHighlightCard />` (avatar, nombre, insignia verificada, especialidad, ciudad, calificación, tiempo de respuesta y enlace a `/freelancers/:id`). Si aún no hay profesionales verificados, se oculta o muestra un CTA honesto para unirse (nunca datos falsos).
6. **Estantería 3 — Recién Publicados / Recomendados:** Consulta real con `sortBy: "recent"`, filtrando duplicados cuando el catálogo tiene ≤ 8 servicios para no repetir exactamente las mismas tarjetas dos veces en pantalla.
7. **Banner de Proyectos a Medida (Marketplace Híbrido):** Invitación clara a publicar un encargo gratuito (`/projects/new`) o explorar encargos activos (`/projects`).

### 3.2 Marketplace y Catálogo (`CategoryPage.tsx`, `FilterPanel.tsx`, `ServiceCard.tsx`)
- **Estado 100% en URL (`useSearchParams`):** `?q=`, `sort=`, `currency=`, `min=`, `max=`, `days=`, `rating=`, `lang=`.
- **Cabecera de Catálogo:** Breadcrumbs, título de categoría o `"Resultados para '...'"`, buscador inline editable (`SearchBar` actualizado a tokens `slate/emerald`), y acceso rápido a publicar encargo si no encuentra lo buscado.
- **Barra de Control de Resultados:** Contador real (`totalCount` desde Supabase), chips removibles de filtros activos, botón `Filtros (N)` en móvil (abre drawer limpio), y selector `Ordenar por` (`Más recientes`, `Mejor valorados`, `Menor precio`, `Mayor precio`).
- **Paginación progresiva:** Tamaño de página por defecto `12`, botón **`Cargar más servicios`** mostrando `Mostrando X de Y servicios`.
- **`ServiceCard.tsx`:** Calcula precio mínimo entre `service.packages` y `service.price`; muestra etiqueta `"Desde"` cuando existan paquetes (`"Precio"` si es tarifa única), insignia `"Identidad verificada"`, calificación real (o `"Nuevo"`), días de entrega y corazón de favorito.

### 3.3 Detalle del Servicio y Paquetes (`ServiceDetail.tsx`, `ServiceForm.tsx`)
- **Galería Multimedia (`ServiceDetail.tsx`):** Combina `service.cover_image` + imágenes disponibles del portafolio del freelancer en una galería con miniaturas seleccionables y modal de vista ampliada.
- **Caja Sticky de Paquetes (`Básico` / `Estándar` / `Premium`):**
  - Cuando `service.packages.length > 0`, ordena los niveles (`basico` → `estandar` → `premium`) y muestra pestañas interactivas con: título del paquete, precio principal + referencia en otra moneda, descripción del paquete, **plazo de entrega (`X días`)**, **revisiones incluidas (`Y revisiones`)**, desglose simple (`Servicio` + `Garantía de Pago Seguro 5%` = `Total con protección`), CTA primario **`Continuar`** (`/services/${service.id}/order?package=${pkg.id}`) y CTA secundario **`Contactar al profesional`**.
  - Cuando `service.packages` está vacío (servicios creados antes), renderiza exactamente la vista de precio único sin romper ningún servicio existente.
  - Si hay ≥ 2 paquetes, incluye una **tabla comparativa** limpia debajo de la descripción.
- **Servicios Similares:** Estantería al pie con hasta 4 servicios activos de la misma categoría (excluyendo el servicio actual).
- **Barra Fija Móvil (`lg:hidden`):** Muestra el precio del paquete seleccionado y el botón `Continuar` en la parte inferior de la pantalla.
- **Editor de Paquetes en `ServiceForm.tsx`:** Permite crear/editar un servicio de precio único o activar **"Ofrecer 3 paquetes (Básico, Estándar, Premium)"**, guardando en `public.service_packages` mediante `createService` / `upsertServicePackages` y manteniendo `services.price` y `services.delivery_days` sincronizados con el nivel `basico`.

### 3.4 Perfil Público del Freelancer (`PublicFreelancerProfilePage.tsx`)
- Mantiene la estructura de 2 columnas con credenciales claras a la derecha (Identidad verificada, disponibilidad, tiempo promedio de respuesta, miembro desde, idiomas, tarifa referencial, bloque **"Tu contratación está protegida"**).
- En la columna principal: Biografía, Habilidades, **Servicios Publicados reutilizando `ServiceCard`** (con favoritos funcionando), Portafolio visual y Reseñas Verificadas.

### 3.5 Flujo de Contratación, Pedidos, Proyectos, Chat y Área Privada
```mermaid
sequenceDiagram
    actor C as Cliente
    participant UI as WorkIn Web
    participant API as Supabase RPCs
    actor F as Freelancer

    C->>UI: Elige servicio/paquete → OrderRequestPage (Paso 1: Requerimientos)
    UI->>API: createOrder(serviceId, packageId, revisionsIncluded, requirements)
    F->>UI: Confirma alcance/precio (SetFinalPricePanel) o envía Propuesta Formal
    C->>UI: PaymentModal (Paso 2: Pago Protegido en USDT — saldo WorkIn solo si tiene disponible)
    UI->>API: process_simulated_escrow_payment()
    F->>UI: Sube entregables (submit_order_delivery)
    C->>UI: Revisa entrega → Aprueba o solicita revisión (Paso 3)
    UI->>API: release_escrow_payment() → Acredita saldo en Billetera del Freelancer
    C-->>F: Valoraciones mutuas (revelación simultánea o a 7 días)
```

- **`OrderRequestPage.tsx`:** Stepper de 3 pasos, lectura de `?package=<id>`, selector de paquete si existen varios, y envío de `packageId` + `revisionsIncluded` a `createOrder`.
- **`OrdersListPage.tsx`:** Filtros rápidos por estado (`Todos`, `Activos`, `Por revisar`, `Finalizados`, `En mediación`) + rol (`Todos`, `Como Cliente`, `Como Freelancer`).
- **`OrderStatusTimeline.tsx`:** Elimina el badge `{status}` en `snake_case`; 5 pasos claros (`1. Acuerdo → 2. Pago protegido → 3. En desarrollo → 4. Revisión → 5. Finalizado`).
- **`PaymentModal.tsx` & `EscrowStatusBadge.tsx`:** Interfaz comercial limpia centrada exclusivamente en **`USDT`** como método de pago externo (más opción de usar saldo interno de WorkIn únicamente si `walletAvailable > 0`), sin textos de simulación/adapter/escrow ni opciones de QR Simple o Tarjeta. Internamente conserva el identificador `'solana_usdc'` al invocar `process_simulated_escrow_payment` para mantener 100% compatibilidad con el esquema SQL actual.
- **`ClientDashboard.tsx` & `FreelancerDashboard.tsx`:** KPIs en lenguaje cotidiano, checklist de activación para freelancers nuevos (completar perfil → verificar identidad → publicar primer servicio) y etiquetas humanas en proyectos/pedidos.
- **`WalletPage.tsx`:** Saldos claros (`Disponible para retirar`, `En pedidos activos`, `Total ganado`), nuevos retiros únicamente hacia **Billetera USDT (Red Solana)** (usando internamente `method = "solana_usdc"` para cumplir el `CHECK` de `public.withdrawal_requests` sin migración SQL), estados traducidos e `"Historial de transacciones"`.

---

## 4. Preparación Arquitectónica para LUNA (`https://luna.1lumen.dev`) [Solo Referencia — No Implementar Aún]

> [!IMPORTANT]
> **LUNA (`https://luna.1lumen.dev`) está actualmente en construcción.** Ninguno de los planes de ejecución actuales (`01` a `07`) debe integrar, llamar ni adaptar el SDK, endpoints o webhooks de LUNA todavía. Esta sección documenta el contexto del sistema propio del autor para asegurar que las decisiones de UX y pagos actuales (**solo USDT**) sean 100% compatibles cuando llegue el momento de conectarlo.

### 4.1 Resumen del sistema LUNA inspeccionado (`luna.1lumen.dev`)
- **Producto:** Pasarela propia de cobros, bóvedas on-chain y liberación de pagos en **USDT sobre la red Solana** (con `program_id`, `usdt_mint`, `company_vault_pda` / `company_vault_ata`, enlaces de cobro y Solana Blinks que permiten pagar con una wallet compatible sin exigir registro en LUNA; no custodia frases semilla ni llaves privadas).
- **Scopes de API Key documentados:**
  - `charges:write` (Crear y cancelar cobros) y `charges:read` (Consultar y verificar cobros)
  - `release_events:write` (Liberar fondos retenidos de forma inmediata, manual, programada o disparada por sistema externo)
  - `balances:read`, `transactions:read`
  - `beneficiaries:read`, `beneficiaries:write` (gestión y reparto/split hacia beneficiarios)
  - `webhooks:read`, `webhooks:write`
- **Webhooks firmados por HMAC (`whsec_...` / `LUNA_WEBHOOK_SECRET`):**
  - `charge.created`, `charge.funded`, `charge.released`, `charge.expired`, `charge.refunded`, `charge.needs_review`, `withdrawal.requested`, `withdrawal.finalized`.

### 4.2 Encaje futuro previsto con WorkIn (fase posterior, bajo aprobación)
| Evento / Acción en WorkIn | Futuro encaje con LUNA |
|---|---|
| Cliente inicia pago de orden o hito (`PaymentModal`) | Crear cobro vía `charges:write` y mostrar enlace / Solana Blink en USDT. |
| Confirmación on-chain (`charge.funded` webhook HMAC) | Transición automática `esperando_pago → en_progreso` (reemplazando `process_simulated_escrow_payment`). |
| Cliente aprueba entrega o vence plazo de 5 días | Disparo de `release_events:write` → confirmación `charge.released` y acreditación/pago a beneficiario. |
| Disputa / mediación / reembolso | Mapeo directo con `charge.needs_review` y `charge.refunded`. |
| Retiro del profesional (`WalletPage`) | Seguimiento con `withdrawal.requested` y `withdrawal.finalized` hacia la dirección USDT (Solana) del perfil. |
