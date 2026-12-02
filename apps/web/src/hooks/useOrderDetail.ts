import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../shared/context/AuthContext";
import {
  getOrderById,
  activateOrderPayment,
  submitOrderDelivery,
  requestOrderRevision,
  requestOrConfirmMutualCancel,
  toggleRequirementCompleted,
  addOrderRequirement,
  getEscrowByOrderId,
  processSimulatedEscrowPayment,
  releaseEscrowPayment,
} from "@freelance/api";
import { supabase } from "../shared/lib/supabaseClient";
import type {
  OrderWithDetails,
  CurrencyCode,
  PaymentMode,
  MilestoneStatus,
  MessageAttachment,
} from "@freelance/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapOrderDetail(item: any, escrowData: OrderWithDetails["escrowHold"]): OrderWithDetails {
  const milestones = Array.isArray(item.milestones)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ? item.milestones.map((m: any) => ({
        id: m.id,
        orderId: m.order_id,
        position: Number(m.position),
        title: m.title,
        description: m.description,
        subtotal: Number(m.subtotal),
        clientFee: Number(m.client_fee),
        freelancerFee: Number(m.freelancer_fee),
        totalCharged: Number(m.total_charged),
        freelancerNet: Number(m.freelancer_net),
        currency: (m.currency || item.currency || "BOB") as CurrencyCode,
        deliveryDays: Number(m.delivery_days),
        status: m.status as MilestoneStatus,
        deliveredAt: m.delivered_at,
        autoApproveAt: m.auto_approve_at,
        completedAt: m.completed_at,
        createdAt: m.created_at,
        updatedAt: m.updated_at,
      }))
    : [];

  const deliveries = Array.isArray(item.deliveries)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ? item.deliveries.map((d: any) => ({
        id: d.id,
        orderId: d.order_id,
        milestoneId: d.milestone_id || null,
        senderId: d.sender_id,
        notes: d.notes,
        attachments: Array.isArray(d.attachments) ? (d.attachments as MessageAttachment[]) : [],
        externalLinks: Array.isArray(d.external_links) ? (d.external_links as string[]) : [],
        status: d.status as "submitted" | "approved" | "changes_requested",
        revisionFeedback: d.revision_feedback || null,
        createdAt: d.created_at,
      }))
    : [];

  return {
    id: item.id,
    clientId: item.client_id,
    freelancerId: item.freelancer_id,
    serviceId: item.service_id,
    packageId: item.package_id,
    projectId: item.project_id || null,
    proposalId: item.proposal_id || null,
    title: item.title,
    description: item.description,
    currency: (item.currency || "BOB") as CurrencyCode,
    subtotal:
      item.subtotal !== null && item.subtotal !== undefined
        ? Number(item.subtotal)
        : item.freelancer_price !== null && item.freelancer_price !== undefined
        ? Number(item.freelancer_price)
        : null,
    clientFee:
      item.client_fee !== null && item.client_fee !== undefined
        ? Number(item.client_fee)
        : null,
    freelancerFee:
      item.freelancer_fee !== null && item.freelancer_fee !== undefined
        ? Number(item.freelancer_fee)
        : null,
    price: item.price !== null && item.price !== undefined ? Number(item.price) : null,
    freelancerPrice:
      item.freelancer_price !== null && item.freelancer_price !== undefined
        ? Number(item.freelancer_price)
        : null,
    commissionAmount:
      item.commission_amount !== null && item.commission_amount !== undefined
        ? Number(item.commission_amount)
        : null,
    paymentMode: (item.payment_mode || "single") as PaymentMode,
    revisionsIncluded: item.revisions_included ?? 2,
    revisionsUsed: item.revisions_used ?? 0,
    autoApproveAt: item.auto_approve_at || null,
    cancelRequestedBy: item.cancel_requested_by || null,
    cancelReason: item.cancel_reason || null,
    deliveryDays: item.delivery_days,
    status: item.status,
    agreedAt: item.agreed_at,
    paymentActivatedAt: item.payment_activated_at,
    deliveryDueDate: item.delivery_due_date,
    deliveredAt: item.delivered_at,
    completedAt: item.completed_at,
    createdAt: item.created_at,
    updatedAt: item.updated_at,
    client: {
      id: item.client?.id || item.client_id,
      fullName: item.client?.full_name || "Cliente",
      avatarUrl: item.client?.avatar_url || null,
    },
    freelancer: {
      id: item.freelancer?.id || item.freelancer_id,
      fullName: item.freelancer?.full_name || "Freelancer",
      avatarUrl: item.freelancer?.avatar_url || null,
      headline: item.freelancer?.headline || null,
    },
    service: item.service
      ? {
          id: item.service.id,
          title: item.service.title,
          coverImage: item.service.cover_image || null,
          category: item.service.category
            ? {
                name: item.service.category.name,
                icon: item.service.category.icon || null,
              }
            : null,
        }
      : null,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    requirements: (item.requirements || []).map((r: any) => ({
      id: r.id,
      orderId: r.order_id,
      description: r.description,
      isCompleted: r.is_completed,
      createdAt: r.created_at,
    })),
    milestones,
    deliveries,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    statusHistory: (item.status_history || []).map((h: any) => ({
      id: h.id,
      orderId: h.order_id,
      previousStatus: h.previous_status,
      newStatus: h.new_status,
      changedBy: h.changed_by,
      comment: h.comment,
      createdAt: h.created_at,
      changer: h.changer
        ? {
            id: h.changer.id,
            fullName: h.changer.full_name || "Usuario",
            avatarUrl: h.changer.avatar_url || null,
          }
        : null,
    })),
    escrowHold: escrowData || null,
  };
}

