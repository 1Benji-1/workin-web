# Plan 07 — Paneles Privados, Billetera, Perfil, Autenticación, Disputas, Backoffice y QA Integral

> **Ola:** 4 (Cierre, Área Privada y Verificación Final)
> **Prioridad:** P2 (Cierre obligatorio de coherencia y calidad)

---

## 1. Objetivo
Completar la coherencia funcional y de lenguaje en toda el área privada (Panel Cliente, Panel Freelancer, Billetera, Perfil e Identidad, Favoritos, Notificaciones, Auth, Disputas, Reseñas y Backoffice) y ejecutar la **verificación integral de cierre** de toda la reestructuración del marketplace (`grep` anti-jerga, `pnpm build`, `pnpm lint`, pruebas SQL RLS/Escrow, responsive desktop/móvil y `graphify update .`).

---

## 2. Contexto necesario
- Plan 01 incorporó `getOpenProjectStatusLabel`, `getWithdrawalStatusLabel` y `getWithdrawalMethodLabel` en `@freelance/core`.
- Los Planes 03, 04, 05 y 06 ya renovaron la navegación global, el Home, el Catálogo, el Detalle/Paquetes, el Perfil Público y el flujo de Pedidos/Pagos/Chat.
- Quedan por depurar y mejorar las vistas privadas, pantallas de acceso (`auth/`), disputas y backoffice, además de certificar que **en toda la aplicación orientada al usuario final no quede ningún texto de código ni jerga técnica residual**.

---

## 3. Estado actual
- `ClientDashboard.tsx`: línea 139 imprime `{proj.status}` crudo (`open`, `in_progress`); líneas 47, 66 y 159 usan `"Escrow"` y `"Fondos en Custodia Escrow"`.
- `FreelancerDashboard.tsx`: carece de checklist de activación guiada para freelancers nuevos; repite `"KYC Obligatorio"`, `"Verificado KYC"`, `"Ver Estado KYC"` y `"En Custodia Escrow (Neto)"`.
- `WalletPage.tsx`: líneas 248 y 251 imprimen `{wd.status}` (`pending`, `completed`) y `{wd.method}` (`banco_bolivia`, `qr_simple`) crudos; usa `"Retención Escrow"`, `"Liberación Escrow"`, `"En Escrow"`, `"Libro de Movimientos (Ledger)"` y `"SuperAdmin la procesará"`.
- `ProfilePage.tsx`, `KycVerificationCard.tsx`, `FavoritesPage.tsx`, `NotificationsPage.tsx`: repiten `"Verificación KYC"`, `"✓ KYC"`, `"pagos en escrow"`, `"órdenes con Escrow"`.
- `LoginPage.tsx`, `RoleSelectionPage.tsx`, `ClientRegisterForm.tsx`, `FreelancerRegisterForm.tsx`: presentan `"Escrow"` y `"KYC"` desde el primer contacto del registro.
- `DisputeModal.tsx`, `DisputeResolutionModal.tsx`, `DisputeThread.tsx`, `DisputesQueuePage.tsx`, `ReviewFormModal.tsx`: usan `"Congelamiento inmediato del Escrow"`, `"Protección Escrow"`, `"Publicación bilateral justa"`.
- `admin/*.tsx`: pueden mantener claridad operativa de soporte, pero deben alinear etiquetas con la nueva terminología del producto (`Verificación de identidad`, `Pagos protegidos y retiros`, `Mediación de disputas`).

---

## 4. Resultado esperado
- El **Panel del Cliente** y el **Panel del Freelancer** presentan métricas claras, acciones inmediatas y checklist de activación profesional sin jerga ni enums crudos.
- **Mi Billetera** muestra saldos, retiros y movimientos con etiquetas humanas legibles (`En pedidos activos`, `Historial de transacciones`, `Transferencia bancaria (Bolivia)`, `En proceso`).
- Todo el flujo de registro/login, perfil, verificación de identidad, favoritos, notificaciones, disputas y reseñas mantiene un tono unificado, humano y confiable.
- La auditoría final de compilación, linter, pruebas SQL, responsive y cero-jerga pasa al 100% y el grafo Graphify queda actualizado.

---

## 5. Archivos que deben crearse o modificarse
- **Modificar (Área Privada):**
  - `apps/web/src/features/client-panel/ClientDashboard.tsx`
  - `apps/web/src/features/freelancer-panel/FreelancerDashboard.tsx`
  - `apps/web/src/features/wallet/WalletPage.tsx`
  - `apps/web/src/features/profile/ProfilePage.tsx`
  - `apps/web/src/features/profile/ProfileForm.tsx`
  - `apps/web/src/features/profile/KycVerificationCard.tsx`
  - `apps/web/src/features/favorites/FavoritesPage.tsx`
  - `apps/web/src/features/notifications/NotificationsPage.tsx`
