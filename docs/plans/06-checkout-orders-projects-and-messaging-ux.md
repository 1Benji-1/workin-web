# Plan 06 — Flujo de Contratación, Pedidos, Pagos Seguros, Proyectos Abiertos y Mensajería

> **Ola:** 3 (Marketplace y Conversión — 100% Paralelizable con Planes 04 y 05)
> **Prioridad:** P1 (Alta)

---

## 1. Objetivo
Pulir todo el núcleo transaccional de **WorkIn** (contratación de servicio, gestión de pedidos, modal de pago, estado de protección, proyectos abiertos y chat con propuestas) para que sea claro, fluido y 100% comercial:
1. Soportar paquetes seleccionados (`?package=<id>`) y stepper visual de 3 pasos en `OrderRequestPage.tsx`.
2. Añadir filtros rápidos por estado en `OrdersListPage.tsx`.
3. **Eliminar por completo** enums crudos en `snake_case` (`OrderStatusTimeline.tsx`, `ProjectDetailPage.tsx`) y notas técnicas de desarrollo (`"Pasarela Simulada — Arquitectura Adapter"`, `"Stripe Adapter"`, `"Web3 Rail"`, `"QR Simple Simulado Generado"`, `"Escrow"`, `"Pre-Escrow"`, `"Anti-Evasión"`, `"KYC"`) en todos los flujos de pago, pedidos, proyectos y chat.

---

## 2. Contexto necesario
- Todas las RPCs de pago, propuestas, hitos y entregas en Supabase (`process_simulated_escrow_payment`, `activate_order_payment`, `release_escrow_payment`, `accept_chat_proposal`, `accept_project_proposal`, `submit_order_delivery`, `request_order_revision`) siguen ejecutándose exactamente igual; **no se toca ninguna firma ni RPC**.
- Plan 01 ya actualizó `getOrderStatusMeta`, `detectAndSanitizeEvasion` y exportó `getOpenProjectStatusLabel` y `getServiceTierLabel` en `@freelance/core`.
- Plan 05 enlaza desde `ServiceDetail` hacia `/services/:id/order?package=<packageId>`.

---

## 3. Estado actual
- `OrderRequestPage.tsx`: ignora `?package=`, no pasa `packageId` ni `revisionsIncluded` a `createOrder`, carece de indicador de pasos y muestra `"Contratación Protegida por Escrow"`, `"depósito en Escrow"`, `"Total con +5% Escrow"`.
- `OrderStatusTimeline.tsx`: línea 36 imprime `{status}` crudo (`pendiente_acuerdo`, `esperando_pago`, `en_progreso`) y el paso 2 dice `"2. Pago en Escrow — Fondos en Custodia"`.
- `OrdersListPage.tsx`: solo filtra por rol (`Todos / Como Cliente / Como Freelancer`), sin filtro por estado del pedido.
- `PaymentModal.tsx`: expone texto de código/desarrollo al comprador: `"Método de Pago (Pasarela Simulada — Arquitectura Adapter)"`, `"Tarjeta Internacional (Stripe Adapter)"`, `"Solana Pay / USDC (Web3 Rail)"`, `"QR Simple Simulado Generado"`, `"para simular la conciliación bancaria"`, `"Dirección Escrow Solana (Simulada)"`, `"Depositar ... en Escrow"`.
- `EscrowStatusBadge.tsx`, `SetFinalPricePanel.tsx`, `OrderDetailPage.tsx`: repiten `"Escrow"`, `"Custodia Activa"`, `"Escrow Liquidado"`, `"Reseñas Bilaterales"`, `"Activar Escrow"`.
- `OpenProjectsPage.tsx`, `CreateProjectPage.tsx`, `ProjectDetailPage.tsx`: repiten `"KYC"`, `"✓ KYC"`, `"Escrow"` y en `ProjectDetailPage.tsx:190` se imprime `project.status` crudo si no es `"open"`.
- `MessagesPage.tsx`, `ChatWindow.tsx`, `ChatProposalModal.tsx`: muestran `"Protección Anti-Evasión"`, `"antes de activar el Escrow"`, `"Aceptar y Pasar a Escrow"`, `"Mensaje sanitizado por protección anti-evasión (pre-Escrow)"`.

