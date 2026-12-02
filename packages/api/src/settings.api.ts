import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, PlatformSettings } from "@freelance/types";

export async function getPlatformSettings(
  supabase: SupabaseClient<Database>
): Promise<{ data: PlatformSettings | null; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("platform_settings")
      .select("*")
      .eq("id", "default")
      .single();

    if (error) throw error;

    return {
      data: {
        id: data.id,
        usdToBobRate: Number(data.usd_to_bob_rate) || 6.96,
        clientFeeRate: Number(data.client_fee_rate) || 0.05,
        freelancerFeeRate: Number(data.freelancer_fee_rate) || 0.05,
        autoApproveDays: Number(data.auto_approve_days) || 5,
        reviewRevealDays: Number(data.review_reveal_days) || 7,
        minOrderBob: Number(data.min_order_bob) || 20,
        minOrderUsd: Number(data.min_order_usd) || 5,
        updatedBy: data.updated_by,
        updatedAt: data.updated_at,
      },
      error: null,
    };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Error al cargar configuración de plataforma"),
    };
  }
}

export async function updatePlatformSettings(
  supabase: SupabaseClient<Database>,
  updates: {
    usdToBobRate?: number;
    autoApproveDays?: number;
    reviewRevealDays?: number;
  }
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (supabase as any).rpc("admin_update_platform_settings", {
    p_usd_to_bob_rate: updates.usdToBobRate ?? null,
    p_auto_approve_days: updates.autoApproveDays ?? null,
    p_review_reveal_days: updates.reviewRevealDays ?? null,
  });
}