- **Modificar (Auth, Disputas y Reseñas):**
  - `apps/web/src/features/auth/LoginPage.tsx`
  - `apps/web/src/features/auth/RoleSelectionPage.tsx`
  - `apps/web/src/features/auth/ClientRegisterForm.tsx`
  - `apps/web/src/features/auth/FreelancerRegisterForm.tsx`
  - `apps/web/src/features/disputes/DisputeModal.tsx`
  - `apps/web/src/features/disputes/DisputeResolutionModal.tsx`
  - `apps/web/src/features/disputes/DisputeThread.tsx`
  - `apps/web/src/features/disputes/DisputesQueuePage.tsx`
  - `apps/web/src/features/reviews/ReviewFormModal.tsx`
- **Modificar (Backoffice coherente):**
  - `apps/web/src/features/admin/AdminLayout.tsx`
  - `apps/web/src/features/admin/AdminDashboard.tsx`
  - `apps/web/src/features/admin/PaymentsOverview.tsx`
  - `apps/web/src/features/admin/DisputesQueue.tsx`
  - `apps/web/src/features/admin/DisputeMediationModal.tsx`
  - `apps/web/src/features/admin/KycApprovalQueue.tsx`
  - `apps/web/src/features/admin/ContentModerationPage.tsx`
  - `apps/web/src/features/admin/PlatformSettingsPage.tsx`
  - `apps/web/src/features/admin/UserManagement.tsx`

---

## 6. Instrucciones técnicas detalladas

### 6.1 `ClientDashboard.tsx` y `FreelancerDashboard.tsx`
1. **`ClientDashboard.tsx`:**
   - Subtítulo: `"Bienvenido, {nombre}. Gestiona tus proyectos, pedidos y pagos protegidos."`
   - StatCard 1: `"Pagos resguardados"` (en lugar de `"Fondos en Custodia Escrow"`).
   - StatCard 3 subtítulo: `"Esperando tu aprobación (5 días)"`.
   - En lista `myProjects` (línea 139): reemplazar `{proj.status}` por `{getOpenProjectStatusLabel(proj.status)}` importado de `@freelance/core`.
   - Descripción de contrataciones: `"Seguimiento en tiempo real de tus pedidos con pago protegido"`.
2. **`FreelancerDashboard.tsx`:**
   - Banner de verificación: reemplazar `"KYC Obligatorio"` / `"KYC en Revisión"` / `"Verificado KYC"` / `"Ver Estado KYC"` por `"Verificación de identidad requerida"` / `"Verificación en revisión"` / `"Identidad verificada"` / `"Ver estado →"`.
   - Añadir un bloque compacto de **Checklist de Primeros Pasos** (visible solo mientras le falte alguno de los 3 hitos: 1. Completar perfil profesional `headline` + `skills`, 2. Verificar identidad `isKycApproved`, 3. Publicar primer servicio `myServices.length > 0`) con enlace directo a cada acción.
   - StatCard 1: `"Por cobrar en pedidos activos"` (en lugar de `"En Custodia Escrow (Neto)"`).
   - StatCard 2: `"Saldo disponible para retirar"`.

### 6.2 `WalletPage.tsx`
1. Actualizar `TX_TYPE_LABELS`:
   - `escrow_hold`: `"Pago resguardado"`
   - `escrow_release`: `"Pago liberado a tu billetera"`
   - `escrow_refund_wallet` / `refund_credit`: `"Reembolso acreditado en billetera"`
   - `escrow_refund_external`: `"Reembolso a método original"`
   - `wallet_payment` / `order_payment_debit`: `"Pago de pedido con saldo"`
   - `withdrawal_request`: `"Solicitud de retiro"`
   - `withdrawal_completed`: `"Retiro completado"`
   - `withdrawal_rejected` / `withdrawal_rejected_refund`: `"Devolución por retiro rechazado"`
2. Reemplazar `{wd.status}` y `{wd.method}` (líneas 248 y 251) por `getWithdrawalStatusLabel(wd.status)` y `getWithdrawalMethodLabel(wd.method)` de `@freelance/core`.
3. **Retiros únicamente en USDT por ahora (sin tocar SQL):**
   - Fijar `withdrawMethod` siempre en `"solana_usdc"` (valor válido en el `CHECK` de `public.withdrawal_requests`) tanto en el estado inicial como en `openWithdrawFor`.
   - En el modal de retiro, **eliminar el `<select>` de Banco Bolivia / QR Simple** y mostrar un indicador fijo y claro: **`💵 Retiro directo en USDT (Red Solana)`**, pidiendo únicamente la dirección de billetera Solana (`solanaAddress`, prellenada desde `profile?.solanaWalletAddress`).
   - En la descripción de `Solicitudes de Retiro`: cambiar `"hacia Banco Bolivia, QR Simple o Solana USDC"` por **`"Retiros directos hacia tu billetera USDT (Red Solana)"`**.
   - *(Nota: no integrar todavía los webhooks/API de LUNA `luna.1lumen.dev`; el retiro sigue usando `requestWalletWithdrawal`).*
