import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  CurrencyCode,
  OpenProject,
  ProjectProposal,
  MilestonePlanInput,
  PaymentMode,
  MessageAttachment,
} from "@freelance/types";

export interface CreateOpenProjectPayload {
  clientId: string;
  categoryId: string;
  title: string;
  description: string;
  budgetMin?: number | null;
  budgetMax?: number | null;
  currency: CurrencyCode;
  deliveryDays: number;
  preferredLanguage?: string;
  attachments?: MessageAttachment[];
}

export interface SubmitProposalPayload {
  projectId: string;
  freelancerId: string;
  coverLetter: string;
  proposedPrice: number;
  currency: CurrencyCode;
  deliveryDays: number;
  revisionsIncluded?: number;
  paymentMode?: PaymentMode;
  milestonesPlan?: MilestonePlanInput[];
}

export async function getOpenProjects(
  supabase: SupabaseClient<Database>,
  filters?: {
    categorySlug?: string;
    currency?: CurrencyCode;
    searchQuery?: string;
    clientId?: string;
    language?: string;
  }
): Promise<{ data: OpenProject[]; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any)
      .from("open_projects")
      .select(`
        *,
        client:profiles!open_projects_client_id_fkey(id, full_name, avatar_url, country, client_rating_avg, client_reviews_count),
        category:categories!open_projects_category_id_fkey(id, name, slug, icon)
      `)
      .order("created_at", { ascending: false });

    if (filters?.clientId) {
      query = query.eq("client_id", filters.clientId);
    } else {
      query = query.eq("status", "open");
    }

    if (filters?.currency) {
      query = query.eq("currency", filters.currency);
    }
    if (filters?.language) {
      query = query.eq("preferred_language", filters.language);
    }
    if (filters?.searchQuery?.trim()) {
      const term = `%${filters.searchQuery.trim()}%`;
      query = query.or(`title.ilike.${term},description.ilike.${term}`);
    }

    const { data, error } = await query;
    if (error) throw error;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let projects: OpenProject[] = (data || []).map((row: any) => {
      const client = Array.isArray(row.client) ? row.client[0] : row.client;
      const category = Array.isArray(row.category) ? row.category[0] : row.category;
      return {
        id: row.id,
        clientId: row.client_id,
        categoryId: row.category_id,
        title: row.title,
        description: row.description,
        budgetMin: row.budget_min !== null ? Number(row.budget_min) : null,
        budgetMax: row.budget_max !== null ? Number(row.budget_max) : null,
        currency: row.currency,
        deliveryDays: Number(row.delivery_days),
        preferredLanguage: row.preferred_language || "es",
        attachments: Array.isArray(row.attachments) ? row.attachments : [],
        status: row.status,
        moderationReason: row.moderation_reason,
        acceptedProposalId: row.accepted_proposal_id,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        client: client
          ? {
              id: client.id,
              fullName: client.full_name,
              avatarUrl: client.avatar_url,
              country: client.country,
              clientRatingAvg: Number(client.client_rating_avg) || 0,
              clientReviewsCount: Number(client.client_reviews_count) || 0,
            }
          : null,
        category: category
          ? {
              id: category.id,
              name: category.name,
              slug: category.slug,
              icon: category.icon,
            }
          : null,
      };
    });

    if (filters?.categorySlug) {
      projects = projects.filter((p) => p.category?.slug === filters.categorySlug);
    }

    return { data: projects, error: null };
  } catch (err: unknown) {
    return {
      data: [],
      error: err instanceof Error ? err : new Error("Error al listar proyectos abiertos"),
    };
  }
}