export function useOrderDetail(orderId: string | undefined) {
  const { user } = useAuth();
  const [order, setOrder] = useState<OrderWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchOrderDetail = useCallback(
    async (silent = false) => {
      if (!orderId) {
        setOrder(null);
        setLoading(false);
        return;
      }

      if (!silent) setLoading(true);
      setError(null);
      try {
        const [{ data, error: sErr }, { data: escrowData }] = await Promise.all([
          getOrderById(supabase, orderId),
          getEscrowByOrderId(supabase, orderId),
        ]);

        if (sErr) {
          setError(sErr.message);
        } else if (data) {
          setOrder(mapOrderDetail(data, escrowData || null));
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Error al cargar la orden");
      } finally {
        setLoading(false);
      }
    },
    [orderId]
  );

  useEffect(() => {
    fetchOrderDetail();
  }, [fetchOrderDetail]);

  useEffect(() => {
    if (!orderId) return;

    const channel = supabase
      .channel(`order_realtime_${orderId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `id=eq.${orderId}` },
        () => fetchOrderDetail(true)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "order_milestones", filter: `order_id=eq.${orderId}` },
        () => fetchOrderDetail(true)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "order_deliveries", filter: `order_id=eq.${orderId}` },
        () => fetchOrderDetail(true)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "escrow_holds", filter: `order_id=eq.${orderId}` },
        () => fetchOrderDetail(true)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "order_status_history", filter: `order_id=eq.${orderId}` },
        () => fetchOrderDetail(true)
      )
      .subscribe();

    const handleVisible = () => {
      if (document.visibilityState === "visible") fetchOrderDetail(true);
    };
    window.addEventListener("focus", handleVisible);
    document.addEventListener("visibilitychange", handleVisible);

    const pollInterval = setInterval(() => {
      if (document.visibilityState === "visible") fetchOrderDetail(true);
    }, 6000);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener("focus", handleVisible);
      document.removeEventListener("visibilitychange", handleVisible);
      clearInterval(pollInterval);
    };
  }, [orderId, fetchOrderDetail]);

  const activatePayment = async (freelancerPrice: number, currency: CurrencyCode = "BOB") => {
    if (!order || !user) return { success: false, error: "No autorizado" };
    setActionLoading(true);
    try {
      const { error: aErr } = await activateOrderPayment(
        supabase,
        order.id,
        freelancerPrice,
        currency
      );
      if (aErr) throw aErr;
      await fetchOrderDetail();
      return { success: true, error: null };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : "Error al activar pago" };
    } finally {
      setActionLoading(false);
    }
  };

  const depositEscrowPayment = async (
    paymentMethod = "qr_bolivia",
    milestoneId?: string | null
  ) => {
    if (!order || !user) return { success: false, error: "No autorizado" };
    setActionLoading(true);
    try {
      const { data, error: payErr } = await processSimulatedEscrowPayment(
        supabase,
        order.id,
        paymentMethod,
        milestoneId || null
      );
      if (payErr) throw payErr;
      await fetchOrderDetail();
      return { success: true, data, error: null };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Error al depositar en custodia",
      };
    } finally {
      setActionLoading(false);
    }
  };

  const submitDelivery = async (payload: {
    notes: string;
    attachments?: MessageAttachment[];
    externalLinks?: string[];
    milestoneId?: string | null;
  }) => {
    if (!order || !user) return { success: false, error: "No autorizado" };
    setActionLoading(true);
    try {
      const { error: dErr } = await submitOrderDelivery(supabase, {
        orderId: order.id,
        notes: payload.notes,
        attachments: payload.attachments,
        externalLinks: payload.externalLinks,
        milestoneId: payload.milestoneId || null,
      });
      if (dErr) throw dErr;
      await fetchOrderDetail();
      return { success: true, error: null };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : "Error al enviar entrega" };
    } finally {
      setActionLoading(false);
    }
  };

  const requestRevision = async (feedback: string, milestoneId?: string | null) => {
    if (!order || !user) return { success: false, error: "No autorizado" };
    setActionLoading(true);
    try {
      const { error: revErr } = await requestOrderRevision(
        supabase,
        order.id,
        feedback,
        milestoneId || null
      );
      if (revErr) throw revErr;
      await fetchOrderDetail();
      return { success: true, error: null };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Error al solicitar cambios",
      };
    } finally {
      setActionLoading(false);
    }
  };

  const approveDelivery = async (
    comment?: string,
    milestoneId?: string | null,
    isAutoApprove = false
  ) => {
    if (!order || !user) return { success: false, error: "No autorizado" };
    setActionLoading(true);
    try {
      const { error: relErr } = await releaseEscrowPayment(
        supabase,
        order.id,
        comment,
        milestoneId || null,
        isAutoApprove
      );
      if (relErr) throw relErr;
      await fetchOrderDetail();
      return { success: true, error: null };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Error al liberar fondos de Escrow",
      };
    } finally {
      setActionLoading(false);
    }
  };

  const mutualCancel = async (reason?: string) => {
    if (!order || !user) return { success: false, error: "No autorizado" };
    setActionLoading(true);
    try {
      const { data, error: cErr } = await requestOrConfirmMutualCancel(
        supabase,
        order.id,
        reason
      );
      if (cErr) throw cErr;
      await fetchOrderDetail();
      return { success: true, data, error: null };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Error al cancelar la orden",
      };
    } finally {
      setActionLoading(false);
    }
  };

  const toggleRequirement = async (requirementId: string, currentVal: boolean) => {
    try {
      await toggleRequirementCompleted(supabase, requirementId, !currentVal);
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              requirements: prev.requirements.map((r) =>
                r.id === requirementId ? { ...r, isCompleted: !currentVal } : r
              ),
            }
          : null
      );
      return { success: true };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : "Error" };
    }
  };

  const addRequirement = async (description: string) => {
    if (!order) return { success: false };
    try {
      const { data, error: rErr } = await addOrderRequirement(supabase, order.id, description);
      if (rErr) throw rErr;
      if (data) {
        setOrder((prev) =>
          prev
            ? {
                ...prev,
                requirements: [
                  ...prev.requirements,
                  {
                    id: data.id,
                    orderId: data.order_id,
                    description: data.description,
                    isCompleted: data.is_completed,
                    createdAt: data.created_at,
                  },
                ],
              }
            : null
        );
      }
      return { success: true };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : "Error" };
    }
  };

  return {
    order,
    loading,
    error,
    actionLoading,
    refetch: fetchOrderDetail,
    activatePayment,
    depositEscrowPayment,
    submitDelivery,
    requestRevision,
    approveDelivery,
    mutualCancel,
    toggleRequirement,
    addRequirement,
  };
}