---

## 4. Resultado esperado
- El comprador que llega desde un servicio ve un flujo lineal y tranquilizador (`1. Detalles del pedido → 2. Pago protegido → 3. Entrega y aprobación`) con el paquete elegido preseleccionado.
- En el modal de pago y en la página del pedido no existe ni una sola palabra técnica de arquitectura (`Adapter`, `Web3 Rail`, `Simulado`, `Escrow`) ni enums crudos; el cliente entiende con claridad que **su pago está protegido hasta aprobar la entrega**.
- Los pedidos, proyectos y chat usan lenguaje cotidiano, profesional y coherente.

---

## 5. Archivos que deben crearse o modificarse
- **Modificar:** `apps/web/src/features/orders/OrderRequestPage.tsx`
- **Modificar:** `apps/web/src/features/orders/OrderDetailPage.tsx`
- **Modificar:** `apps/web/src/features/orders/OrdersListPage.tsx`
- **Modificar:** `apps/web/src/features/orders/OrderStatusTimeline.tsx`
- **Modificar:** `apps/web/src/features/orders/SetFinalPricePanel.tsx`
- **Modificar:** `apps/web/src/features/payments/PaymentModal.tsx`
- **Modificar:** `apps/web/src/features/payments/EscrowStatusBadge.tsx`
- **Modificar:** `apps/web/src/features/projects/OpenProjectsPage.tsx`
- **Modificar:** `apps/web/src/features/projects/CreateProjectPage.tsx`
- **Modificar:** `apps/web/src/features/projects/ProjectDetailPage.tsx`
- **Modificar:** `apps/web/src/features/messaging/MessagesPage.tsx`
- **Modificar:** `apps/web/src/features/messaging/ChatWindow.tsx`
- **Modificar:** `apps/web/src/features/messaging/ChatProposalModal.tsx`

---

## 6. Instrucciones técnicas detalladas

### 6.1 `apps/web/src/features/orders/OrderRequestPage.tsx`
1. Añadir `useSearchParams()` para leer `packageIdParam = searchParams.get("package")`.
2. Extender `RequestedService` con `packages?: Array<{ id: string; tier: "basico" | "estandar" | "premium"; title: string; description: string; price: number; delivery_days: number; revisions: number }> | null`.
3. Si `service.packages?.length > 0`, permitir elegir/cambiar paquete en un selector compacto arriba del resumen, inicializándolo con el paquete que coincida con `packageIdParam` (o el primero ordenado `basico → estandar → premium`). Al cambiar paquete, actualizar `deliveryDays` y el resumen de precio/revisiones.
4. Al llamar `createOrder(supabase, {...})`: enviar `packageId: selectedPackage?.id`, `revisionsIncluded: selectedPackage?.revisions ?? 2`, `subtotal: effectivePrice`.
5. Incorporar un **Stepper visual de 3 pasos** en la cabecera:
   - `1. Detalles del pedido` *(activo)* → `2. Pago protegido` → `3. Entrega y aprobación`.
6. Limpiar textos:
   - `"Contratación Protegida por Escrow"` → `"Contratación con Pago Protegido"`
   - `"habilitar tu depósito en Escrow"` → `"habilitar tu pago seguro"`
   - `"Total con +5% Escrow:"` → `"Total con Garantía de Pago Seguro (+5%):"`
   - `"antes de liberar el Escrow"` → `"antes de aprobar la entrega y liberar tu pago"`.

