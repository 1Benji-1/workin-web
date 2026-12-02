import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, FavoriteItem } from "@freelance/types";

export async function getUserFavorites(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<{ data: FavoriteItem[]; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("favorites")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const list: FavoriteItem[] = (data || []).map((r: any) => ({
      id: r.id,
      userId: r.user_id,
      serviceId: r.service_id,
      freelancerId: r.freelancer_id,
      createdAt: r.created_at,
    }));

    return { data: list, error: null };
  } catch (err: unknown) {
    return {
      data: [],
      error: err instanceof Error ? err : new Error("Error al cargar favoritos"),
    };
  }
}

export async function toggleFavoriteService(
  supabase: SupabaseClient<Database>,
  userId: string,
  serviceId: string
): Promise<{ isFavorite: boolean; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const client = supabase as any;
    const { data: existing } = await client
      .from("favorites")
      .select("id")
      .eq("user_id", userId)
      .eq("service_id", serviceId)
      .maybeSingle();

    if (existing?.id) {
      const { error } = await client.from("favorites").delete().eq("id", existing.id);
      if (error) throw error;
      return { isFavorite: false, error: null };
    }

    const { error } = await client
      .from("favorites")
      .insert({ user_id: userId, service_id: serviceId });
    if (error) throw error;
    return { isFavorite: true, error: null };
  } catch (err: unknown) {
    return {
      isFavorite: false,
      error: err instanceof Error ? err : new Error("Error al actualizar favorito"),
    };
  }
}

export async function toggleFavoriteFreelancer(
  supabase: SupabaseClient<Database>,
  userId: string,
  freelancerId: string
): Promise<{ isFavorite: boolean; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const client = supabase as any;
    const { data: existing } = await client
      .from("favorites")
      .select("id")
      .eq("user_id", userId)
      .eq("freelancer_id", freelancerId)
      .maybeSingle();

    if (existing?.id) {
      const { error } = await client.from("favorites").delete().eq("id", existing.id);
      if (error) throw error;
      return { isFavorite: false, error: null };
    }

    const { error } = await client
      .from("favorites")
      .insert({ user_id: userId, freelancer_id: freelancerId });
    if (error) throw error;
    return { isFavorite: true, error: null };
  } catch (err: unknown) {
    return {
      isFavorite: false,
      error: err instanceof Error ? err : new Error("Error al actualizar freelancer favorito"),
    };
  }
}
