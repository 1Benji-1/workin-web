# Plan 04 — Reestructuración de Home, Catálogo Marketplace, Filtros URL y Tarjetas

> **Ola:** 3 (Marketplace y Conversión — 100% Paralelizable con Planes 05 y 06)
> **Prioridad:** P1 (Alta)

---

## 1. Objetivo
Transformar `HomePage` de una landing page fintech promocional en un **marketplace freelance real multi-estantería** (con búsqueda directa al catálogo, categorías, servicios mejor valorados, profesionales verificados destacados, servicios recientes y barra contextual para usuarios autenticados) y elevar `CategoryPage` + `FilterPanel` + `ServiceCard` a un catálogo filtrable sincronizado por URL, con paginación progresiva y drawer de filtros en móvil.

---

## 2. Contexto necesario
- Plan 01 limpió `translations.ts` y `@freelance/core` de toda jerga `"Escrow"`/`"KYC"`.
- Plan 02 habilitó `packages` + paginación (`totalCount`, `hasMore`, `loadMore`) en `useServices` y creó `getFeaturedFreelancers(supabase, limit)` sobre `public.public_profiles`.
- Plan 03 incorporó `<Footer />` y `<CategorySubnav />` globales en `App.tsx`, y conectó el buscador del `Navbar` a `/categories?q=...`.
- **Regla estricta de honestidad de datos:** Si la base de datos tiene pocos o cero servicios/freelancers publicados, mostrar estados vacíos limpios y útiles (y evitar duplicar las mismas tarjetas en 3 estanterías idénticas). Nunca mostrar servicios ni reseñas ficticias como si fueran reales.

---

## 3. Estado actual
- `apps/web/src/features/home/HomePage.tsx`:
  - Hero incluye una tarjeta oscura grande de calculadora de comisiones (`Escrow WorkIn · 5% + 5%`, `$155 + $7.75`).
  - Repite `"Escrow"` (13 veces) y `"KYC"` (5 veces).
  - La búsqueda del Hero solo filtra inline en `HomePage` y muestra `services.slice(0, 8)` sin filtros avanzados.
  - Contiene un `<footer>` hardcodeado al final (líneas 494–571) que duplica el `<Footer />` global de Plan 03.
  - No muestra **Profesionales Destacados**, **Servicios Recién Publicados** ni accesos rápidos para usuarios con sesión activa.
- `apps/web/src/features/categories/CategoryPage.tsx`:
  - No lee `?q=` ni parámetros de filtro desde `useSearchParams()`.
  - No tiene buscador de texto inline ni drawer de filtros en móvil (el `<aside>` de filtros empuja las tarjetas fuera de pantalla en celular).
  - No utiliza paginación (`pageSize` / `loadMore`).
  - Texto de cabecera dice `"freelancers verificados mediante KYC y pagos retenidos en Escrow"`.
- `apps/web/src/features/search/SearchBar.tsx`: componente sin uso con colores antiguos de v1 (`#1F363D`, `#40798C`).
- `apps/web/src/features/services/ServiceCard.tsx`: siempre dice `"Precio fijo"` (ignora `service.packages`) y el tooltip dice `"Identidad KYC Verificada"`.

---

## 4. Resultado esperado
- `HomePage` funciona como portada real de marketplace (similar en estructura y claridad a Fiverr, conservando *Obsidian & Emerald Trust*) con 0% jerga `"Escrow"`/`"KYC"` y sin footer duplicado.
- Buscar en el Hero (o pulsar un chip popular) abre `/categories?q=<término>`.
- `CategoryPage` mantiene todo filtro y búsqueda en la URL, ofrece búsqueda inline, chips de filtros activos removibles, selector `Ordenar por`, drawer móvil de filtros y botón `Cargar más servicios`.
- `ServiceCard` calcula el precio mínimo entre paquetes y muestra `"Desde Bs. X"` (o `"Precio"` si es tarifa única).

---

