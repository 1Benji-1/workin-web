import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  Role,
  CurrencyCode,
  KycStatus,
  AdminDashboardMetrics,
  AdminUserItem,
  AdminPaymentRecord,
  UpdateUserRolePayload,
  DisputeWithDetails,
} from "@freelance/types";
import { resolveOrderDispute } from "./disputes.api";

export async function getAdminDashboardMetrics(
  supabase: SupabaseClient<Database>
): Promise<{ data: AdminDashboardMetrics | null; error: Error | null }> {
  try {
    const { data, error } = await supabase.rpc("get_admin_dashboard_metrics" as unknown as never);
    if (error) throw error;

    return {
      data: data as unknown as AdminDashboardMetrics,
      error: null,
    };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Error al obtener métricas de administración"),
    };
  }
}

export async function getAdminDisputesQueue(
  supabase: SupabaseClient<Database>,
  statusFilter?: string
): Promise<{ data: DisputeWithDetails[] | null; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any)
      .from("disputes")
      .select(`
        id,
        order_id,
        initiator_id,
        respondent_id,
        reason,
        description,
        status,
        created_at,
        updated_at,
        order:orders!disputes_order_id_fkey(
          id,
          title,
          price,
          subtotal,
          client_fee,
          currency,
          status,
          client_id,
          freelancer_id,
          service_id
        ),
        initiator:profiles!disputes_initiator_id_fkey(id, full_name, avatar_url),
        respondent:profiles!disputes_respondent_id_fkey(id, full_name, avatar_url),
        resolution:dispute_resolutions(id, dispute_id, resolver_id, decision, freelancer_percentage, resolution_notes, created_at)
      `)
      .order("created_at", { ascending: false });

    if (statusFilter && statusFilter !== "all") {
      query = query.eq("status", statusFilter);
    }

    const { data, error } = await query;
    if (error) throw error;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const formatted: DisputeWithDetails[] = (data || []).map((row: any) => {
      const order = Array.isArray(row.order) ? row.order[0] : row.order;
      const initiator = Array.isArray(row.initiator) ? row.initiator[0] : row.initiator;
      const respondent = Array.isArray(row.respondent) ? row.respondent[0] : row.respondent;
      const resolution = Array.isArray(row.resolution) ? row.resolution[0] : row.resolution;

      return {
        id: row.id,
        orderId: row.order_id,
        initiatorId: row.initiator_id,
        respondentId: row.respondent_id,
        reason: row.reason,
        description: row.description,
        status: row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        order: order
          ? {
              id: order.id,
              title: order.title,
              price: Number(order.price) || 0,
              subtotal:
                order.subtotal !== null && order.subtotal !== undefined
                  ? Number(order.subtotal)
                  : undefined,
              clientFee:
                order.client_fee !== null && order.client_fee !== undefined
                  ? Number(order.client_fee)
                  : undefined,
              currency: (order.currency || "BOB") as CurrencyCode,
              status: order.status,
              clientId: order.client_id,
              freelancerId: order.freelancer_id,
            }
          : undefined,
        initiator: initiator
          ? { id: initiator.id, fullName: initiator.full_name, avatarUrl: initiator.avatar_url }
          : undefined,
        respondent: respondent
          ? { id: respondent.id, fullName: respondent.full_name, avatarUrl: respondent.avatar_url }
          : undefined,
        resolution: resolution
          ? {
              id: resolution.id,
              disputeId: resolution.dispute_id || row.id,
              resolverId: resolution.resolver_id || "",
              decision: resolution.decision,
              freelancerPercentage: Number(resolution.freelancer_percentage) || 0,
              resolutionNotes: resolution.resolution_notes || "",
              createdAt: resolution.created_at || new Date().toISOString(),
            }
          : null,
      };
    });

    return { data: formatted, error: null };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Error al obtener cola de disputas"),
    };
  }
}

