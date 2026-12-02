# Plan 03 — Shell Global de Navegación, Sub-barra de Categorías, Footer y Barra Móvil

> **Ola:** 2 (Shell Global — Depende de Plan 01 y Plan 02)
> **Prioridad:** P0 (Crítica)

---

## 1. Objetivo
Construir la arquitectura de navegación global de **WorkIn** como un marketplace completo y coherente en escritorio y móvil:
1. Conectar el buscador global del `Navbar` directamente al catálogo filtrable (`/categories?q=...`).
2. Incorporar una sub-barra horizontal de categorías reales (`<CategorySubnav />`) en páginas del marketplace.
3. Extraer y unificar un `<Footer />` global visible en todas las páginas públicas del marketplace.
4. Añadir una barra inferior fija para móvil (`<MobileBottomNav />`) con accesos rápidos a una mano.
5. Romper el ciclo de importación de 3 archivos detectado por Graphify en `DashboardLayout.tsx` / `features/notifications/index.ts`.

---

## 2. Contexto necesario
- Actualmente `HomePage.tsx` incrusta su propio `<footer>` al final; las páginas `/categories`, `/categories/:slug`, `/services/:id`, `/freelancers/:id`, `/projects` y `/projects/:id` carecen por completo de pie de página.
- Buscar en `Navbar.tsx` redirige a `/?q=...` y hace scroll al Home en lugar de abrir la vista de resultados con filtros (`/categories?q=...`).
- Graphify detectó un ciclo de importación: `NotificationsPage.tsx → DashboardLayout.tsx → features/notifications/index.ts → NotificationsPage.tsx`.
- Debemos conservar estrictamente la paleta *Obsidian & Emerald Trust* (`slate-900`, `emerald-600`, `slate-50`, bordes `slate-200`) y el glosario humano definido en Plan 01.

---

## 3. Estado actual
- `apps/web/src/App.tsx`: renderiza `<Navbar />` y `<Routes>`, sin `<CategorySubnav />`, sin `<Footer />` global y sin `<MobileBottomNav />`.
- `apps/web/src/shared/components/Navbar.tsx`:
  - `handleSearchSubmit` navega a `/?q=...`.
  - No muestra acceso rápido a Favoritos ni Mensajes cuando el usuario está autenticado.
  - Importa `NotificationBell` desde `../../features/notifications` (barrel).
- `apps/web/src/shared/components/DashboardLayout.tsx`:
  - Importa `NotificationBell` desde `../../features/notifications` (causa del ciclo de importación).
  - Muestra etiquetas hardcodeadas `"Proyectos Abiertos"`, `"Billetera WorkIn"` y `"Favoritos"` en lugar de usar `t.sidebar.*` actualizados en Plan 01.

---

## 4. Resultado esperado
- Todas las páginas públicas del marketplace comparten un shell consistente: `Navbar` → `CategorySubnav` → Contenido → `Footer` → `MobileBottomNav` (en `< lg`).
- Buscar desde cualquier página del marketplace abre `/categories?q=<término>`.
- En móvil (`< lg`), el usuario tiene navegación táctil persistente en la parte inferior (`Inicio`, `Explorar`, `Encargos`, `Mensajes`, `Panel`/`Ingresar`) sin contenido tapado.
- El ciclo de importación en `notifications` queda eliminado.

---

## 5. Archivos que deben crearse o modificarse
- **Modificar:** `apps/web/src/App.tsx`
- **Modificar:** `apps/web/src/shared/components/Navbar.tsx`
- **Crear:** `apps/web/src/shared/components/CategorySubnav.tsx`
- **Crear:** `apps/web/src/shared/components/Footer.tsx`
- **Crear:** `apps/web/src/shared/components/MobileBottomNav.tsx`
- **Modificar:** `apps/web/src/shared/components/DashboardLayout.tsx`
- **Modificar:** `apps/web/src/features/notifications/index.ts`

*(No modificar `HomePage.tsx` en este plan; la remoción del footer viejo en `HomePage.tsx` corresponde a Plan 04. Para evitar doble footer temporal mientras corre Ola 2, `Footer.tsx` puede omitirse en `/` solo si aún no se aplicó Plan 04, o mejor aún: Plan 03 renderiza `<Footer />` en todas las rutas públicas y Plan 04 remueve inmediatamente el bloque `<footer>` viejo de `HomePage.tsx` en la siguiente ola).*

---

## 6. Instrucciones técnicas detalladas

### 6.1 Ruptura del ciclo de importación
1. En `apps/web/src/shared/components/DashboardLayout.tsx` y `apps/web/src/shared/components/Navbar.tsx`:
   - Cambiar `import { NotificationBell } from "../../features/notifications";` por:
     ```ts
     import { NotificationBell } from "../../features/notifications/NotificationBell";
     ```