## 5. Archivos que deben crearse o modificarse
- **Modificar:** `apps/web/src/features/home/HomePage.tsx`
- **Crear:** `apps/web/src/features/home/FreelancerHighlightCard.tsx`
- **Modificar:** `apps/web/src/features/categories/CategoryPage.tsx`
- **Modificar:** `apps/web/src/features/search/FilterPanel.tsx`
- **Modificar:** `apps/web/src/features/search/SearchBar.tsx`
- **Modificar:** `apps/web/src/features/services/ServiceCard.tsx`

---

## 6. Instrucciones técnicas detalladas

### 6.1 `apps/web/src/features/home/FreelancerHighlightCard.tsx` (Nuevo)
1. Props: `{ freelancer: PublicFreelancerProfile }`.
2. Renderizar tarjeta limpia (`rounded-2xl border border-slate-200/90 bg-white p-5 hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between gap-4`):
   - Cabecera: avatar `48x48` (o inicial en fondo `slate-900`), nombre, insignia verde `"✓ Verificado"` si `freelancer.isVerified`, titular (`freelancer.headline || "Profesional digital"`), ubicación (`city, country`).
   - Estadísticas compactas: `★ 4.9 (12)` o `"Nuevo"`, `⏱️ Responde en ~Xh`, y badge de disponibilidad (`Disponible` / `Ocupado`).
   - Hasta 3 chips de `freelancer.skills.slice(0, 3)`.
   - Pie: enlace botón `"Ver perfil →"` hacia `/freelancers/${freelancer.id}`.

### 6.2 `apps/web/src/features/search/SearchBar.tsx`
1. Actualizar paleta de colores de `#1F363D` / `#40798C` al sistema actual (`border-slate-300 text-slate-900 focus:border-slate-900 focus:ring-slate-900/10`, `rounded-xl`, botón `variant="primary"`).
2. Reemplazar el emoji `🔍` por un ícono SVG limpio y asegurar accesibilidad (`aria-label`).

### 6.3 `apps/web/src/features/services/ServiceCard.tsx`
1. Calcular el precio efectivo a mostrar:
   ```ts
   const packagePrices = (service.packages || [])
     .map((p) => Number(p.price))
     .filter((p) => Number.isFinite(p) && p > 0);
   const hasPackages = packagePrices.length > 0;
   const displayPrice = hasPackages ? Math.min(...packagePrices) : service.price;
   ```
2. Cambiar la etiqueta superior del precio: `{hasPackages ? "Desde" : "Precio"}` (usando `displayPrice` en `formatWithReference`).
3. Cambiar el tooltip `title="Identidad KYC Verificada"` (línea 91) por `title="Identidad verificada por WorkIn"`.
4. Si existen paquetes, mostrar un indicador discreto (p. ej. `• {service.packages!.length} paquetes`) junto al tiempo de entrega.

### 6.4 `apps/web/src/features/home/HomePage.tsx`
1. **Eliminar por completo** el bloque `<footer>...</footer>` (líneas 494–571), ya que ahora lo provee `Footer.tsx` global desde `App.tsx`.
2. **Barra Contextual Dinámica para usuarios autenticados** (arriba del Hero si `user` existe):
   - Saludo compacto (`"Hola, {profile?.fullName || 'bienvenido'}"`), acceso rápido a `Mi Panel` (según `activeMode`), `Mis Pedidos` (`/orders`), `Favoritos` (`/favorites`) y acción primaria (`+ Publicar Servicio` si es freelancer o `+ Publicar Encargo` si es cliente).