### 6.2 `apps/web/src/features/orders/OrderStatusTimeline.tsx`
1. **Eliminar el `<Badge>{status}</Badge>`** de las líneas 35–37 (ya que imprimía `pendiente_acuerdo`, `esperando_pago`, `en_progreso` en `snake_case`). Mostrar únicamente `<Badge variant={meta.badgeVariant} size="sm">{meta.label}</Badge>`.
2. Actualizar `STEPS`:
   - `1. Acuerdo` (`Alcance y precio`)
   - `2. Pago protegido` (`Dinero resguardado`)
   - `3. En desarrollo` (`Trabajo en curso`)
   - `4. Revisión` (`Entrega recibida`)
   - `5. Finalizado` (`Pago liberado`)
3. En el banner de `isDispute`: `"Pedido en mediación: Tu pago permanece resguardado mientras el equipo de Soporte WorkIn revisa el caso."`

### 6.3 `apps/web/src/features/orders/OrdersListPage.tsx`
1. Actualizar subtítulo: `"Seguimiento en vivo de tus pedidos, entregas y pagos protegidos."`
2. Agregar un segundo grupo compacto de filtros por estado (`statusFilter`: `"all" | "active" | "review" | "completed" | "dispute"`):
   - `Todos`
   - `Activos` (`pendiente_acuerdo`, `acordado`, `esperando_pago`, `en_progreso`)
   - `Por revisar` (`entregado`)
   - `Finalizados` (`aprobado`, `cerrado`)
   - `En mediación` (`en_disputa`)
   mostrando el conteo en cada pestaña cuando sea `> 0`.

### 6.4 `apps/web/src/features/payments/PaymentModal.tsx`
1. **Método de pago único actual (`USDT`) y limpieza total de jerga técnica/simulación:**
   - **Importante (futura pasarela LUNA en `https://luna.1lumen.dev`):** Por decisión de producto, WorkIn operará por ahora **únicamente con `USDT`** como método de pago externo. **NO integrar ni llamar todavía a la API/SDK de LUNA** porque aún está en construcción; mantener internamente el valor `'solana_usdc'` al llamar a `onConfirmPayment(selectedMethod, milestone?.id || null)` para mantener 100% compatibilidad con la RPC `process_simulated_escrow_payment` sin tocar SQL.
   - Inicializar `selectedMethod` siempre en `"solana_usdc"` (ya no en `"qr_bolivia"` ni `"stripe_card"`).
   - Título del modal: `milestone ? \`Pagar etapa: ${milestone.title}\` : "Completar Pago Protegido"`
   - Desglose:
     - `"Subtotal acordado"` → `"Precio del servicio"`
     - `"Protección Escrow WorkIn (+5%)"` → `"Garantía de Pago Seguro (+5%)"`
     - `"Total a asegurar en custodia"` → `"Total a pagar"`
   - Etiqueta de método (línea 124): `"Método de pago"` *(eliminar `"Pasarela Simulada — Arquitectura Adapter"`)*
   - **Eliminar del renderizado** las tarjetas de `QR Simple Bolivia` (`qr_bolivia`) y `Tarjeta Internacional` (`stripe_card`), así como la caja visual `"QR Simple Simulado Generado"`.
   - **Mostrar únicamente el método externo `USDT`:**
     - Título: **`💵 Pago seguro en USDT (Red Solana)`** *(eliminar `"Solana Pay / USDC (Web3 Rail)"`)*
     - Subtítulo: `"Pago rápido y protegido en dólares digitales USDT. Tu dinero queda resguardado por WorkIn hasta que apruebes la entrega."`
     - Badge: **`USDT`**
     - Panel informativo limpio cuando está seleccionado (sin `"Dirección Escrow Solana (Simulada)"` ni `"Escrow"`): mostrar referencia del pedido (`WK-${order.id.slice(0, 8).toUpperCase()}`), monto a resguardar y confirmación directa para activar el pedido.
   - **Opción condicional de saldo interno (`wallet_balance`):** Renderizar la opción `"💼 Usar saldo disponible en mi Billetera WorkIn"` **únicamente si `walletAvailable > 0`**, permitiendo reutilizar reembolsos o ganancias previas sin añadir ruido a clientes nuevos.
   - Botón submit: `"🔒 Pagar de forma segura {formatCurrency(total, orderCurrency)} en USDT"` (o `"con saldo WorkIn"` si eligió `wallet_balance`) + nota breve debajo: *"Tu dinero queda resguardado por WorkIn hasta que apruebes la entrega."*