2. Verificar `apps/web/src/features/notifications/index.ts`: mantener sus exports existentes (`NotificationBell`, `NotificationItem`, `NotificationsPage`) para no romper `App.tsx`, ya que el ciclo se rompe al dejar de importar el barrel desde `DashboardLayout.tsx`.

### 6.2 `apps/web/src/shared/components/Navbar.tsx`
1. Actualizar `handleSearchSubmit`:
   ```ts
   const handleSearchSubmit = (e: React.FormEvent) => {
     e.preventDefault();
     const q = searchVal.trim();
     setMobileMenuOpen(false);
     if (!q) {
       navigate("/categories");
       return;
     }
     navigate(`/categories?q=${encodeURIComponent(q)}`);
   };
   ```
2. Sincronizar `searchVal` con `?q=` cuando el usuario esté en `/categories` (`useSearchParams`).
3. En la navegación desktop (`<nav>`):
   - `Explorar servicios` (`/categories`)
   - `Encargos abiertos` (`/projects`)
   - Si `!user` o no es freelancer: botón/enlace `Ofrecer servicios` (`/register/freelancer` o `/profile?tab=kyc` si autenticado sin rol freelancer).
   - Mantener `Cómo funciona` haciendo scroll a `#como-funciona` (o `#nosotros` si aún existe) en `/`.
4. En el bloque derecho autenticado (desktop):
   - Íconos compactos accesibles (`aria-label`) a **Favoritos** (`/favorites`), **Mensajes** (`/messages`), `<NotificationBell />`, y botón a `dashboardUrl` (`Mi Panel`).
5. Usar `activeMode` del `useAuth()` para calcular `dashboardUrl` (si `activeMode === "freelancer"` → `/freelancer/dashboard`, si no → `/client/dashboard`), respetando la preferencia real del usuario.
6. Eliminar toda mención a `"Escrow"` o `"KYC"` si existiera.

### 6.3 `apps/web/src/shared/components/CategorySubnav.tsx` (Nuevo)
1. Mostrar únicamente en rutas de exploración pública: `/`, `/categories`, `/categories/*`, `/services/*` (excepto `/services/new` y `/services/*/edit` y `/services/*/order`), `/freelancers/*`, `/projects` y `/projects/*` (excepto `/projects/new`). Retornar `null` en rutas privadas, auth o admin.
2. Consumir `useCategories()`.
3. Renderizar una barra secundaria limpia (`bg-white border-b border-slate-200/80`) con contenedor `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8` y lista horizontal `flex items-center gap-1 overflow-x-auto no-scrollbar py-2`:
   - Enlace `"Todos los servicios"` (`/categories`) resaltado cuando `location.pathname === "/categories"`.
   - Un `<Link>` por cada categoría real (`/categories/${cat.slug}`) con ícono + nombre, resaltado cuando coincide el `slug` activo.
   - Enlace final destacado sutilmente: `"Encargos a medida →"` (`/projects`).

### 6.4 `apps/web/src/shared/components/Footer.tsx` (Nuevo)
1. Ocultar en rutas de dashboard/admin (`isDashboardRoute`, misma lista que `Navbar`) y en rutas de autenticación (`/login`, `/register*`, `/forgot-password`).
2. Usar `useCategories()`, `useAuth()` y `useLocale()` para renderizar un footer limpio en 4 columnas (`bg-white border-t border-slate-200`):
   - **Columna 1 (Marca):** `<BrandLogo size="md" />` + descripción humana (*"Marketplace digital para Bolivia y LATAM. Contrata profesionales con identidad verificada y pago 100% protegido hasta que apruebes el trabajo."*).
   - **Columna 2 (Categorías):** Enlaces reales dinámicos a las categorías de `useCategories()` (`/categories/${cat.slug}`) + `"Ver catálogo completo"` (`/categories`).
   - **Columna 3 (Clientes y Freelancers):** Enlaces a `Encargos abiertos` (`/projects`), `Publicar un encargo` (`/projects/new`), `Ofrecer mis servicios` (`/register/freelancer` o `/services/new`), `Verificación de identidad` (`/profile?tab=kyc` o `/login`), `Mi Billetera` (`/wallet` o `/login`).
   - **Columna 4 (Confianza y Pagos):** Lenguaje 100% humano: *"Pago protegido hasta tu aprobación"*, *"Profesionales con identidad verificada"*, *"Soporte humano ante desacuerdos"*, *"Pagos y cobros protegidos en USDT"*.
3. Barra inferior: copyright `© {year} WorkIn`, `<LocaleCurrencySwitcher compact />` e indicador verde `"Pagos Protegidos · USDT"` (cero mención a `"Escrow"`, `"QR Simple"` ni `"Tarjeta"`).