3. **Hero de Marketplace:**
   - Columna izquierda (7 cols):
     - Badge `{t.brand.escrowBadge}` (*"Tu pago está seguro hasta que apruebes el trabajo"*).
     - H1: `"Encuentra talento digital verificado con pago 100% protegido"` (ES) / `"Hire verified digital talent with 100% protected payments"` (EN).
     - Subtítulo claro sin `"KYC"` ni `"Escrow"` (solo **USDT** como método de pago): *"Conecta con profesionales verificados de Bolivia y LATAM. Paga de forma segura en USDT: tu dinero solo se libera cuando apruebes la entrega."*
     - Buscador `<SearchBar>` o `<form>` cuyo `onSubmit` redirige a `/categories?q=${encodeURIComponent(q)}` (si está vacío, navega a `/categories`).
     - **Chips de búsquedas rápidas** debajo del input (`Desarrollo web`, `Diseño UI/UX`, `Logo y marca`, `App móvil`, `Edición de video`, `Marketing`) que navegan directamente a `/categories?q=<término>`.
   - Columna derecha (5 cols):
     - **Reemplazar la tarjeta de calculadora `Escrow WorkIn · 5% + 5%`** por una tarjeta clara **"Cómo protegemos tu contratación"** (`rounded-3xl bg-slate-900 text-white p-6 space-y-4`):
       1. `1. Elige un servicio o solicita propuesta` — *"Compara paquetes, plazos y reseñas verificadas."*
       2. `2. Tu pago queda resguardado` — *"Paga de forma segura en USDT. WorkIn cuida tu dinero mientras avanza el proyecto."*
       3. `3. Aprueba y libera el pago` — *"El profesional cobra solo cuando recibes y apruebas tu entrega."*
       - Pie discreto: indicador **`Método de pago activo: USDT`** + tasa referencial `1 USD ≈ {exchangeRate.toFixed(2)} BOB` (eliminar las cajas de `QR Simple`, `Tarjeta / Stripe` y `USDC`).
4. **Sección `#como-funciona` (con `id="nosotros"` alias o mantener `id="nosotros"` para compatibilidad con scroll):**
   - Actualizar los 3 pilares a lenguaje cotidiano:
     1. `"Profesionales con identidad verificada"` (sin `"KYC"`).
     2. `"Pago seguro y entregas por etapas"` (sin `"Custodia Escrow"`).
     3. `"Soporte humano y garantía real"` (sin `"anti-evasión"` ni `"reseñas bilaterales"`).
5. **Explora por Categoría:** Mantener grid limpio de `useCategories()`, añadiendo subtítulo claro y enlace a `/categories`.
6. **Estanterías Dinámicas del Marketplace (cero datos ficticios):**
   - Consultar en paralelo:
     - `popularServices`: `useServices({ sortBy: "rating", page: 1, pageSize: 8 })`
     - `recentServices`: `useServices({ sortBy: "recent", page: 1, pageSize: 8 })`
     - `featuredFreelancers`: `useEffect` llamando `getFeaturedFreelancers(supabase, 6)`
   - **Estantería A — Servicios Destacados y Mejor Valorados:** Renderiza hasta 8 `ServiceCard` (con estado vacío limpio invitando a publicar servicio o encargo si aún hay 0).
   - **Estantería B — Profesionales Destacados:** Si `featuredFreelancers.length > 0`, renderiza grid `sm:grid-cols-2 lg:grid-cols-3 gap-5` con `<FreelancerHighlightCard />`.
   - **Estantería C — Recién Publicados en WorkIn:** Mostrar solo aquellos servicios de `recentServices` que no estén ya repetidos en los primeros 4 de `popularServices` (o mostrar la estantería completa cuando haya `> 4` servicios en BD), para evitar pantallas repetitivas con pocos datos.
7. **Banner Híbrido (Proyectos a Medida):** Actualizar textos eliminando `"KYC"` y `"Escrow"`, destacando `"¿Necesitas un proyecto a medida? Publica tu encargo gratis y recibe propuestas"`.

