# Plan 05 — Detalle del Servicio con Paquetes Sticky, Galería, Publicación por Paquetes y Perfil Público

> **Ola:** 3 (Marketplace y Conversión — 100% Paralelizable con Planes 04 y 06)
> **Prioridad:** P1 (Alta)

---

## 1. Objetivo
Reestructurar la experiencia de evaluación y contratación de un servicio y del perfil público del freelancer siguiendo los patrones de mayor conversión de Fiverr —aprovechando la tabla existente `public.service_packages`— e implementando lenguaje 100% humano sin jerga `"Escrow"` ni `"KYC"`:
1. **`ServiceDetail.tsx`:** Galería multimedia navegable, **Caja Sticky de 3 Paquetes (`Básico` / `Estándar` / `Premium`)** con fallback elegante a precio único, tabla comparativa, bloque enriquecido del profesional, servicios similares y barra fija móvil.
2. **`ServiceForm.tsx`:** Editor opcional de los 3 niveles de paquete (`Básico`, `Estándar`, `Premium`) con días de entrega y revisiones, persistiendo en `service_packages`.
3. **`PublicFreelancerProfilePage.tsx`:** Reutilizar `ServiceCard` con favoritos, destacar experiencia/disponibilidad/credenciales y limpiar jerga.

---

## 2. Contexto necesario
- La tabla `public.service_packages` (`basico`, `estandar`, `premium`, `title`, `description`, `price`, `delivery_days`, `revisions`) ya existe en Supabase y `getServiceById` ya retorna `packages:service_packages(*)` junto con `freelancer` (incluyendo `skills`, `response_time_hours`, `city`, `country`, `is_verified`, `languages`, `bio`, `rating`).
- Plan 02 exportó `upsertServicePackages(supabase, serviceId, packagesData)` en `@freelance/api` y añadió `excludeServiceId` en `getServices` / `useServices`.
- Plan 06 leerá el query param `?package=<packageId>` en `OrderRequestPage.tsx` para preseleccionar el paquete elegido aquí.

---

## 3. Estado actual
- `apps/web/src/features/services/ServiceDetail.tsx`:
  - Ignora `service.packages` aunque `getServiceById` ya lo devuelve.
  - Muestra solo una imagen estática `cover_image` sin galería ni vista ampliada.
  - No muestra revisiones incluidas ni servicios relacionados.
  - Contiene textos con jerga: `"🛡️ Protegido por Escrow"`, `"KYC Verificado"`, `"Protección Escrow WorkIn (5%)"`, `"Contratar con Escrow"`, `"Custodia Escrow Garantizada"`.
- `apps/web/src/features/services/ServiceForm.tsx`:
  - Solo permite capturar un precio y un plazo únicos, sin opción de crear/editar `service_packages`.
  - Repite `"Verificación KYC Obligatoria"`, `"KYC en Revisión"`, `"Escrow WorkIn"`, `"Protección Escrow"`.
- `apps/web/src/features/profile/PublicFreelancerProfilePage.tsx`:
  - Dibuja tarjetas manuales de servicios en lugar de reutilizar `ServiceCard` (perdiendo consistencia y botón de favorito).
  - Contiene `"Verificado KYC"`, `"Identidad KYC"`, `"Protección Escrow WorkIn"`.

---

## 4. Resultado esperado
- Un comprador en `/services/:id` puede explorar la galería visual, alternar entre paquetes `Básico / Estándar / Premium` en la caja sticky derecha viendo precio, plazo, revisiones y desglose claro de pago seguro, comparar paquetes, contactar al profesional o hacer clic en `Continuar` hacia `/services/:id/order?package=<id>`.
- Un freelancer en `/services/new` o `/services/:id/edit` puede publicar rápidamente un servicio de precio único **o** activar la configuración de hasta 3 paquetes con revisiones y plazos diferenciados.
- Un visitante en `/freelancers/:id` ve un perfil profesional completo, claro y sin siglas técnicas, con las mismas `ServiceCard` interactivas del marketplace.

---

## 5. Archivos que deben crearse o modificarse
- **Modificar:** `apps/web/src/features/services/ServiceDetail.tsx`
- **Modificar:** `apps/web/src/features/services/ServiceForm.tsx`
- **Modificar:** `apps/web/src/features/profile/PublicFreelancerProfilePage.tsx`

---

## 6. Instrucciones técnicas detalladas

### 6.1 `apps/web/src/features/services/ServiceDetail.tsx`
1. **Ampliar `ServiceDetailData`** para incluir:
   - `packages?: Array<{ id: string; tier: "basico" | "estandar" | "premium"; title: string; description: string; price: number; delivery_days: number; revisions: number }> | null;`
   - `freelancer.languages?: string[] | null;`
   - `freelancer.portfolio?: PortfolioItem[] | null;` (si `getServiceById` no lo retorna, cargar galería con `cover_image` y opcionalmente los ítems de portafolio del freelancer vía `getPublicFreelancerProfile(supabase, freelancer.id)` en paralelo tras obtener el servicio).