### 6.5 `apps/web/src/features/payments/EscrowStatusBadge.tsx`
1. Conservar nombre de archivo, exportación `EscrowStatusBadge` y props sin cambios.
2. Reemplazar textos por estado:
   - `esperando_pago`: Badge `"Pendiente de pago"`, título `"Confirma tu pago para iniciar ({monto})"`, CTA `"🔒 Pagar de forma segura {monto}"`, explicación clara sin `"Escrow"`.
   - `en_progreso`: Badge `"Tu pago está seguro"`, título `"{monto} resguardados por WorkIn"`, caja lateral `"Pago protegido"`.
   - `entregado`: Badge `"Entrega recibida — Pendiente de revisión"`, título `"Revisa el trabajo antes de liberar el pago"`.
   - `aprobado | cerrado`: Badge `"Pago completado"`, título `"Pedido finalizado"`, texto `"El pago fue acreditado en la billetera del profesional tras tu aprobación."`
   - `en_disputa`: Badge `"Pago pausado — En mediación"`, título `"Pago en resguardo mientras Soporte revisa el caso"`.

### 6.6 `apps/web/src/features/orders/SetFinalPricePanel.tsx` y `apps/web/src/features/orders/OrderDetailPage.tsx`
1. En `SetFinalPricePanel.tsx`:
   - `"Definir Precio y Activar Escrow →"` → `"Confirmar precio y habilitar pago →"`
   - `"Activación de Escrow WorkIn"` → `"Confirmación de precio del pedido"`
   - `"Protección Escrow Cliente (+5%)"` → `"Garantía de Pago Seguro (+5%)"`
   - `"Confirmar y Activar Escrow (...)"` → `"Confirmar precio ({monto})"`
2. En `OrderDetailPage.tsx`:
   - Reemplazar todos los toasts, descripciones de hitos, banners de entrega, etiquetas `"Total Escrow"`, `"Reseña Bilateral"` y textos del modal de cancelación por lenguaje humano (`"Pago Protegido"`, `"Valoración mutua"`, `"Tu pago está seguro"`, `"habilitar el pago seguro"`).
   - Mantener intactas todas las llamadas a hooks (`useOrderDetail`, `depositEscrowPayment`, `approveAndRelease`, `submitDelivery`, `requestRevision`, `openDispute`).

### 6.7 `apps/web/src/features/projects/` (`OpenProjectsPage.tsx`, `CreateProjectPage.tsx`, `ProjectDetailPage.tsx`)
1. En `ProjectDetailPage.tsx:190`: usar `getOpenProjectStatusLabel(project.status)` de `@freelance/core` en lugar de renderizar `project.status` crudo.
2. En los 3 archivos:
   - `"KYC"` / `"✓ KYC"` / `"Completar KYC →"` / `"KYC obligatorio"` → `"Verificación de identidad"` / `"✓ Verificado"` / `"Verificar identidad →"`.
   - `"protegidos en Escrow"` / `"iniciar el Escrow"` / `"Total con 5% Escrow"` / `"Aceptar Propuesta & Pasar a Escrow →"` → `"con pago protegido"` / `"habilitar el pago seguro"` / `"Total con Garantía (+5%)"` / `"Aceptar propuesta y continuar al pago →"`.