4. Actualizar textos visibles:
   - Subtítulo: `"Tus saldos, dinero en pedidos activos, historial de transacciones y retiros en USDT."`
   - Tarjeta: `"En pedidos activos"` (en lugar de `"En Escrow"`).
   - Tarjeta de historial: título `"Historial de transacciones"` (en lugar de `"Libro de Movimientos (Ledger)"`), descripción `"Registro de tus cobros liberados, reembolsos, pagos con saldo y retiros"`.
   - Mensaje de éxito al retirar: `"Solicitud de retiro por {monto} enviada. Nuestro equipo de pagos la procesará a la brevedad."` (eliminar `"SuperAdmin"`).

### 6.3 `ProfilePage.tsx`, `ProfileForm.tsx`, `KycVerificationCard.tsx`, `FavoritesPage.tsx`, `NotificationsPage.tsx`
1. `ProfilePage.tsx`: mantener el query param `?tab=kyc` intacto para no romper enlaces existentes, pero cambiar la etiqueta visible de la pestaña y badges a `"Verificación de identidad"`, `"✓ Identidad verificada"`, `"En revisión"`, `"Con observaciones"`, `"Pendiente"`. Reemplazar `"cobrar mediante Escrow"` y `"contratar talento con Escrow"` por `"cobrar con pago protegido"` y `"contratar con pago protegido"`.
2. `ProfileForm.tsx`: actualizar la etiqueta y texto de ayuda del campo `solanaWalletAddress` para mostrar **`"Dirección de billetera para recibir USDT (Red Solana)"`** (en lugar de mencionar `"USDC"`).
3. `KycVerificationCard.tsx`: eliminar `"KYC"` y `"Escrow"` en todos los títulos, párrafos y botones (ES y EN) → `"Verifica tu identidad como profesional"`, `"Enviar documentos para verificación"`, `"Identidad verificada"`, `"recibir pagos protegidos"`.
4. `FavoritesPage.tsx`: reemplazar `<Badge>✓ KYC</Badge>` por `<Badge variant="emerald" size="sm">✓ Verificado</Badge>`.
5. `NotificationsPage.tsx`: subtítulo `"Historial en tiempo real de tus pedidos, pagos protegidos, entregas y mensajes."`

### 6.4 Pantallas de Acceso (`auth/`), Disputas (`disputes/`) y Reseñas (`reviews/`)
1. `LoginPage.tsx`, `RoleSelectionPage.tsx`, `ClientRegisterForm.tsx`, `FreelancerRegisterForm.tsx`:
   - Reemplazar toda mención a `"Escrow"`, `"KYC"`, `"QR Bolivia"`, `"Tarjeta"` y `"Solana USDC"` (ES y EN) por **`"Pago Protegido en USDT"`**, **`"Tu dinero está seguro hasta aprobar la entrega"`** y **`"Verificación de identidad"`**.
   - En `RoleSelectionPage.tsx`: actualizar los bullets de pagos/retiros a `"Pagos protegidos en USDT"` (Cliente) y `"Retiros directos a tu billetera USDT"` (Freelancer).
   - En `FreelancerRegisterForm.tsx:221`: botón `"Continuar a verificación de identidad →"`.
2. `DisputeModal.tsx`, `DisputeResolutionModal.tsx`, `DisputeThread.tsx`, `DisputesQueuePage.tsx`:
   - Reemplazar `"Congelamiento inmediato del Escrow"`, `"Total Escrow congelado"`, `"Protección Escrow"` y `"fondos Escrow"` por `"Pausa inmediata del pago"`, `"Total resguardado"`, `"Garantía de Pago Seguro"` y `"pagos en mediación"`.
3. `ReviewFormModal.tsx`:
   - `"Publicación bilateral justa:"` → `"Valoración transparente:"` (explicando en palabras simples que se publica cuando ambos califican o tras 7 días).

