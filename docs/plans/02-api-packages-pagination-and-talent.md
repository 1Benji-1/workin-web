# Plan 02 — Capa API y Hooks para Paquetes de Servicios, Paginación y Profesionales Destacados

> **Ola:** 1 (Fundamentos — Paralelizable con Plan 01)
> **Prioridad:** P0 (Crítica)

---

## 1. Objetivo
Extender `@freelance/types`, `@freelance/api` y el hook `useServices` para habilitar, **sin ninguna migración SQL ni cambio de backend**:
1. Lectura y escritura completa de paquetes escalonados (`Básico`, `Estándar`, `Premium`) sobre la tabla existente `public.service_packages`.
2. Paginación progresiva con conteo exacto (`totalCount`, `hasMore`, `loadMore`) en el catálogo de servicios.
3. Consulta pública de **Profesionales Destacados** sobre la vista existente `public.public_profiles`.

---

## 2. Contexto necesario
- En PostgreSQL ya existe `public.service_packages` (`id`, `service_id`, `tier` in `('basico','estandar','premium')`, `title`, `description`, `price`, `delivery_days`, `revisions`, `unique(service_id, tier)`) con políticas RLS públicas de lectura y de escritura para el dueño del servicio (`20260917180000_services_tables.sql`).
- En PostgreSQL ya existe la vista `public.public_profiles` con `GRANT SELECT ON public.public_profiles TO anon, authenticated` (`20261122000100_v3_core_schema_kyc_marketplace.sql`), que oculta teléfono, wallet Solana y cuentas suspendidas.
- Actualmente `getServices` en `packages/api/src/services.api.ts` no selecciona `service_packages`, no pagina ni devuelve conteo, y no existe `upsertServicePackages` para editar paquetes al actualizar un servicio. Tampoco existe `getFeaturedFreelancers`.

---

## 3. Estado actual
- `packages/types/src/index.ts`: `ServiceFilterParams` (líneas 193–204) no incluye `page` ni `pageSize`. `ServiceWithFreelancer` ya declara `packages?: ServicePackage[]`.
- `packages/api/src/services.api.ts`:
  - `getServices()` trae todas las filas sin `.range()` ni `{ count: "exact" }` y no hace join a `packages:service_packages(*)`.
  - `createService()` acepta `packagesData`, pero `updateService()` no tiene acompañante para actualizar/reemplazar paquetes existentes.
- `packages/api/src/kyc.api.ts`: exporta `getPublicFreelancerProfile(supabase, freelancerId)` consultando `public_profiles`, pero no tiene función para listar múltiples profesionales destacados.
- `apps/web/src/hooks/useServices.ts`: no mapea `packages`, ni expone `totalCount`, `hasMore`, `loadingMore` ni `loadMore`.

---

## 4. Resultado esperado
- `getServices()` devuelve servicios con `packages` incluidos y soporta paginación opcional (`page`, `pageSize`) devolviendo `count` exacto de Supabase.
- `upsertServicePackages()` permite crear, actualizar o limpiar los paquetes (`basico`, `estandar`, `premium`) de un servicio existente de forma idempotente y segura bajo RLS.
- `getFeaturedFreelancers()` devuelve perfiles públicos reales de profesionales (priorizando verificados, mejor calificación y reseñas) para el Home y descubrimiento.
- `useServices()` mantiene retrocompatibilidad total con todas las llamadas actuales y añade `totalCount`, `hasMore`, `loadingMore` y `loadMore()`.

---

## 5. Archivos que deben crearse o modificarse
- **Modificar:** `packages/types/src/index.ts`
- **Modificar:** `packages/api/src/services.api.ts`
- **Modificar:** `packages/api/src/kyc.api.ts`
- **Modificar:** `apps/web/src/hooks/useServices.ts`

*(No tocar migraciones SQL ni archivos fuera de esta lista).*

---

## 6. Instrucciones técnicas detalladas

### 6.1 `packages/types/src/index.ts`
1. En `ServiceFilterParams` (líneas 193–204), añadir propiedades opcionales:
   ```ts
   page?: number;
   pageSize?: number;
   excludeServiceId?: string;
   ```
   *(Permite tanto paginación como obtener "servicios similares" excluyendo el servicio actual).*

### 6.2 `packages/api/src/services.api.ts`
1. En `getServices(supabase, filters)`:
   - Incluir `packages:service_packages(id, service_id, tier, title, description, price, delivery_days, revisions)` dentro del `.select(...)`.
   - Pasar `{ count: "exact" }` en `.select(\`...\`, { count: "exact" })`.
   - Si `filters.excludeServiceId` está definido, encadenar `.neq("id", filters.excludeServiceId)`.
   - Si `filters.page !== undefined && filters.pageSize !== undefined` (y **solo si no hay filtro client-side `filters.language`**; si hay `filters.language`, aplicar slice tras filtrar y calcular `count` filtrado para mantener exactitud):
     - Calcular `from = (Math.max(1, filters.page) - 1) * filters.pageSize` y `to = from + filters.pageSize - 1`.
     - Aplicar `query = query.range(from, to)`.
   - Retornar `res` (preservando `{ data, error, count }`).
