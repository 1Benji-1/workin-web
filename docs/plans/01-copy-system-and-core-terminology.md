# Plan 01 — Sistema de Lenguaje Humano, Glosario y Terminología Base (`@freelance/core` + i18n)

> **Ola:** 1 (Fundamentos — Paralelizable con Plan 02)
> **Prioridad:** P0 (Crítica)

---

## 1. Objetivo
Establecer la fuente única de verdad de textos comerciales y humanos de **WorkIn** en español e inglés, eliminando toda jerga técnica/financiera incomprensible (`Escrow`, `Custodia Escrow`, `KYC`, `Anti-Evasión`, `Pre-Escrow`, `Ledger`, enums crudos en `snake_case`) en `index.html`, `translations.ts` y las cadenas visibles de `@freelance/core`, **sin alterar ninguna firma de función, tipo ni cálculo matemático**.

---

## 2. Contexto necesario
- **WorkIn** es un marketplace freelance híbrido (Servicios Fijos + Proyectos Abiertos) con comisión dividida `5%` cliente + `5%` freelancer, multimoneda `BOB`/`USD` e idiomas `es`/`en`.
- Los usuarios finales (clientes y freelancers en Bolivia y LATAM) no entienden qué es `"Escrow"` ni `"KYC"`, pero sí entienden **"Tu pago está seguro hasta que apruebes el trabajo"** e **"Identidad verificada"**.
- La arquitectura interna (tablas Postgres `escrow_holds`, columna `kyc_status`, RPCs y nombres de funciones TypeScript) **debe permanecer intacta**; solo cambian los textos mostrados a personas y se agregan helpers puros para formatear estados que hoy se muestran como enums crudos (`open`, `pending`, `banco_bolivia`).
- Leer previamente `docs/MARKETPLACE_ARCHITECTURE.md` (sección 1: Glosario Canónico).

---

## 3. Estado actual
- `apps/web/index.html` línea 6 tiene `<title>WorkIn — Freelance Marketplace con Escrow Protegido</title>` y carece de `<meta name="description">`.
- `apps/web/src/shared/i18n/translations.ts` repite `"Escrow"` y `"KYC"` en `brand`, `sidebar`, `admin`, `notifications` y `common` (tanto en `es` como en `en`).
- `packages/core/src/index.ts` contiene textos con jerga visibles en toda la UI:
  - `getOrderStatusMeta()` (líneas 321–380): `"Esperando Pago en Escrow"`, `"Listo para generar el depósito en Escrow"`, `"Fondos protegidos en Escrow"`, `"depósito del cliente en custodia segura"`.
  - `detectAndSanitizeEvasion()` (líneas 741–767): `"[correo protegido hasta activar Escrow]"`, `"[teléfono protegido hasta activar Escrow]"`.
  - `getNotificationVisualConfig()` (líneas 870–924): `label: "Pago Escrow"`.
  - No existen helpers puros para traducir `OpenProjectStatus`, `WithdrawalStatus` ni `WithdrawalMethod`, lo que provoca que `ClientDashboard`, `ProjectDetailPage` y `WalletPage` muestren enums crudos.

---

## 4. Resultado esperado
- El título de la página y el diccionario central `translations.ts` (ES/EN) comunican confianza y pago protegido sin usar `"Escrow"` ni `"KYC"` en vistas públicas ni de cliente/freelancer.
- `packages/core/src/index.ts` devuelve descripciones claras y humanas para estados de orden, sanitización de chat, notificaciones, proyectos abiertos, estados de retiro y métodos de desembolso.
- Cualquier plan posterior (Planes 03–07) puede consumir estas traducciones y helpers puros sin duplicar diccionarios.

---

## 5. Archivos que deben crearse o modificarse
- **Modificar:** `apps/web/index.html`
- **Modificar:** `apps/web/src/shared/i18n/translations.ts`
- **Modificar:** `packages/core/src/index.ts`

*(No crear ni modificar ningún otro archivo fuera de esta lista).*

---

## 6. Instrucciones técnicas detalladas

### 6.1 `apps/web/index.html`
1. Reemplazar el `<title>` en la línea 6 por:
   ```html
   <title>WorkIn — Servicios Freelance Verificados con Pago Protegido</title>
   ```
2. Agregar debajo del `<meta name="viewport">`:
   ```html
   <meta
     name="description"
     content="Encuentra profesionales digitales verificados en Bolivia y LATAM. Contrata servicios o publica proyectos con pago protegido en USDT."
   />
   ```

