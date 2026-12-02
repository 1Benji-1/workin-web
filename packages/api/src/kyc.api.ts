import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  FreelancerVerification,
  PublicFreelancerProfile,
  PortfolioItem,
  SubmitKycPayload,
  AvailabilityStatus,
  KycStatus,
} from "@freelance/types";

/**
 * Obtiene la solicitud KYC actual del freelancer autenticado.
 */
export async function getMyKycVerification(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<{ data: FreelancerVerification | null; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("freelancer_verifications")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return { data: null, error: null };

    return {
      data: {
        id: data.id,
        userId: data.user_id,
        documentType: data.document_type,
        documentNumber: data.document_number,
        country: data.country,
        city: data.city,
        universityOrInstitution: data.university_or_institution,
        documentFrontUrl: data.document_front_url,
        documentBackUrl: data.document_back_url,
        selfieUrl: data.selfie_url,
        status: data.status,
        reviewerId: data.reviewer_id,
        rejectionReason: data.rejection_reason,
        submittedAt: data.submitted_at,
        reviewedAt: data.reviewed_at,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
      error: null,
    };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Error al consultar estado KYC"),
    };
  }
}

/**
 * Envía o reenvía la solicitud de verificación KYC del freelancer.
 */
export async function submitFreelancerKyc(
  supabase: SupabaseClient<Database>,
  payload: SubmitKycPayload
): Promise<{ data: unknown; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any).rpc("submit_freelancer_kyc", {
      p_document_type: payload.documentType,
      p_document_number: payload.documentNumber,
      p_country: payload.country,
      p_city: payload.city,
      p_document_front_url: payload.documentFrontUrl,
      p_document_back_url: payload.documentBackUrl || null,
      p_selfie_url: payload.selfieUrl || null,
      p_university_or_institution: payload.universityOrInstitution || null,
    });

    if (error) throw error;
    return { data, error: null };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Error al enviar solicitud KYC"),
    };
  }
}

/**
 * Cola de revisiones KYC para Soporte / Admin.
 */
export async function getKycVerificationQueue(
  supabase: SupabaseClient<Database>,
  statusFilter?: "all" | "pending" | "approved" | "rejected"
): Promise<{ data: FreelancerVerification[]; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any)
      .from("freelancer_verifications")
      .select(`
        *,
        user:profiles!freelancer_verifications_user_id_fkey(
          id,
          full_name,
          avatar_url,
          headline,
          languages
        )
      `)
      .order("submitted_at", { ascending: false });

    if (statusFilter && statusFilter !== "all") {
      query = query.eq("status", statusFilter);
    }

    const { data, error } = await query;
    if (error) throw error;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const list: FreelancerVerification[] = (data || []).map((row: any) => {
      const usr = Array.isArray(row.user) ? row.user[0] : row.user;
      return {
        id: row.id,
        userId: row.user_id,
        documentType: row.document_type,
        documentNumber: row.document_number,
        country: row.country,
        city: row.city,
        universityOrInstitution: row.university_or_institution,
        documentFrontUrl: row.document_front_url,
        documentBackUrl: row.document_back_url,
        selfieUrl: row.selfie_url,
        status: row.status,
        reviewerId: row.reviewer_id,
        rejectionReason: row.rejection_reason,
        submittedAt: row.submitted_at,
        reviewedAt: row.reviewed_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        user: usr
          ? {
              id: usr.id,
              fullName: usr.full_name,
              avatarUrl: usr.avatar_url,
              headline: usr.headline,
              languages: usr.languages || ["es"],
            }
          : null,
      };
    });

    return { data: list, error: null };
  } catch (err: unknown) {
    return {
      data: [],
      error: err instanceof Error ? err : new Error("Error al listar solicitudes KYC"),
    };
  }
}

/**
 * Aprobar o rechazar una verificación KYC (Soporte / Admin).
 */
export async function reviewFreelancerKyc(
  supabase: SupabaseClient<Database>,
  verificationId: string,
  decision: "approved" | "rejected",
  rejectionReason?: string
): Promise<{ data: unknown; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any).rpc("review_freelancer_kyc", {
      p_verification_id: verificationId,
      p_decision: decision,
      p_rejection_reason: rejectionReason || null,
    });

    if (error) throw error;
    return { data, error: null };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Error al revisar solicitud KYC"),
    };
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPublicProfileRow(data: any): PublicFreelancerProfile {
  return {
    id: data.id,
    fullName: data.full_name,
    avatarUrl: data.avatar_url,
    headline: data.headline,
    bio: data.bio,
    hourlyRate: data.hourly_rate ? Number(data.hourly_rate) : null,
    skills: data.skills || [],
    portfolio: (Array.isArray(data.portfolio) ? data.portfolio : []) as PortfolioItem[],
    country: data.country || "BO",
    city: data.city || null,
    languages: data.languages || ["es"],
    education: data.education || null,
    availability: (data.availability || "available") as AvailabilityStatus,
    responseTimeHours: Number(data.response_time_hours) || 2,
    kycStatus: (data.kyc_status || "not_submitted") as KycStatus,
    isVerified: Boolean(data.is_verified),
    ratingAvg: Number(data.rating_avg) || 0,
    reviewsCount: Number(data.reviews_count) || 0,
    clientRatingAvg: Number(data.client_rating_avg) || 0,
    clientReviewsCount: Number(data.client_reviews_count) || 0,
    createdAt: data.created_at,
  };
}

/**
 * Obtiene el perfil público del freelancer accesible sin login (/freelancers/:id).
 */
export async function getPublicFreelancerProfile(
  supabase: SupabaseClient<Database>,
  freelancerId: string
): Promise<{ data: PublicFreelancerProfile | null; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("public_profiles")
      .select("*")
      .eq("id", freelancerId)
      .single();

    if (error) throw error;
    if (!data) return { data: null, error: null };

    return {
      data: mapPublicProfileRow(data),
      error: null,
    };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("No se encontró el perfil del freelancer"),
    };
  }
}

/**
 * Obtiene profesionales públicos destacados (verificados y con perfil completo) para el Marketplace.
 */
export async function getFeaturedFreelancers(
  supabase: SupabaseClient<Database>,
  limit = 6
): Promise<{ data: PublicFreelancerProfile[]; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("public_profiles")
      .select("*")
      .or("is_verified.eq.true,headline.not.is.null")
      .order("is_verified", { ascending: false })
      .order("rating_avg", { ascending: false })
      .order("reviews_count", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;

    return {
      data: (data || []).map(mapPublicProfileRow),
      error: null,
    };
  } catch (err: unknown) {
    return {
      data: [],
      error: err instanceof Error ? err : new Error("Error al cargar profesionales destacados"),
    };
  }
}