2. **Ordenar paquetes** en el orden `basico → estandar → premium` y mantener estado `selectedTier` (por defecto el primer paquete disponible).
3. **Galería multimedia interactiva:**
   - Construir arreglo `galleryImages`: iniciar con `service.cover_image` (si existe) y agregar hasta 4 imágenes con `imageUrl` del portafolio del freelancer para enriquecer visualmente la ficha sin requerir nueva columna SQL.
   - Mostrar imagen principal `aspect-video` clicable (abre `<Modal>` lightbox para ver en grande) + tira de miniaturas seleccionables debajo cuando haya `>= 2` imágenes.
4. **Caja Sticky de Paquetes (Columna derecha `lg:sticky lg:top-24`):**
   - Si `sortedPackages.length > 0`:
     - Pestañas segmentadas en la cabecera de la tarjeta (`Básico`, `Estándar`, `Premium`, solo las definidas por el freelancer).
     - Al seleccionar una pestaña, mostrar instantáneamente: título del paquete, precio principal + referencia multimoneda, descripción del paquete, fila de entregables clave (`⏱️ Entrega en X días`, `🔄 Y revisiones incluidas`), desglose transparente humano:
       - `Servicio ({tierLabel})`
       - `Garantía de Pago Seguro (5%)`
       - `Total con pago protegido`
     - Botón primario `variant="emerald"`: **`Continuar ({totalDisplay.primary})`** → navega a `/services/${service.id}/order?package=${activePackage.id}` (o login con `next`).
   - Si `sortedPackages.length === 0` (fallback retrocompatible):
     - Mostrar vista limpia con `service.price`, `service.delivery_days`, desglose `Servicio` + `Garantía de Pago Seguro (5%)` y botón **`Continuar ({totalDisplay.primary})`** hacia `/services/${service.id}/order`.
   - Botón secundario `variant="outline"`: **`💬 Contactar al profesional`**.
   - Línea de método de pago en la caja sticky: **`💳 Pago protegido en USDT`** *(eliminar `"QR Simple Bolivia, Tarjeta, Solana USDC o Billetera"`).*
   - Sello inferior de confianza en lenguaje simple:
     - Título: **`🔒 Tu pago está seguro`**
     - Texto: *"WorkIn resguarda tu dinero en USDT y solo se entrega al profesional cuando apruebes el trabajo final. Incluye soporte humano ante cualquier inconveniente."*
5. **Tabla comparativa de paquetes:** Cuando `sortedPackages.length >= 2`, mostrar una `<Card title="Comparar paquetes">` debajo de la descripción comparando título, descripción, plazo, revisiones y precio con botón `Elegir` en cada columna.
6. **Bloque "Sobre el profesional":** Reemplazar `"KYC Verificado"` por `"Identidad verificada"`, añadir tiempo promedio de respuesta (`Responde en ~Xh`) e idiomas hablados.
7. **Servicios similares:** Usar `useServices({ categorySlug: category.slug, excludeServiceId: service.id, page: 1, pageSize: 4 })` y, si devuelve `> 0`, renderizar una sección `"Otros servicios en {category.name}"` reutilizando `ServiceCard` (con favoritos).
8. **Barra fija móvil (`lg:hidden`):** Cuando `!isOwner`, mostrar una franja compacta fija encima de `MobileBottomNav` (`bottom-16 inset-x-0 z-30 bg-white border-t border-slate-200 px-4 py-2.5 flex items-center justify-between`) con el precio seleccionado y botón `Continuar`.
9. **Limpieza total de copy:** Cero menciones a `"Escrow"` o `"KYC"` en toda la vista.

### 6.2 `apps/web/src/features/services/ServiceForm.tsx`
1. Añadir estado `enablePackages` (`boolean`, por defecto `false` al crear; `true` automáticamente al editar si `raw.packages?.length > 0`).
2. Definir estado estructurado para los 3 niveles:
   ```ts
   type TierKey = "basico" | "estandar" | "premium";
   interface PackageDraft {
     enabled: boolean;
     title: string;
     description: string;
     price: string;
     deliveryDays: string;
     revisions: string;
   }
   ```
   - `basico` siempre habilitado cuando `enablePackages === true`; `estandar` y `premium` son activables individualmente.
3. En la sección de precios:
   - Toggle claro: **"Ofrecer paquetes por niveles (Básico, Estándar, Premium)"** con explicación breve (*"Los compradores eligen más rápido cuando pueden comparar opciones de alcance y precio"*).
   - Si `enablePackages === false`: conservar el formulario rápido actual de precio único + previsualización de ganancia neta (`-5% comisión de servicio`) y total con garantía al cliente (`+5% Garantía de Pago Seguro`), **sin usar la palabra "Escrow"**.
   - Si `enablePackages === true`: mostrar pestañas o tarjetas limpias para `Básico` (obligatorio), `Estándar` (opcional) y `Premium` (opcional) con campos: Nombre del paquete, Qué incluye, Precio (`currency`), Plazo (días) y Revisiones incluidas, mostrando la ganancia neta en vivo por paquete.