### 6.2 `apps/web/src/shared/i18n/translations.ts`
1. Mantener la estructura de claves existente (`brand`, `nav`, `sidebar`, `admin`, `notifications`, `common`) para no romper ningún consumidor actual (`t.brand.escrowBadge`, `t.common.kycPending`, etc. conservan el nombre de propiedad TypeScript).
2. Reemplazar los valores en `es` y `en` siguiendo el glosario:
   - `brand.tagline`: `"Talento digital verificado con pago 100% protegido"` / `"Verified digital talent with protected payments"`
   - `brand.escrowBadge`: `"Tu pago está seguro hasta que apruebes el trabajo"` / `"Your payment is protected until you approve the work"`
   - `nav.explore`: `"Explorar servicios"` / `"Explore services"`
   - `nav.projects`: `"Encargos abiertos"` / `"Open projects"`
   - `nav.searchPlaceholder`: `"¿Qué servicio necesitas hoy? Ej: diseño web, logo..."` / `"What service do you need? e.g. web design, logo..."`
   - `sidebar.orders`: `"Pedidos"` / `"Orders"`
   - `sidebar.projects`: `"Encargos abiertos"` / `"Open projects"`
   - `sidebar.wallet`: `"Mi Billetera"` / `"My Wallet"`
   - `sidebar.profile`: `"Perfil e identidad"` / `"Profile & verification"`
   - `admin.subtitle`: `"Verificación de identidad, mediación de disputas, pagos y configuración de plataforma."` / `"Identity verification, dispute mediation, payments and platform configuration."`
   - `admin.kyc`: `"Verificación de identidad"` / `"Identity verification"`
   - `admin.payments`: `"Pagos y retiros"` / `"Payments & withdrawals"`
   - `notifications.emptyDesc`: `"Te avisaremos aquí cuando haya novedades en tus pedidos, pagos o mensajes."` / `"You'll see updates here about your orders, payments, and messages."`
   - `common.verified`: `"Identidad verificada"` / `"Verified"`
   - `common.kycPending`: `"Verificación en revisión"` / `"Verification pending"`
   - `common.kycRequired`: `"Verifica tu identidad"` / `"Verify your identity"`
   - `common.escrowProtected`: `"Pago Protegido"` / `"Protected Payment"`
   - `common.protectionFee`: `"Garantía de Pago Seguro (5%)"` / `"Buyer Protection Guarantee (5%)"`
   - `common.serviceFee`: `"Comisión de servicio (5%)"` / `"Service fee (5%)"`
3. Añadir bajo `nav` claves opcionales útiles para Plan 03 (`postProject`, `publishService`, `messages`, `favorites`, `allCategories`) manteniendo `as const` y `TranslationDictionary`.

### 6.3 `packages/core/src/index.ts`
1. **Conservar intactas** todas las firmas, nombres de tipos, constantes numéricas (`0.05`, `0.1`, `6.96`, `20`, `5`) y lógica matemática.
2. En `getOrderStatusMeta(status: OrderStatus)` (líneas 321–380), actualizar las cadenas visibles:
   - `pendiente_acuerdo`: `label: "En acuerdo"`, `description: "El cliente envió su solicitud. Ambas partes están definiendo alcance y precio."`
   - `acordado`: `label: "Acordado"`, `description: "Alcance confirmado. Listo para habilitar el pago protegido."`
   - `esperando_pago`: `label: "Pendiente de pago"`, `description: "Propuesta aceptada. Esperando el pago del cliente para iniciar el trabajo."`
   - `en_progreso`: `label: "En desarrollo"`, `description: "Pago asegurado por WorkIn. El profesional está trabajando en tu pedido."`
   - `entregado`: `label: "Entregado"`, `description: "El profesional envió la entrega. Revísala para aprobar o pedir ajustes (se aprueba automáticamente en 5 días)."`
   - `aprobado`: `label: "Aprobado"`, `description: "Entrega aprobada y pago acreditado en la billetera del profesional."`
   - `en_disputa`: `label: "En mediación"`, `description: "El pago está en pausa mientras el equipo de Soporte WorkIn revisa el caso."`
   - `cerrado`: `label: "Finalizado"`, `description: "Pedido completado y archivado."`