### 6.5 `apps/web/src/shared/components/MobileBottomNav.tsx` (Nuevo)
1. Ocultar en `/admin/*`, `/login`, `/register*`, `/forgot-password`.
2. Renderizar `nav` fija inferior solo en móvil (`lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-[env(safe-area-inset-bottom)]`) con 5 accesos en grid `grid-cols-5 h-16`:
   - `Inicio` (`/`)
   - `Explorar` (`/categories`)
   - `Encargos` (`/projects`)
   - Si autenticado: `Mensajes` (`/messages`) y `Mi Panel` (`dashboardUrl`)
   - Si visitante: `Unirme` (`/register`) y `Ingresar` (`/login`)
3. Resaltar ítem activo en `text-emerald-600` (inactivo `text-slate-500`) con íconos SVG limpios de 20px y etiqueta `text-[10px] font-semibold`.

### 6.6 `apps/web/src/shared/components/DashboardLayout.tsx`
1. Reemplazar textos hardcodeados en `navigationItems` por `t.sidebar.projects`, `t.sidebar.favorites`, `t.sidebar.wallet`, `t.sidebar.profile` (ya limpios en Plan 01).
2. En el badge lateral de verificación para Modo Freelancer (líneas 200–213), asegurarse de mostrar `t.common.verified` (`"Identidad verificada"`), `t.common.kycPending` (`"Verificación en revisión"`) o `t.common.kycRequired` (`"Verifica tu identidad"`).
3. Añadir `pb-20 lg:pb-8` al `<main>` interno para que `MobileBottomNav` nunca tape el último elemento en pantallas móviles.

### 6.7 `apps/web/src/App.tsx`
1. Integrar `<CategorySubnav />` debajo de `<Navbar />`, `<Footer />` debajo del contenedor `<div className="flex-1">` y `<MobileBottomNav />` al cierre dentro de `<AuthProvider>`.
2. Añadir `pb-16 lg:pb-0` al wrapper general para evitar que la barra inferior móvil cubra el footer o botones en pantallas `< lg`.
3. Mantener intactas las 27 `<Route>` y todos los guards (`RoleGuard`, `SupportGuard`, `SuperAdminGuard`).

---

## 7. Componentes afectados
- `App`, `Navbar`, `CategorySubnav`, `Footer`, `MobileBottomNav`, `DashboardLayout`, `NotificationBell`.

---

## 8. Restricciones
- **NO** alterar rutas existentes ni permisos de `RoleGuard` / `SupportGuard` / `SuperAdminGuard`.
- **NO** modificar `HomePage.tsx` ni páginas de `features/*` (pertenecen a Ola 3 y 4).
- **NO** añadir librerías de íconos ni paquetes npm nuevos (usar SVGs inline de Tailwind como el resto del proyecto).

---

## 9. Dependencias
- **Depende de:** Plan 01 (`translations.ts` actualizado) y Plan 02 (estabilidad de hooks/tipos).
- **Bloquea a:** Planes 04, 05 y 06.

---

## 10. Pruebas necesarias
1. `pnpm build` y `pnpm lint`.
2. Verificar en navegador (desktop `1440px` y móvil `390px`):
   - Escribir un término en el buscador del Navbar → navega a `/categories?q=...`.
   - Sub-barra de categorías aparece en `/`, `/categories`, `/services/:id`, `/freelancers/:id`, `/projects` y se oculta en `/client/dashboard`, `/admin`, `/login`.
   - Footer aparece en todas las páginas públicas y NO aparece en `/client/dashboard` ni `/admin`.
   - `MobileBottomNav` aparece en `< 1024px`, oculta en desktop y no tapa contenido interactivo.
3. Confirmar con `graphify update .` (o revisión de imports) que el ciclo `NotificationsPage → DashboardLayout → notifications/index.ts` desapareció.

---

## 11. Criterios de aceptación
- Búsqueda desde `Navbar` redirige a `/categories?q=...`.
- `<CategorySubnav />`, `<Footer />` y `<MobileBottomNav />` funcionan y respetan la identidad *Obsidian & Emerald Trust*.
- Cero menciones visibles a `"Escrow"` o `"KYC"` en `Navbar`, `CategorySubnav`, `Footer`, `MobileBottomNav` y `DashboardLayout`.
- Ciclo de importación en `DashboardLayout.tsx` resuelto.
- `pnpm build` y `pnpm lint` pasan sin errores.

---

## 12. Definición de tarea completada
Todos los archivos listados en la Sección 5 creados/actualizados, compilación y linter en verde, navegación responsive y shell público/privado verificados en escritorio y móvil.