### 6.5 Backoffice (`apps/web/src/features/admin/*.tsx`)
1. Alinear navegación y cabeceras en `AdminLayout`, `AdminDashboard`, `PaymentsOverview`, `DisputesQueue`, `DisputeMediationModal`, `KycApprovalQueue`, `ContentModerationPage`, `PlatformSettingsPage` y `UserManagement`:
   - `"Cola KYC"` → `"Verificación de identidad"`
   - `"Escrow & Retiros"` / `"Escrow Holds"` → `"Pagos Protegidos y Retiros"` / `"Pagos resguardados"`
   - `"Monto en Escrow"` / `"Total Escrow"` → `"Monto resguardado"`
   - `"Reseñas Bilaterales"` → `"Valoraciones mutuas"`
   - Mantener los filtros internos, cálculos de `calculateDisputeSplitV3` y permisos `SupportGuard` / `SuperAdminGuard` 100% intactos.

### 6.6 QA Final y Mantenimiento del Grafo (Obligatorio al cierre de toda la implementación)
1. Ejecutar barrido global anti-jerga sobre todas las vistas de usuario final:
   ```bash
   grep -rn -i -E "pasarela simulada|arquitectura adapter|stripe adapter|web3 rail|simulado generado|\bescrow\b|\bkyc\b" apps/web/src/features/ apps/web/src/shared/ apps/web/index.html | grep -v -E "import |from |interface |type |const |let |function |export |//|\*|id:|tab=|kycStatus|isKycApproved|kyc_status|escrowHold|hasActiveEscrow|depositEscrow|order_escrow|escrow_hold|escrow_release|escrowBalance|escrowFromOrders|escrowHeld|escrowBadge|escrowProtected|kycPending|kycRequired|uploadKyc|KycVerification|KycApproval|EscrowStatusBadge|submitFreelancerKyc|getMyKyc|getKyc|reviewFreelancerKyc|getEscrow|processSimulatedEscrow|releaseEscrow"
   ```
   Revisar y corregir cualquier cadena visible remanente.
2. Ejecutar compilación y linter completos del monorepo:
   ```bash
   pnpm build
   pnpm lint
   ```
3. Ejecutar las dos suites SQL de seguridad y pagos para certificar cero regresiones:
   ```bash
   docker exec -i supabase_db_workin-web psql -U postgres -d postgres < supabase/tests/rls_audit_test.sql
   docker exec -i supabase_db_workin-web psql -U postgres -d postgres < supabase/tests/escrow_stress_test.sql
   ```
4. Actualizar el grafo de conocimiento y `AGENTS.md`:
   ```bash
   graphify update .
   ```

---

## 7. Componentes afectados
- Paneles cliente/freelancer, billetera, perfil, verificación de identidad, favoritos, notificaciones, autenticación, disputas, reseñas y backoffice administrativo.

---

## 8. Restricciones
- **NO** modificar rutas URL (`/profile?tab=kyc`, `/admin/kyc`, `/admin/payments`, `/wallet`, etc.) ni guards de seguridad.
- **NO** alterar las fórmulas de resolución de disputas ni los RPCs de retiros.
- **NO** editar archivos asignados a Planes 01–06 salvo corregir algún bug menor detectado durante el QA final (y documentarlo).

---

## 9. Dependencias
- **Depende de:** Plan 01 (`getOpenProjectStatusLabel`, `getWithdrawalStatusLabel`, `getWithdrawalMethodLabel`). Para el bloque de QA Final (sección 6.6), depende de la finalización de los Planes 01–06.

---

## 10. Pruebas necesarias
1. `pnpm build` (código de salida `0`).
2. `pnpm lint` (código de salida `0`).
3. Suites SQL `rls_audit_test.sql` y `escrow_stress_test.sql` pasando al 100%.
4. Revisión visual y funcional en escritorio (`1440px`) y móvil (`390px`) de: `/`, `/categories`, `/services/:id`, `/freelancers/:id`, `/projects`, `/orders`, `/wallet`, `/profile`, `/client/dashboard`, `/freelancer/dashboard`, `/login`, `/register` y `/admin`.
5. `graphify update .` completado sin errores.

---

## 11. Criterios de aceptación
- Cero enums crudos (`open`, `pending`, `banco_bolivia`, `pendiente_acuerdo`, etc.) visibles en toda la UI.
- Cero menciones visibles a `"Escrow"`, `"KYC"`, `"Adapter"`, `"Web3 Rail"` o `"Pasarela Simulada"` en toda la experiencia de cliente y freelancer.
- `FreelancerDashboard` muestra el checklist guiado de activación cuando corresponda.
- `pnpm build`, `pnpm lint` y las suites SQL de RLS y Escrow pasan en verde.
- `graphify-out/` y `AGENTS.md` quedan actualizados al cierre.

---

## 12. Definición de tarea completada
Todos los archivos de la Sección 5 actualizados, auditoría anti-jerga limpia, compilación, linter y pruebas SQL en verde, verificación responsive desktop + móvil completada y grafo Graphify + `AGENTS.md` actualizados.
