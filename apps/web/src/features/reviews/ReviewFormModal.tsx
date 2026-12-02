import React, { useState } from "react";
import { Button, Modal } from "@freelance/ui";
import { createReview } from "@freelance/api";
import { validateReviewInput, getRatingLabel } from "@freelance/core";
import { supabase } from "../../shared/lib/supabaseClient";
import { RatingStars } from "./RatingStars";
import type { Review, ReviewerRole } from "@freelance/types";

interface ReviewFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  clientId: string;
  freelancerId: string;
  reviewerRole?: ReviewerRole;
  serviceId?: string | null;
  orderTitle: string;
  freelancerName: string;
  counterpartName?: string;
  onSuccess?: (review: Review) => void;
}

export const ReviewFormModal: React.FC<ReviewFormModalProps> = ({
  isOpen,
  onClose,
  orderId,
  clientId,
  freelancerId,
  reviewerRole = "client",
  serviceId,
  orderTitle,
  freelancerName,
  counterpartName,
  onSuccess,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [errors, setErrors] = useState<string[]>([]);

  const targetName = counterpartName || freelancerName;
  const isClientReviewing = reviewerRole === "client";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);

    const validation = validateReviewInput(rating, comment);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await createReview(supabase, {
        orderId,
        clientId,
        freelancerId,
        reviewerRole,
        serviceId,
        rating,
        comment,
      });

      if (error) {
        setErrors([error.message]);
      } else if (data) {
        onSuccess?.(data);
        setComment("");
        onClose();
      }
    } catch (err: unknown) {
      setErrors([err instanceof Error ? err.message : "Error al enviar la reseña"]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isClientReviewing
          ? "Calificar al Freelancer"
          : "Calificar al Cliente"
      }
      subtitle={`Orden: ${orderTitle} · Contraparte: ${targetName}`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600">
          🔒 <strong>Valoración transparente:</strong> Tu calificación permanecerá privada hasta que{" "}
          <strong>{targetName}</strong> también deje la suya o automáticamente al cumplirse{" "}
          <strong>7 días</strong>.
        </div>

        <div className="text-center bg-amber-50/60 rounded-xl border border-amber-200/70 p-4">
          <p className="text-xs font-semibold text-slate-700 mb-2">
            {isClientReviewing
              ? "¿Cómo calificarías el trabajo y comunicación del freelancer?"
              : "¿Cómo calificarías la claridad y trato del cliente?"}
          </p>
          <div className="flex justify-center">
            <RatingStars
              rating={rating}
              size="lg"
              interactive
              onRatingChange={(newRating) => setRating(newRating)}
            />
          </div>
          <p className="text-sm font-bold text-amber-700 mt-2">
            {rating} estrellas — {getRatingLabel(rating)}
          </p>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1.5">
            <label htmlFor="review-comment" className="text-xs font-semibold text-slate-700">
              Tu reseña verificada
            </label>
            <span className="text-[11px] text-slate-400">
              {comment.length}/2000 (mínimo 5)
            </span>
          </div>
          <textarea
            id="review-comment"
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Comparte detalles concretos sobre comunicación, puntualidad y cumplimiento..."
            className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:border-slate-900 resize-none"
            disabled={loading}
          />
        </div>

        {errors.length > 0 && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 space-y-1">
            {errors.map((err, idx) => (
              <p key={idx}>• {err}</p>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="emerald"
            loading={loading}
            disabled={loading || comment.trim().length < 5}
          >
            Enviar Calificación
          </Button>
        </div>
      </form>
    </Modal>
  );
};