### 6.8 `apps/web/src/features/messaging/` (`MessagesPage.tsx`, `ChatWindow.tsx`, `ChatProposalModal.tsx`)
1. `MessagesPage.tsx`: subtítulo `"Coordina los detalles de tu proyecto, recibe propuestas formales y contrata con pago protegido."`
2. `ChatWindow.tsx`:
   - Banner cuando `!hasActiveEscrow`: `"🔒 Tu seguridad primero: acuerda aquí con una Propuesta Formal para contar con pago protegido. Los datos de contacto directo se habilitan al confirmar el pedido."`
   - Tarjeta de propuesta: `"Garantía de Pago Seguro (+5%)"`, `"Total con pago protegido"`, botón `"✓ Aceptar propuesta y continuar"`, enlace `"Ver pedido →"`.
   - Aviso de mensaje sanitizado: `"🛡️ Por tu seguridad, ocultamos datos de contacto o pago externo mientras el pedido no esté confirmado. Usa una Propuesta Formal aquí mismo."`
3. `ChatProposalModal.tsx`:
   - Subtítulo: `"El cliente podrá aceptarla en un clic para crear el pedido y realizar el pago protegido."`
   - Línea de comisión: `"Cliente paga (+5% Garantía de Pago Seguro)"`.

---

## 7. Componentes afectados
- `OrderRequestPage`, `OrderDetailPage`, `OrdersListPage`, `OrderStatusTimeline`, `SetFinalPricePanel`, `PaymentModal`, `EscrowStatusBadge`, `OpenProjectsPage`, `CreateProjectPage`, `ProjectDetailPage`, `MessagesPage`, `ChatWindow`, `ChatProposalModal`.

---

## 8. Restricciones
- **NO** cambiar los identificadores internos de la RPC (`solana_usdc`, `wallet_balance`), nombres de RPCs ni cálculos de `calculateSplitFees`, y **NO** integrar todavía la API ni webhooks de LUNA (`luna.1lumen.dev`).
- **NO** desactivar `detectAndSanitizeEvasion()` (solo mejorar los mensajes explicativos al usuario).
- **NO** editar archivos asignados a los Planes 04, 05 o 07.

---

## 9. Dependencias
- **Depende de:** Plan 01 (`getOpenProjectStatusLabel`, `getServiceTierLabel`, `getOrderStatusMeta`) y Plan 03.
- **Integración con Plan 05:** El parámetro `?package=<id>` en `OrderRequestPage` enlaza directamente con `ServiceDetail` del Plan 05.
- **Paralelizable con:** Plan 04 y Plan 05.

---

## 10. Pruebas necesarias
1. `pnpm build` y `pnpm lint`.
2. Recorrer un flujo de contratación completo en local (`http://localhost:5173`):
   - Abrir `/services/:id/order?package=<id>` → verificar stepper, selección de paquete y creación de orden.
   - En `/orders/:id`, verificar que `OrderStatusTimeline` no muestra `pendiente_acuerdo` ni `esperando_pago`.
   - Abrir `PaymentModal` → comprobar ausencia total de `"Simulada"`, `"Adapter"`, `"Web3 Rail"` y `"Escrow"`, y confirmar que el pago sigue ejecutando `process_simulated_escrow_payment` con éxito.
   - Probar envío de correo/teléfono en `ChatWindow` pre-pedido → confirmar que sigue enmascarando el dato pero con mensaje amigable.

---

## 11. Criterios de aceptación
- `OrderRequestPage` muestra stepper de 3 pasos y guarda `packageId` + `revisionsIncluded`.
- `OrdersListPage` filtra correctamente por estado y por rol.
- `OrderStatusTimeline` y `ProjectDetailPage` no muestran ningún enum crudo de BD.
- `PaymentModal`, `EscrowStatusBadge`, `OrderDetailPage`, `Projects` y `Messaging` tienen **0 ocurrencias visibles** de `"Escrow"`, `"KYC"`, `"Adapter"`, `"Web3 Rail"` o `"Simulada"`.
- `pnpm build` y `pnpm lint` en verde.

---

## 12. Definición de tarea completada
Los 13 archivos actualizados compilan sin errores, toda la lógica de pagos/pedidos/propuestas/anti-evasión funciona sin regresiones contra Supabase local y el lenguaje en pantalla es 100% comprensible para cualquier usuario.
