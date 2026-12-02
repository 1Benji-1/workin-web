import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  ReviewWithDetails,
  CreateReviewPayload,
  Review,
  ReviewerRole,
} from "@freelance/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapReviewWithDetails(row: any): ReviewWithDetails {
  const client = Array.isArray(row.client) ? row.client[0] : row.client;
  const freelancer = Array.isArray(row.freelancer) ? row.freelancer[0] : row.freelancer;
  const service = Array.isArray(row.service) ? row.service[0] : row.service;
  const order = Array.isArray(row.order) ? row.order[0] : row.order;

  return {
    id: row.id,
    orderId: row.order_id,
    clientId: row.client_id,
    freelancerId: row.freelancer_id,
    reviewerId: row.reviewer_id || row.client_id,
    revieweeId: row.reviewee_id || row.freelancer_id,
    reviewerRole: (row.reviewer_role || "client") as ReviewerRole,
    serviceId: row.service_id,
    rating: row.rating,
    comment: row.comment,
    freelancerReply: row.freelancer_reply,
    freelancerRepliedAt: row.freelancer_replied_at,
    isPublished: row.is_published !== undefined ? Boolean(row.is_published) : true,
    publishAt: row.publish_at || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    client: client
      ? {
          id: client.id,
          fullName: client.full_name,
          avatarUrl: client.avatar_url,
        }
      : null,
    freelancer: freelancer
      ? {
          id: freelancer.id,
          fullName: freelancer.full_name,
          avatarUrl: freelancer.avatar_url,
          headline: freelancer.headline,
        }
      : null,
    service: service
      ? {
          id: service.id,
          title: service.title,
        }
      : null,
    order: order
      ? {
          id: order.id,
          title: order.title,
          price: order.price,
          currency: order.currency || "BOB",
          completedAt: order.completed_at,
        }
      : null,
  };
}

const REVIEW_DETAILS_SELECT = `
  id,
  order_id,
  client_id,
  freelancer_id,
  reviewer_id,
  reviewee_id,
  reviewer_role,
  service_id,
  rating,
  comment,
  freelancer_reply,
  freelancer_replied_at,
  is_published,
  publish_at,
  created_at,
  updated_at,
  client:profiles!reviews_client_id_fkey(id, full_name, avatar_url),
  freelancer:profiles!reviews_freelancer_id_fkey(id, full_name, avatar_url, headline),
  service:services!reviews_service_id_fkey(id, title),
  order:orders!reviews_order_id_fkey(id, title, price, currency, completed_at)
`;

/**
 * Registra una reseña bilateral (Cliente → Freelancer o Freelancer → Cliente).
 */
export async function createReview(
  supabase: SupabaseClient<Database>,
  payload: CreateReviewPayload
): Promise<{ data: Review | null; error: Error | null }> {
  try {
    const role: ReviewerRole = payload.reviewerRole || "client";
    const reviewerId = role === "client" ? payload.clientId : payload.freelancerId;
    const revieweeId = role === "client" ? payload.freelancerId : payload.clientId;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("reviews")
      .insert({
        order_id: payload.orderId,
        client_id: payload.clientId,
        freelancer_id: payload.freelancerId,
        reviewer_id: reviewerId,
        reviewee_id: revieweeId,
        reviewer_role: role,
        service_id: payload.serviceId || null,
        rating: payload.rating,
        comment: payload.comment.trim(),
      })
      .select()
      .single();

    if (error) throw error;
    return {
      data: {
        id: data.id,
        orderId: data.order_id,
        clientId: data.client_id,
        freelancerId: data.freelancer_id,
        reviewerId: data.reviewer_id,
        revieweeId: data.reviewee_id,
        reviewerRole: data.reviewer_role,
        serviceId: data.service_id,
        rating: data.rating,
        comment: data.comment,
        freelancerReply: data.freelancer_reply,
        freelancerRepliedAt: data.freelancer_replied_at,
        isPublished: Boolean(data.is_published),
        publishAt: data.publish_at,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
      error: null,
    };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Error desconocido al crear reseña"),
    };
  }
}

/**
 * Obtiene TODAS las reseñas visibles vinculadas a una orden (bilaterales).
 */
export async function getReviewsByOrderId(
  supabase: SupabaseClient<Database>,
  orderId: string
): Promise<{ data: ReviewWithDetails[]; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("reviews")
      .select(REVIEW_DETAILS_SELECT)
      .eq("order_id", orderId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return { data: (data || []).map(mapReviewWithDetails), error: null };
  } catch (err: unknown) {
    return {
      data: [],
      error: err instanceof Error ? err : new Error("Error al obtener reseñas de la orden"),
    };
  }
}

/**
 * Compatibilidad: obtiene la reseña principal del cliente para una orden.
 */
export async function getReviewByOrderId(
  supabase: SupabaseClient<Database>,
  orderId: string
): Promise<{ data: ReviewWithDetails | null; error: Error | null }> {
  const { data, error } = await getReviewsByOrderId(supabase, orderId);
  if (error) return { data: null, error };
  const clientRev = data.find((r) => r.reviewerRole === "client") || data[0] || null;
  return { data: clientRev, error: null };
}

/**
 * Obtiene todas las reseñas publicadas recibidas por un freelancer (de clientes).
 */
export async function getReviewsByFreelancer(
  supabase: SupabaseClient<Database>,
  freelancerId: string
): Promise<{ data: ReviewWithDetails[]; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("reviews")
      .select(REVIEW_DETAILS_SELECT)
      .eq("freelancer_id", freelancerId)
      .eq("reviewer_role", "client")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return { data: (data || []).map(mapReviewWithDetails), error: null };
  } catch (err: unknown) {
    return {
      data: [],
      error: err instanceof Error ? err : new Error("Error al obtener reseñas del freelancer"),
    };
  }
}

/**
 * Obtiene todas las reseñas asociadas a un servicio específico.
 */
export async function getReviewsByService(
  supabase: SupabaseClient<Database>,
  serviceId: string
): Promise<{ data: ReviewWithDetails[]; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("reviews")
      .select(REVIEW_DETAILS_SELECT)
      .eq("service_id", serviceId)
      .eq("reviewer_role", "client")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return { data: (data || []).map(mapReviewWithDetails), error: null };
  } catch (err: unknown) {
    return {
      data: [],
      error: err instanceof Error ? err : new Error("Error al obtener reseñas del servicio"),
    };
  }
}

/**
 * Permite al freelancer responder públicamente sobre una reseña recibida.
 */
export async function replyToReview(
  supabase: SupabaseClient<Database>,
  reviewId: string,
  reply: string
): Promise<{ success: boolean; error: Error | null }> {
  try {
    const { error } = await supabase
      .from("reviews")
      .update({
        freelancer_reply: reply.trim(),
        freelancer_replied_at: new Date().toISOString(),
      })
      .eq("id", reviewId);

    if (error) throw error;
    return { success: true, error: null };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err : new Error("Error al responder la reseña"),
    };
  }
}