3. En `detectAndSanitizeEvasion(content: string)` (líneas 741–767):
   - Reemplazar `"[correo protegido hasta activar Escrow]"` → `"[correo oculto hasta confirmar el pedido]"`
   - Reemplazar `"[contacto externo protegido]"` → `"[contacto externo oculto por seguridad]"`
   - Reemplazar `"[pago fuera de WorkIn bloqueado]"` → `"[pago externo no permitido — usa Pago Protegido]"`
   - Reemplazar `"[teléfono protegido hasta activar Escrow]"` → `"[teléfono oculto hasta confirmar el pedido]"`
4. En `getNotificationVisualConfig(type: string)` (línea 877):
   - Cambiar `case "order_escrow_funded"` → `label: "Pago confirmado"`.
5. Exportar 3 nuevos helpers puros (tipados con `@freelance/types`, sin romper nada):
   - `getOpenProjectStatusLabel(status: OpenProjectStatus | string): string`:
     - `open` → `"Abierto"`, `in_progress` → `"En curso"`, `closed` → `"Cerrado"`, `cancelled` → `"Cancelado"`, `moderated_hidden` → `"Oculto por moderación"`.
   - `getWithdrawalStatusLabel(status: WithdrawalStatus | string): string`:
     - `pending` → `"En proceso"`, `approved` → `"Aprobado"`, `completed` → `"Completado"`, `rejected` → `"Rechazado"`.
   - `getWithdrawalMethodLabel(method: WithdrawalMethod | string): string`:
     - `solana_usdc` → `"Billetera USDT (Red Solana)"` *(único método activo para nuevos retiros por ahora)*, `banco_bolivia` → `"Transferencia bancaria (histórico)"`, `qr_simple` → `"QR Simple (histórico)"`.
   - `getServiceTierLabel(tier: "basico" | "estandar" | "premium" | string): string`:
     - `basico` → `"Básico"`, `estandar` → `"Estándar"`, `premium` → `"Premium"`.

---

## 7. Componentes afectados
Consumidores indirectos (se benefician automáticamente al compilar):
- `HomePage`, `Navbar`, `DashboardLayout`, `ClientDashboard`, `FreelancerDashboard`, `OrdersListPage`, `OrderDetailPage`, `OrderStatusTimeline`, `NotificationBell`, `NotificationsPage`, `ChatWindow`, `WalletPage`.

---

## 8. Restricciones
- **NO** renombrar propiedades de `translations` (`escrowBadge`, `kycPending`, etc.) ni funciones/tipos de `@freelance/core` (`canClientPayEscrow`, `calculateSplitFees`, `EscrowBreakdown`, etc.).
- **NO** modificar tasas ni reglas de cálculo financiero (`5% + 5%`, `DEFAULT_AUTO_APPROVE_DAYS = 5`, `DEFAULT_REVIEW_REVEAL_DAYS = 7`).
- **NO** modificar archivos fuera de los 3 listados en la Sección 5.

---

## 9. Dependencias
- **Depende de:** Ningún plan previo (Ola 1).
- **Bloquea a:** Plan 03, Plan 06, Plan 07 (que consumen los nuevos textos de `translations.ts` y los helpers de `@freelance/core`).

---

## 10. Pruebas necesarias
1. Ejecutar `pnpm build` para comprobar compilación de `@freelance/core` y `apps/web` sin errores de TypeScript.
2. Ejecutar `pnpm lint` en `apps/web` y `packages/core`.
3. Ejecutar verificación de cadenas:
   ```bash
   grep -inE "escrow|kyc" apps/web/index.html apps/web/src/shared/i18n/translations.ts
   ```
   *(Solo deben aparecer en nombres de propiedades de objeto TypeScript, nunca en valores de texto entre comillas).*

---

## 11. Criterios de aceptación
- `apps/web/index.html` tiene título y metadescripción comerciales sin `"Escrow"`.
- `translations.ts` no contiene `"Escrow"` ni `"KYC"` en ningún valor traducido (`es` o `en`).
- `getOrderStatusMeta`, `detectAndSanitizeEvasion` y `getNotificationVisualConfig` en `packages/core/src/index.ts` devuelven exclusivamente lenguaje humano sin `"Escrow"`.
- Los helpers `getOpenProjectStatusLabel`, `getWithdrawalStatusLabel`, `getWithdrawalMethodLabel` y `getServiceTierLabel` están exportados y tipados en `@freelance/core`.
- `pnpm build` termina con código `0`.

---

## 12. Definición de tarea completada
Los 3 archivos modificados compilan sin errores (`pnpm build` y `pnpm lint` en verde), las pruebas de `grep` confirman cero jerga en valores visibles de `index.html`, `translations.ts` y `packages/core/src/index.ts`, y no se alteró ningún archivo fuera del alcance.