4. Al guardar (`handleSubmit`):
   - Validar que cada paquete habilitado cumpla `price >= getMinOrderSubtotal(currency)` y tenga título + descripción.
   - Si `enablePackages === true`, usar el precio y días del paquete `basico` como `price` y `delivery_days` principales de la tabla `services` (así filtros y ordenamiento funcionan con exactitud).
   - Al crear: pasar `packagesPayload` como tercer argumento a `createService(supabase, servicePayload, packagesPayload)`.
   - Al editar: llamar a `updateService(...)` y luego a `upsertServicePackages(supabase, id, enablePackages ? packagesPayload : [])`.
5. Limpiar el banner de verificación (líneas 143–169) y subtítulos eliminando `"KYC"` y `"Escrow"` → usar `"Verificación de identidad"`, `"Identidad en revisión"`, `"Verificar mi identidad →"` y `"Pago Protegido"`.

### 6.3 `apps/web/src/features/profile/PublicFreelancerProfilePage.tsx`
1. Reemplazar el renderizado manual de servicios (líneas 343–398) por el componente reutilizable `<ServiceCard />` (mapeando las filas de `getServices(supabase, { freelancerId: id! })` a `ServiceWithFreelancer`, incluyendo `packages`, `isFavorite` y `onToggleFavorite` funcional).
2. En la cabecera y sidebar de credenciales:
   - `"Verificado KYC"` / `"Verified KYC"` → `"Identidad verificada"` / `"Identity verified"`.
   - `"Identidad KYC"` / `"Identity KYC"` → `"Identidad"` / `"Identity"`.
   - Bloque oscuro inferior `"Protección Escrow WorkIn"` → `"Tu contratación está protegida"` (*"Paga seguro en USDT. Tu dinero permanece resguardado por WorkIn hasta que apruebes los entregables, con soporte humano si necesitas ayuda."*).
3. En la sección de Portafolio visual: añadir vista previa en `<Modal>` al hacer clic sobre la imagen de un proyecto para inspeccionar detalles sin salir de la página.

---

## 7. Componentes afectados
- `ServiceDetail`, `ServiceForm`, `PublicFreelancerProfilePage`.
- Reutiliza `ServiceCard`, `Modal`, `Badge`, `Button`, `Card`, `RatingSummaryCard`, `ReviewsList`.

---

## 8. Restricciones
- **NO** modificar migraciones SQL ni cambiar nombres de columnas en `service_packages`.
- **NO** romper servicios creados sin paquetes (deben seguir funcionando y contratándose normalmente).
- **NO** editar `OrderRequestPage.tsx` (pertenece a Plan 06) ni `ServiceCard.tsx` (pertenece a Plan 04).

---

## 9. Dependencias
- **Depende de:** Plan 01, Plan 02 (`upsertServicePackages`, `excludeServiceId`) y Plan 03.
- **Paralelizable con:** Plan 04 y Plan 06.

---

## 10. Pruebas necesarias
1. `pnpm build` y `pnpm lint`.
2. Pruebas funcionales en navegador (desktop y móvil):
   - Crear o editar un servicio con precio único → se ve correctamente en `/services/:id`.
   - Crear o editar un servicio con 3 paquetes (`Básico`, `Estándar`, `Premium`) → verificar inserción/actualización en `service_packages`, pestañas interactivas en `ServiceDetail`, tabla comparativa y enlace `/services/:id/order?package=<id>`.
   - Abrir `/freelancers/:id` → confirmar que los servicios usan `ServiceCard` con favorito y que el portafolio abre vista ampliada.
   - Ejecutar `grep -inE "escrow|kyc" apps/web/src/features/services/ServiceDetail.tsx apps/web/src/features/services/ServiceForm.tsx apps/web/src/features/profile/PublicFreelancerProfilePage.tsx` → cero ocurrencias en textos visibles.

---

## 11. Criterios de aceptación
- `ServiceDetail` muestra galería, caja sticky con pestañas de paquetes (y fallback si no hay paquetes), revisiones, servicios similares y barra fija móvil.
- `ServiceForm` permite activar/desactivar y guardar los 3 paquetes sincronizando `services.price` con el paquete `basico`.
- `PublicFreelancerProfilePage` reutiliza `ServiceCard` y no contiene menciones visibles a `"KYC"` ni `"Escrow"`.
- `pnpm build` y `pnpm lint` en verde.

---

## 12. Definición de tarea completada
Los 3 archivos implementados y verificados en escritorio y móvil, con creación/visualización de paquetes funcionando sobre `public.service_packages` y lenguaje 100% humano.
