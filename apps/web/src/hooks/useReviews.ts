import { useState, useEffect, useCallback, useMemo } from "react";
import type { ReviewWithDetails, RatingSummary, Review } from "@freelance/types";
import {
  getReviewsByFreelancer,
  getReviewsByService,
  getReviewsByOrderId,
} from "@freelance/api";
import { calculateAverageRating } from "@freelance/core";
import { supabase } from "../shared/lib/supabaseClient";

interface UseReviewsOptions {
  freelancerId?: string;
  serviceId?: string;
  orderId?: string;
  autoFetch?: boolean;
}

export function useReviews({
  freelancerId,
  serviceId,
  orderId,
  autoFetch = true,
}: UseReviewsOptions) {
  const [reviews, setReviews] = useState<ReviewWithDetails[]>([]);
  const [orderReviews, setOrderReviews] = useState<ReviewWithDetails[]>([]);
  const [loading, setLoading] = useState<boolean>(Boolean(autoFetch));
  const [error, setError] = useState<string | null>(null);

  const fetchReviews = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        if (orderId) {
          const { data, error: ordErr } = await getReviewsByOrderId(supabase, orderId);
          if (ordErr) throw ordErr;
          setOrderReviews(data);
        }

        if (freelancerId) {
          const { data, error: fErr } = await getReviewsByFreelancer(supabase, freelancerId);
          if (fErr) throw fErr;
          setReviews(data);
        } else if (serviceId) {
          const { data, error: sErr } = await getReviewsByService(supabase, serviceId);
          if (sErr) throw sErr;
          setReviews(data);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Error al cargar reseñas");
      } finally {
        setLoading(false);
      }
    },
    [freelancerId, serviceId, orderId]
  );

  useEffect(() => {
    if (autoFetch && (freelancerId || serviceId || orderId)) {
      fetchReviews();
    }
  }, [autoFetch, freelancerId, serviceId, orderId, fetchReviews]);

  useEffect(() => {
    if (!autoFetch || (!freelancerId && !serviceId && !orderId)) return;

    const channelName = `reviews_realtime_${orderId || freelancerId || serviceId}`;
    const channel = supabase
      .channel(channelName)
      .on("postgres_changes", { event: "*", schema: "public", table: "reviews" }, () => {
        fetchReviews(true);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [autoFetch, freelancerId, serviceId, orderId, fetchReviews]);

  const summary: RatingSummary = useMemo(() => {
    const published = reviews.filter((r) => r.isPublished !== false);
    return calculateAverageRating(published.map((r) => r.rating));
  }, [reviews]);

  const handleReviewCreated = useCallback(
    (_newReview?: Review) => {
      void _newReview;
      fetchReviews();
    },
    [fetchReviews]
  );

  const handleReplyAdded = useCallback((reviewId: string, reply: string) => {
    const nowIso = new Date().toISOString();
    setReviews((prev) =>
      prev.map((r) =>
        r.id === reviewId ? { ...r, freelancerReply: reply, freelancerRepliedAt: nowIso } : r
      )
    );
    setOrderReviews((prev) =>
      prev.map((r) =>
        r.id === reviewId ? { ...r, freelancerReply: reply, freelancerRepliedAt: nowIso } : r
      )
    );
  }, []);

  const orderReview =
    orderReviews.find((r) => r.reviewerRole === "client") || orderReviews[0] || null;

  return {
    reviews,
    orderReview,
    orderReviews,
    summary,
    loading,
    error,
    refetch: fetchReviews,
    handleReviewCreated,
    handleReplyAdded,
  };
}
