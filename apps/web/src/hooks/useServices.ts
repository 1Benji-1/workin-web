import { useEffect, useState, useCallback } from "react";
import type {
  ServiceWithFreelancer,
  ServiceFilterParams,
  ServicePackage,
  CurrencyCode,
} from "@freelance/types";
import { getServices } from "@freelance/api";
import { supabase } from "../shared/lib/supabaseClient";

interface RawServicePackage {
  id: string;
  service_id: string;
  tier: "basico" | "estandar" | "premium";
  title: string;
  description: string;
  price: number | string;
  delivery_days: number;
  revisions: number;
}

interface RawServiceItem {
  id: string;
  freelancer_id: string;
  category_id: string;
  title: string;
  description: string;
  price: number | string;
  currency?: CurrencyCode;
  delivery_days: number;
  cover_image: string | null;
  status: string;
  rating: number | string;
  reviews_count: number;
  created_at: string;
  updated_at: string;
  freelancer?: {
    id?: string;
    full_name?: string | null;
    avatar_url?: string | null;
    headline?: string | null;
    skills?: string[] | null;
    country?: string;
    city?: string | null;
    languages?: string[];
    is_verified?: boolean;
  } | null;
  category?: {
    id?: string;
    name?: string;
    slug?: string;
    icon?: string | null;
  } | null;
  packages?: RawServicePackage[] | null;
}

const TIER_ORDER: Record<string, number> = {
  basico: 0,
  estandar: 1,
  premium: 2,
};

function mapServiceRow(item: RawServiceItem): ServiceWithFreelancer {
  const packages: ServicePackage[] = (item.packages || [])
    .map((pkg) => ({
      id: pkg.id,
      serviceId: pkg.service_id,
      tier: pkg.tier,
      title: pkg.title,
      description: pkg.description,
      price: Number(pkg.price),
      deliveryDays: Number(pkg.delivery_days),
      revisions: Number(pkg.revisions),
    }))
    .sort((a, b) => (TIER_ORDER[a.tier] ?? 99) - (TIER_ORDER[b.tier] ?? 99));

  return {
    id: item.id,
    freelancerId: item.freelancer_id,
    categoryId: item.category_id,
    title: item.title,
    description: item.description,
    price: Number(item.price),
    currency: (item.currency || "BOB") as CurrencyCode,
    deliveryDays: item.delivery_days,
    coverImage: item.cover_image,
    status: item.status as "active" | "paused" | "draft",
    rating: Number(item.rating),
    reviewsCount: item.reviews_count,
    createdAt: item.created_at,
    updatedAt: item.updated_at,
    freelancer: {
      id: item.freelancer?.id || item.freelancer_id,
      fullName: item.freelancer?.full_name || "Freelancer",
      avatarUrl: item.freelancer?.avatar_url || null,
      headline: item.freelancer?.headline || null,
      skills: item.freelancer?.skills || [],
      country: item.freelancer?.country || "BO",
      city: item.freelancer?.city || null,
      languages: item.freelancer?.languages || ["es"],
      isVerified: Boolean(item.freelancer?.is_verified),
    },
    category: {
      id: item.category?.id || item.category_id,
      name: item.category?.name || "General",
      slug: item.category?.slug || "",
      icon: item.category?.icon || "💼",
    },
    packages,
  };
}

export function useServices(filters: ServiceFilterParams = {}) {
  const {
    searchQuery,
    categorySlug,
    minPrice,
    maxPrice,
    currency,
    maxDeliveryDays,
    minRating,
    language,
    sortBy,
    freelancerId,
    page: initialPage,
    pageSize,
    excludeServiceId,
  } = filters;

  const [services, setServices] = useState<ServiceWithFreelancer[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(initialPage ?? 1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPage = useCallback(
    async (targetPage: number, append: boolean) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const activeFilters: ServiceFilterParams = {
          searchQuery,
          categorySlug,
          minPrice,
          maxPrice,
          currency,
          maxDeliveryDays,
          minRating,
          language,
          sortBy,
          freelancerId,
          excludeServiceId,
          ...(pageSize !== undefined ? { page: targetPage, pageSize } : {}),
        };

        const { data, error: sError, count } = await getServices(supabase, activeFilters);
        if (sError) {
          setError(sError.message);
        } else if (data) {
          const mapped = (data as unknown as RawServiceItem[]).map(mapServiceRow);
          setServices((prev) => {
            if (!append) return mapped;
            const seen = new Set(prev.map((s) => s.id));
            return [...prev, ...mapped.filter((s) => !seen.has(s.id))];
          });
          setTotalCount(typeof count === "number" ? count : mapped.length);
          setCurrentPage(targetPage);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Error al cargar servicios");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [
      searchQuery,
      categorySlug,
      minPrice,
      maxPrice,
      currency,
      maxDeliveryDays,
      minRating,
      language,
      sortBy,
      freelancerId,
      pageSize,
      excludeServiceId,
    ]
  );

  useEffect(() => {
    fetchPage(initialPage ?? 1, false);
  }, [fetchPage, initialPage]);

  const hasMore = pageSize !== undefined && services.length < totalCount;

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore || loading) return;
    await fetchPage(currentPage + 1, true);
  }, [hasMore, loadingMore, loading, fetchPage, currentPage]);

  const refetch = useCallback(async () => {
    await fetchPage(1, false);
  }, [fetchPage]);

  return {
    services,
    totalCount,
    hasMore,
    loading,
    loadingMore,
    error,
    loadMore,
    refetch,
  };
}