### 6.5 `apps/web/src/features/categories/CategoryPage.tsx` y `apps/web/src/features/search/FilterPanel.tsx`
1. En `CategoryPage.tsx`:
   - Leer estado inicial y cambios desde `useSearchParams()`: `q`, `sort`, `currency`, `min`, `max`, `days`, `rating`, `lang`.
   - Crear helper `updateSearchParams(updates)` que sincroniza URL sin perder otros filtros activos (y navega a `/categories/${slug}?...` si cambia `categorySlug`).
   - Integrar `<SearchBar>` dentro de la cabecera del catálogo prellenado con `q`, para buscar y refinar sin salir de `/categories`.
   - Actualizar descripción de cabecera eliminando `"KYC"` y `"Escrow"`: *"Contrata servicios en Bs. o USD con profesionales verificados y pago protegido hasta tu aprobación."*
   - Añadir **barra de resultados** arriba del grid:
     - Contador real `{totalCount} {totalCount === 1 ? "servicio disponible" : "servicios disponibles"}` (y si hay `q`, mostrar `para "${q}"`).
     - Chips de filtros activos con botón `✕` individual para quitar cada filtro rápido.
     - En móvil (`lg:hidden`): botón `Filtros {activeCount > 0 ? \`(${activeCount})\` : ""}` que abre un modal/drawer limpio con `<FilterPanel />`.
     - Selector inline `Ordenar por` (`Más recientes`, `Mejor valorados`, `Menor precio`, `Mayor precio`) visible en desktop y móvil.
   - Pasar `pageSize: 12` a `useServices(...)` y renderizar botón **`Cargar más servicios`** al final del grid cuando `hasMore === true` (con estado `loading={loadingMore}` y contador `"Mostrando X de Y"`).
2. En `FilterPanel.tsx`:
   - Permitir ocultar el selector `Ordenar por` mediante prop opcional `hideSort?: boolean` (ya que `CategoryPage` lo muestra en la barra superior para acceso inmediato).
   - Mantener los filtros de Categoría, Moneda + Presupuesto Mín/Máx, Idioma, Plazo de entrega y Calificación mínima limpios y accesibles.

---

## 7. Componentes afectados
- `HomePage`, `FreelancerHighlightCard` *(nuevo)*, `CategoryPage`, `FilterPanel`, `SearchBar`, `ServiceCard`.

---

## 8. Restricciones
- **NO** insertar servicios, perfiles ni reseñas inventadas/hardcodeadas cuando la BD devuelva vacío.
- **NO** modificar `Navbar.tsx`, `Footer.tsx`, `ServiceDetail.tsx` ni `services.api.ts`.
- **NO** cambiar colores de marca ni crear nuevas rutas fuera de `/categories` y `/categories/:slug`.

---

## 9. Dependencias
- **Depende de:** Plan 01, Plan 02 (`getFeaturedFreelancers`, paginación en `useServices`, `packages` en `ServiceWithFreelancer`) y Plan 03 (Footer global y Navbar conectado a `/categories?q=`).
- **Paralelizable con:** Plan 05 y Plan 06 (cero archivos en común).

---

## 10. Pruebas necesarias
1. `pnpm build` y `pnpm lint`.
2. Pruebas manuales en escritorio (`1440px`) y móvil (`390px`):
   - Buscar desde Hero en `/` → navega a `/categories?q=...` y refleja el texto en el input del catálogo.
   - Aplicar filtros en `/categories`, recargar la página (`F5`) → los filtros persisten desde la URL.
   - En móvil (`390px`), abrir el drawer de filtros, aplicar uno y cerrarlo sin scroll horizontal.
   - Verificar que `HomePage` ya no tiene doble footer y no contiene `"Escrow"` ni `"KYC"`.

---

## 11. Criterios de aceptación
- `HomePage` muestra barra contextual (si autenticado), Hero orientado a búsqueda con chips populares, 3 pasos de pago seguro, Categorías, Servicios Mejor Valorados, Profesionales Destacados reales, Recién Publicados y CTA de Encargos Abiertos.
- `CategoryPage` sincroniza búsqueda y filtros en URL, incluye drawer móvil, chips activos y paginación progresiva (`loadMore`).
- `ServiceCard` muestra `"Desde"` cuando existen paquetes y `"Identidad verificada"` en lugar de `"KYC"`.
- `grep -inE "escrow|kyc" apps/web/src/features/home/ apps/web/src/features/categories/ apps/web/src/features/search/ apps/web/src/features/services/ServiceCard.tsx` no devuelve texto visible al usuario.

---

## 12. Definición de tarea completada
Todos los archivos de la Sección 5 creados/actualizados, compilación y linter en verde, pruebas responsive en `/` y `/categories` validadas y cero jerga técnica en pantalla.
