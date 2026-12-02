import React, { useState } from "react";
import type { ReviewWithDetails } from "@freelance/types";
import { replyToReview } from "@freelance/api";
import { supabase } from "../../shared/lib/supabaseClient";
import { RatingStars } from "./RatingStars";
import { Button, Badge } from "@freelance/ui";

interface ReviewsListProps {
  reviews: ReviewWithDetails[];
  loading?: boolean;
  emptyMessage?: string;
  currentUserId?: string;
  onReplySuccess?: (reviewId: string, reply: string) => void;
}

export const ReviewsList: React.FC<ReviewsListProps> = ({
  reviews,
  loading = false,
  emptyMessage = "Aún no hay reseñas registradas.",
  currentUserId,
  onReplySuccess,
}) => {
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<string>("");
  const [submittingReply, setSubmittingReply] = useState<boolean>(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const handleSendReply = async (reviewId: string) => {
    if (!replyText.trim()) return;
    setSubmittingReply(true);
    setReplyError(null);

    try {
      const { success, error } = await replyToReview(supabase, reviewId, replyText);
      if (error) {
        setReplyError(error.message);
      } else if (success) {
        onReplySuccess?.(reviewId, replyText);
        setReplyingReviewId(null);
        setReplyText("");
      }
    } catch (err: unknown) {
      setReplyError(err instanceof Error ? err.message : "Error al enviar respuesta");
    } finally {
      setSubmittingReply(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-slate-400 text-xs">
        Cargando reseñas...
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="text-center py-10 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
        <span className="text-3xl">⭐</span>
        <p className="mt-2 text-sm font-semibold text-slate-700">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((rev) => {
        const isFromFreelancer = rev.reviewerRole === "freelancer";
        const author = isFromFreelancer ? rev.freelancer : rev.client;
        const isFreelancerRecipient =
          !isFromFreelancer && currentUserId === rev.freelancerId;
        const canReply = isFreelancerRecipient && !rev.freelancerReply && rev.isPublished !== false;

        return (
          <div
            key={rev.id}
            className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center overflow-hidden font-bold text-sm shrink-0">
                  {author?.avatarUrl ? (
                    <img
                      src={author.avatarUrl}
                      alt={author.fullName || "Usuario"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{(author?.fullName || "U")[0].toUpperCase()}</span>
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {author?.fullName || (isFromFreelancer ? "Freelancer" : "Cliente")}
                    </span>
                    <Badge variant={isFromFreelancer ? "indigo" : "emerald"} size="sm">
                      {isFromFreelancer ? "Freelancer → Cliente" : "✓ Orden Verificada"}
                    </Badge>
                    {rev.isPublished === false && (
                      <Badge variant="warning" size="sm">
                        ⏳ Privada hasta ambas reseñas o 7 días
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <RatingStars rating={rev.rating} size="sm" />
                    <span className="text-xs text-slate-400">
                      {new Date(rev.createdAt).toLocaleDateString("es-BO", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              </div>

              {rev.service?.title && (
                <span className="text-xs text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100 self-start sm:self-center">
                  {rev.service.title}
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm leading-relaxed text-slate-700 whitespace-pre-line">
              {rev.comment}
            </p>

            {rev.freelancerReply && (
              <div className="pl-4 border-l-2 border-emerald-500 bg-slate-50 p-3.5 rounded-r-xl space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">💬 Respuesta del Freelancer</span>
                  {rev.freelancerRepliedAt && (
                    <span className="text-[10px] text-slate-400">
                      {new Date(rev.freelancerRepliedAt).toLocaleDateString("es-BO")}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 italic">"{rev.freelancerReply}"</p>
              </div>
            )}

            {canReply && (
              <div className="pt-1">
                {replyingReviewId === rev.id ? (
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                    <textarea
                      rows={2}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Escribe una respuesta pública profesional..."
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-slate-900"
                      disabled={submittingReply}
                    />
                    {replyError && <p className="text-xs text-rose-600">{replyError}</p>}
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setReplyingReviewId(null);
                          setReplyText("");
                        }}
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        loading={submittingReply}
                        disabled={submittingReply || !replyText.trim()}
                        onClick={() => handleSendReply(rev.id)}
                      >
                        Publicar Respuesta
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setReplyingReviewId(rev.id);
                      setReplyText("");
                      setReplyError(null);
                    }}
                    className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    💬 Responder públicamente
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