2. Añadir y exportar `upsertServicePackages`:
   ```ts
   export async function upsertServicePackages(
     supabase: SupabaseClient<Database>,
     serviceId: string,
     packagesData: Omit<ServicePackageInsertPayload, "service_id">[]
   ): Promise<{ error: Error | null }>
   ```
   - Si `packagesData.length === 0`: eliminar paquetes existentes del servicio (`supabase.from("service_packages").delete().eq("service_id", serviceId)`).
   - Si `packagesData.length > 0`:
     - Hacer `.upsert(rows, { onConflict: "service_id,tier" })` con los tiers enviados.
     - Eliminar cualquier tier previo que ya no esté incluido en `packagesData` (p. ej. si el usuario pasó de 3 paquetes a 1) usando `.delete().eq("service_id", serviceId).not("tier", "in", \`(${keptTiers.join(",")})\`)`.
   - Retornar `{ error: error ? new Error(error.message) : null }`.
   *(Nota: `packages/api/src/index.ts` ya hace `export * from "./services.api"`, así que quedará re-exportada automáticamente).*

### 6.3 `packages/api/src/kyc.api.ts`
1. Añadir y exportar `getFeaturedFreelancers`:
   ```ts
   export async function getFeaturedFreelancers(
     supabase: SupabaseClient<Database>,
     limit = 6
   ): Promise<{ data: PublicFreelancerProfile[]; error: Error | null }>
   ```
2. Implementación:
   - Consultar `public_profiles` (`select("*")`), filtrar por perfiles con perfil profesional activo (`.or("is_verified.eq.true,headline.not.is.null")`), ordenar por:
     1. `is_verified` descendente
     2. `rating_avg` descendente
     3. `reviews_count` descendente
     4. `created_at` descendente
   - Aplicar `.limit(limit)`.
   - Mapear cada fila con un helper compartido `mapPublicProfileRow(row)` reutilizado también por `getPublicFreelancerProfile` para evitar duplicación de código.
   *(Nota: `packages/api/src/index.ts` ya hace `export * from "./kyc.api"`, por lo que se exportará automáticamente).*

### 6.4 `apps/web/src/hooks/useServices.ts`
1. Extender `RawServiceItem` con:
   ```ts
   packages?: Array<{
     id: string;
     service_id: string;
     tier: "basico" | "estandar" | "premium";
     title: string;
     description: string;
     price: number | string;
     delivery_days: number;
     revisions: number;
   }> | null;
   ```
2. Definir orden determinístico de paquetes `const TIER_ORDER = { basico: 0, estandar: 1, premium: 2 }` y mapear `packages` a `ServicePackage[]` en cada `ServiceWithFreelancer`.
3. Mantener la firma `useServices(filters: ServiceFilterParams = {})` 100% compatible hacia atrás:
   - Si se pasa `pageSize`, gestionar internamente estado `currentPage` (iniciando en `1`, reseteándose a `1` cuando cambien los filtros), acumulando resultados al llamar `loadMore()`.
   - Exponer en el objeto de retorno:
     ```ts
     return {
       services,
       totalCount,
       hasMore,
       loading,
       loadingMore,
       error,
       loadMore,
       refetch: fetchServices,
     };
     ```
   - Si NO se pasa `pageSize`, `totalCount` equivale a `services.length` y `hasMore` es `false` (cero cambios de comportamiento en consumidores actuales).

---

## 7. Componentes afectados
- Consumidores directos en planes posteriores: `HomePage` (Plan 04), `CategoryPage` (Plan 04), `ServiceCard` (Plan 04), `ServiceDetail` (Plan 05), `ServiceForm` (Plan 05), `PublicFreelancerProfilePage` (Plan 05).

---

## 8. Restricciones
- **NO** crear migraciones SQL ni modificar políticas RLS.
- **NO** romper firmas ni tipos existentes de `getServices`, `createService`, `updateService`, `getPublicFreelancerProfile` ni `useServices`.
- **NO** devolver datos ficticios/fallback hardcodeados si la tabla o vista devuelve `[]`.

---

## 9. Dependencias
- **Depende de:** Ningún plan previo (Ola 1).
- **Bloquea a:** Plan 04 y Plan 05.

---

## 10. Pruebas necesarias
1. Ejecutar `pnpm build` para validar tipos entre `@freelance/types`, `@freelance/api` y `apps/web`.
2. Ejecutar `pnpm lint`.
3. Verificar con una consulta simple (o en runtime contra Supabase local en `http://127.0.0.1:55321`) que:
   - `getServices(supabase, { page: 1, pageSize: 12 })` retorna `error: null`, array `data` y `count` numérico.
   - `getFeaturedFreelancers(supabase, 6)` retorna `error: null` sin requerir sesión iniciada (acceso `anon`).

---

## 11. Criterios de aceptación
- `ServiceFilterParams` incluye `page`, `pageSize` y `excludeServiceId`.
- `getServices` devuelve `packages` y `count` exacto, y respeta paginación.
- `upsertServicePackages` y `getFeaturedFreelancers` están exportadas desde `@freelance/api`.
- `useServices` mapea `packages` ordenados (`basico → estandar → premium`) y expone `totalCount`, `hasMore`, `loadingMore` y `loadMore`.
- `pnpm build` y `pnpm lint` pasan sin errores.

---

## 12. Definición de tarea completada
Todos los cambios en los 4 archivos especificados compilan sin errores ni warnings nuevos, mantienen compatibilidad total con las pantallas existentes y están listos para ser consumidos por los Planes 04 y 05.