export async function getOpenProjectById(
  supabase: SupabaseClient<Database>,
  projectId: string
): Promise<{ data: OpenProject | null; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: row, error } = await (supabase as any)
      .from("open_projects")
      .select(`
        *,
        client:profiles!open_projects_client_id_fkey(id, full_name, avatar_url, country, client_rating_avg, client_reviews_count),
        category:categories!open_projects_category_id_fkey(id, name, slug, icon)
      `)
      .eq("id", projectId)
      .single();

    if (error) throw error;
    if (!row) return { data: null, error: null };

    const client = Array.isArray(row.client) ? row.client[0] : row.client;
    const category = Array.isArray(row.category) ? row.category[0] : row.category;

    return {
      data: {
        id: row.id,
        clientId: row.client_id,
        categoryId: row.category_id,
        title: row.title,
        description: row.description,
        budgetMin: row.budget_min !== null ? Number(row.budget_min) : null,
        budgetMax: row.budget_max !== null ? Number(row.budget_max) : null,
        currency: row.currency,
        deliveryDays: Number(row.delivery_days),
        preferredLanguage: row.preferred_language || "es",
        attachments: Array.isArray(row.attachments) ? row.attachments : [],
        status: row.status,
        moderationReason: row.moderation_reason,
        acceptedProposalId: row.accepted_proposal_id,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        client: client
          ? {
              id: client.id,
              fullName: client.full_name,
              avatarUrl: client.avatar_url,
              country: client.country,
              clientRatingAvg: Number(client.client_rating_avg) || 0,
              clientReviewsCount: Number(client.client_reviews_count) || 0,
            }
          : null,
        category: category
          ? {
              id: category.id,
              name: category.name,
              slug: category.slug,
              icon: category.icon,
            }
          : null,
      },
      error: null,
    };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Error al cargar proyecto"),
    };
  }
}

export async function createOpenProject(
  supabase: SupabaseClient<Database>,
  payload: CreateOpenProjectPayload
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (supabase as any)
    .from("open_projects")
    .insert({
      client_id: payload.clientId,
      category_id: payload.categoryId,
      title: payload.title.trim(),
      description: payload.description.trim(),
      budget_min: payload.budgetMin ?? null,
      budget_max: payload.budgetMax ?? null,
      currency: payload.currency,
      delivery_days: payload.deliveryDays,
      preferred_language: payload.preferredLanguage || "es",
      attachments: payload.attachments || [],
    })
    .select()
    .single();
}

export async function getProposalsByProject(
  supabase: SupabaseClient<Database>,
  projectId: string
): Promise<{ data: ProjectProposal[]; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("project_proposals")
      .select(`
        *,
        freelancer:profiles!project_proposals_freelancer_id_fkey(
          id, full_name, avatar_url, headline, rating_avg, reviews_count, is_verified, country, city
        )
      `)
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const list: ProjectProposal[] = (data || []).map((row: any) => {
      const fl = Array.isArray(row.freelancer) ? row.freelancer[0] : row.freelancer;
      return {
        id: row.id,
        projectId: row.project_id,
        freelancerId: row.freelancer_id,
        coverLetter: row.cover_letter,
        proposedPrice: Number(row.proposed_price),
        currency: row.currency,
        deliveryDays: Number(row.delivery_days),
        revisionsIncluded: Number(row.revisions_included) || 2,
        paymentMode: row.payment_mode || "single",
        milestonesPlan: Array.isArray(row.milestones_plan) ? row.milestones_plan : [],
        status: row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        freelancer: fl
          ? {
              id: fl.id,
              fullName: fl.full_name,
              avatarUrl: fl.avatar_url,
              headline: fl.headline,
              ratingAvg: Number(fl.rating_avg) || 0,
              reviewsCount: Number(fl.reviews_count) || 0,
              isVerified: Boolean(fl.is_verified),
              country: fl.country,
              city: fl.city,
            }
          : null,
      };
    });

    return { data: list, error: null };
  } catch (err: unknown) {
    return {
      data: [],
      error: err instanceof Error ? err : new Error("Error al cargar postulaciones"),
    };
  }
}

export async function submitProjectProposal(
  supabase: SupabaseClient<Database>,
  payload: SubmitProposalPayload
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (supabase as any)
    .from("project_proposals")
    .insert({
      project_id: payload.projectId,
      freelancer_id: payload.freelancerId,
      cover_letter: payload.coverLetter.trim(),
      proposed_price: payload.proposedPrice,
      currency: payload.currency,
      delivery_days: payload.deliveryDays,
      revisions_included: payload.revisionsIncluded ?? 2,
      payment_mode: payload.paymentMode || "single",
      milestones_plan: payload.milestonesPlan || [],
    })
    .select()
    .single();
}

export async function acceptProjectProposal(
  supabase: SupabaseClient<Database>,
  proposalId: string
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (supabase as any).rpc("accept_project_proposal", {
    p_proposal_id: proposalId,
  });
}