export async function getAdminUsersList(
  supabase: SupabaseClient<Database>,
  searchQuery?: string
): Promise<{ data: AdminUserItem[] | null; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any)
      .from("profiles")
      .select(`
        id,
        full_name,
        avatar_url,
        headline,
        phone,
        phone_verified,
        hourly_rate,
        rating_avg,
        reviews_count,
        kyc_status,
        is_verified,
        is_suspended,
        country,
        city,
        created_at,
        user_roles(role, active)
      `)
      .order("created_at", { ascending: false });

    if (searchQuery && searchQuery.trim().length > 0) {
      query = query.ilike("full_name", `%${searchQuery.trim()}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const formatted: AdminUserItem[] = (data || []).map((row: any) => {
      const rolesList = (row.user_roles || [])
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .filter((r: any) => r.active)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((r: any) => r.role as Role);

      return {
        id: row.id,
        fullName: row.full_name,
        avatarUrl: row.avatar_url,
        headline: row.headline,
        phone: row.phone,
        phoneVerified: Boolean(row.phone_verified),
        hourlyRate: row.hourly_rate ? Number(row.hourly_rate) : null,
        ratingAvg: Number(row.rating_avg) || 0,
        reviewsCount: Number(row.reviews_count) || 0,
        kycStatus: (row.kyc_status || "not_submitted") as KycStatus,
        isVerified: Boolean(row.is_verified),
        isSuspended: Boolean(row.is_suspended),
        country: row.country || "BO",
        city: row.city || null,
        createdAt: row.created_at,
        roles: rolesList,
      };
    });

    return { data: formatted, error: null };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Error al listar usuarios"),
    };
  }
}

export async function getAdminPaymentsList(
  supabase: SupabaseClient<Database>,
  statusFilter?: string
): Promise<{ data: AdminPaymentRecord[] | null; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any)
      .from("escrow_holds")
      .select(`
        id,
        order_id,
        currency,
        subtotal,
        client_fee,
        freelancer_fee,
        amount,
        platform_fee,
        net_amount,
        status,
        created_at,
        released_at,
        order:orders!escrow_holds_order_id_fkey(
          id,
          title,
          client:profiles!orders_client_id_fkey(id, full_name),
          freelancer:profiles!orders_freelancer_id_fkey(id, full_name)
        )
      `)
      .order("created_at", { ascending: false });

    if (statusFilter && statusFilter !== "all") {
      query = query.eq("status", statusFilter);
    }

    const { data, error } = await query;
    if (error) throw error;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const formatted: AdminPaymentRecord[] = (data || []).map((row: any) => {
      const order = Array.isArray(row.order) ? row.order[0] : row.order;
      const client = order?.client
        ? Array.isArray(order.client)
          ? order.client[0]
          : order.client
        : null;
      const freelancer = order?.freelancer
        ? Array.isArray(order.freelancer)
          ? order.freelancer[0]
          : order.freelancer
        : null;

      return {
        id: row.id,
        orderId: row.order_id,
        orderTitle: order?.title || "Pedido sin título",
        clientName: client?.full_name || "Cliente",
        freelancerName: freelancer?.full_name || "Freelancer",
        currency: (row.currency || "BOB") as CurrencyCode,
        subtotal:
          row.subtotal !== null && row.subtotal !== undefined ? Number(row.subtotal) : undefined,
        clientFee: Number(row.client_fee) || 0,
        freelancerFee: Number(row.freelancer_fee) || 0,
        grossAmount: Number(row.amount) || 0,
        platformFee: Number(row.platform_fee) || 0,
        netAmount: Number(row.net_amount) || 0,
        status: row.status,
        heldAt: row.created_at,
        releasedAt: row.released_at,
      };
    });

    return { data: formatted, error: null };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Error al obtener registros de pagos"),
    };
  }
}

export async function updateUserRoleByAdmin(
  supabase: SupabaseClient<Database>,
  payload: UpdateUserRolePayload
): Promise<{ success: boolean; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).rpc("admin_update_user_role", {
      p_user_id: payload.userId,
      p_role: payload.role,
      p_active: payload.active,
    });

    if (error) throw error;
    return { success: true, error: null };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err : new Error("Error al actualizar rol de usuario"),
    };
  }
}

export async function adminToggleUserSuspension(
  supabase: SupabaseClient<Database>,
  userId: string,
  suspend: boolean
): Promise<{ success: boolean; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("profiles")
      .update({ is_suspended: suspend })
      .eq("id", userId);
    if (error) throw error;
    return { success: true, error: null };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err : new Error("Error al cambiar estado de suspensión"),
    };
  }
}

export interface ModerationServiceItem {
  id: string;
  title: string;
  price: number;
  currency: CurrencyCode;
  status: string;
  isModeratedHidden: boolean;
  moderationReason: string | null;
  freelancerName: string;
  createdAt: string;
}

export interface ModerationProjectItem {
  id: string;
  title: string;
  currency: CurrencyCode;
  status: string;
  moderationReason: string | null;
  clientName: string;
  createdAt: string;
}

export async function getModerationCatalog(
  supabase: SupabaseClient<Database>
): Promise<{
  services: ModerationServiceItem[];
  projects: ModerationProjectItem[];
  error: Error | null;
}> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const client = supabase as any;
    const [srvRes, prjRes] = await Promise.all([
      client
        .from("services")
        .select(`
          id, title, price, currency, status, is_moderated_hidden, moderation_reason, created_at,
          freelancer:profiles!services_freelancer_id_fkey(full_name)
        `)
        .order("created_at", { ascending: false })
        .limit(50),
      client
        .from("open_projects")
        .select(`
          id, title, currency, status, moderation_reason, created_at,
          client:profiles!open_projects_client_id_fkey(full_name)
        `)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    if (srvRes.error) throw srvRes.error;
    if (prjRes.error) throw prjRes.error;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const services: ModerationServiceItem[] = (srvRes.data || []).map((s: any) => ({
      id: s.id,
      title: s.title,
      price: Number(s.price),
      currency: (s.currency || "BOB") as CurrencyCode,
      status: s.status,
      isModeratedHidden: Boolean(s.is_moderated_hidden),
      moderationReason: s.moderation_reason || null,
      freelancerName: (Array.isArray(s.freelancer) ? s.freelancer[0] : s.freelancer)?.full_name || "Freelancer",
      createdAt: s.created_at,
    }));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const projects: ModerationProjectItem[] = (prjRes.data || []).map((p: any) => ({
      id: p.id,
      title: p.title,
      currency: (p.currency || "BOB") as CurrencyCode,
      status: p.status,
      moderationReason: p.moderation_reason || null,
      clientName: (Array.isArray(p.client) ? p.client[0] : p.client)?.full_name || "Cliente",
      createdAt: p.created_at,
    }));

    return { services, projects, error: null };
  } catch (err: unknown) {
    return {
      services: [],
      projects: [],
      error: err instanceof Error ? err : new Error("Error al cargar catálogo de moderación"),
    };
  }
}

export async function moderateServiceBySupport(
  supabase: SupabaseClient<Database>,
  serviceId: string,
  hide: boolean,
  reason?: string
): Promise<{ success: boolean; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("services")
      .update({
        is_moderated_hidden: hide,
        moderation_reason: hide ? reason || "Ocultado por Soporte WorkIn" : null,
      })
      .eq("id", serviceId);
    if (error) throw error;
    return { success: true, error: null };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err : new Error("Error al moderar servicio"),
    };
  }
}

export async function moderateProjectBySupport(
  supabase: SupabaseClient<Database>,
  projectId: string,
  hide: boolean,
  reason?: string
): Promise<{ success: boolean; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("open_projects")
      .update({
        status: hide ? "moderated_hidden" : "open",
        moderation_reason: hide ? reason || "Ocultado por Soporte WorkIn" : null,
      })
      .eq("id", projectId);
    if (error) throw error;
    return { success: true, error: null };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err : new Error("Error al moderar proyecto"),
    };
  }
}

export { resolveOrderDispute };
