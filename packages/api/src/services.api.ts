import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  ServiceFilterParams,
  TablesInsert,
  TablesUpdate,
} from "@freelance/types";

export type ServiceInsertPayload = TablesInsert<"services">;
export type ServiceUpdatePayload = TablesUpdate<"services">;
export type ServicePackageInsertPayload = TablesInsert<"service_packages">;

export async function getServices(
  supabase: SupabaseClient<Database>,
  filters: ServiceFilterParams = {}
) {
  const categoryJoin = filters.categorySlug
    ? "category:categories!inner!services_category_id_fkey(id, name, slug, icon)"
    : "category:categories!services_category_id_fkey(id, name, slug, icon)";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query = (supabase as any)
    .from("services")
    .select(
      `
      *,
      freelancer:profiles!services_freelancer_id_fkey(id, full_name, avatar_url, headline, skills, country, city, languages, is_verified),
      ${categoryJoin},
      packages:service_packages(id, service_id, tier, title, description, price, delivery_days, revisions)
    `,
      { count: "exact" }
    );

  if (filters.freelancerId) {
    query = query.eq("freelancer_id", filters.freelancerId);
  } else {
    query = query.eq("status", "active").eq("is_moderated_hidden", false);
  }

  if (filters.excludeServiceId) {
    query = query.neq("id", filters.excludeServiceId);
  }

  if (filters.categorySlug) {
    query = query.eq("category.slug", filters.categorySlug);
  }

  if (filters.currency) {
    query = query.eq("currency", filters.currency);
  }

  if (filters.minPrice !== undefined && filters.minPrice > 0) {
    query = query.gte("price", filters.minPrice);
  }
  if (filters.maxPrice !== undefined && filters.maxPrice > 0) {
    query = query.lte("price", filters.maxPrice);
  }

  if (filters.maxDeliveryDays !== undefined && filters.maxDeliveryDays > 0) {
    query = query.lte("delivery_days", filters.maxDeliveryDays);
  }

  if (filters.minRating !== undefined && filters.minRating > 0) {
    query = query.gte("rating", filters.minRating);
  }

  if (filters.searchQuery && filters.searchQuery.trim()) {
    const term = `%${filters.searchQuery.trim()}%`;
    query = query.or(`title.ilike.${term},description.ilike.${term}`);
  }

  if (filters.sortBy === "rating") {
    query = query.order("rating", { ascending: false }).order("reviews_count", { ascending: false });
  } else if (filters.sortBy === "price_asc") {
    query = query.order("price", { ascending: true });
  } else if (filters.sortBy === "price_desc") {
    query = query.order("price", { ascending: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const useServerRange =
    !filters.language && filters.page !== undefined && filters.pageSize !== undefined;

  if (useServerRange) {
    const safePage = Math.max(1, filters.page!);
    const safeSize = Math.max(1, filters.pageSize!);
    const from = (safePage - 1) * safeSize;
    const to = from + safeSize - 1;
    query = query.range(from, to);
  }

  const res = await query;

  // Filtro de idioma del freelancer (en cliente sobre resultado para evitar inner join complejo con array)
  if (!res.error && res.data && filters.language) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filtered = res.data.filter((row: any) => {
      const fl = Array.isArray(row.freelancer) ? row.freelancer[0] : row.freelancer;
      const langs: string[] = Array.isArray(fl?.languages) ? fl.languages : ["es"];
      return langs.includes(filters.language!);
    });
    res.count = filtered.length;
    if (filters.page !== undefined && filters.pageSize !== undefined) {
      const safePage = Math.max(1, filters.page);
      const safeSize = Math.max(1, filters.pageSize);
      const from = (safePage - 1) * safeSize;
      res.data = filtered.slice(from, from + safeSize);
    } else {
      res.data = filtered;
    }
  }

  return res;
}

export async function getServicesByCategory(
  supabase: SupabaseClient<Database>,
  categoryId: string
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (supabase as any)
    .from("services")
    .select(`
      *,
      freelancer:profiles!services_freelancer_id_fkey(id, full_name, avatar_url, headline, skills, country, city, languages, is_verified),
      category:categories!services_category_id_fkey(id, name, slug, icon),
      packages:service_packages(id, service_id, tier, title, description, price, delivery_days, revisions)
    `)
    .eq("category_id", categoryId)
    .eq("status", "active")
    .eq("is_moderated_hidden", false)
    .order("created_at", { ascending: false });
}

export async function getServicesByFreelancer(
  supabase: SupabaseClient<Database>,
  freelancerId: string
) {
  return supabase
    .from("services")
    .select(`
      *,
      category:categories!services_category_id_fkey(id, name, slug, icon),
      packages:service_packages(*)
    `)
    .eq("freelancer_id", freelancerId)
    .order("created_at", { ascending: false });
}

export async function getServiceById(
  supabase: SupabaseClient<Database>,
  serviceId: string
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (supabase as any)
    .from("services")
    .select(`
      *,
      freelancer:profiles!services_freelancer_id_fkey(id, full_name, avatar_url, headline, bio, skills, country, city, languages, is_verified, response_time_hours, rating:rating_avg),
      category:categories!services_category_id_fkey(id, name, slug, icon),
      packages:service_packages(*)
    `)
    .eq("id", serviceId)
    .single();
}

export async function createService(
  supabase: SupabaseClient<Database>,
  serviceData: ServiceInsertPayload,
  packagesData?: Omit<ServicePackageInsertPayload, "service_id">[]
) {
  const { data: newService, error: serviceError } = await supabase
    .from("services")
    .insert(serviceData)
    .select()
    .single();

  if (serviceError || !newService) {
    return { data: null, error: serviceError };
  }

  if (packagesData && packagesData.length > 0) {
    const packagesToInsert = packagesData.map((pkg) => ({
      ...pkg,
      service_id: newService.id,
    }));

    const { error: pkgError } = await supabase.from("service_packages").insert(packagesToInsert);
    if (pkgError) {
      return { data: newService, error: pkgError };
    }
  }

  return { data: newService, error: null };
}

export async function upsertServicePackages(
  supabase: SupabaseClient<Database>,
  serviceId: string,
  packagesData: Omit<ServicePackageInsertPayload, "service_id">[]
): Promise<{ error: Error | null }> {
  try {
    if (!packagesData || packagesData.length === 0) {
      const { error } = await supabase
        .from("service_packages")
        .delete()
        .eq("service_id", serviceId);
      return { error: error ? new Error(error.message) : null };
    }

    const rows = packagesData.map((pkg) => ({
      ...pkg,
      service_id: serviceId,
    }));

    const { error: upsertErr } = await supabase
      .from("service_packages")
      .upsert(rows, { onConflict: "service_id,tier" });

    if (upsertErr) {
      return { error: new Error(upsertErr.message) };
    }

    const keptTiers = packagesData.map((p) => p.tier);
    const { error: cleanupErr } = await supabase
      .from("service_packages")
      .delete()
      .eq("service_id", serviceId)
      .not("tier", "in", `(${keptTiers.join(",")})`);

    return { error: cleanupErr ? new Error(cleanupErr.message) : null };
  } catch (err: unknown) {
    return {
      error: err instanceof Error ? err : new Error("Error al guardar paquetes del servicio"),
    };
  }
}

export async function updateService(
  supabase: SupabaseClient<Database>,
  serviceId: string,
  updates: ServiceUpdatePayload
) {
  return supabase
    .from("services")
    .update(updates)
    .eq("id", serviceId)
    .select()
    .single();
}

export async function deleteService(
  supabase: SupabaseClient<Database>,
  serviceId: string
) {
  return supabase.from("services").delete().eq("id", serviceId);
}
