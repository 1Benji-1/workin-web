import React, { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import type {
  CurrencyCode,
  OrderMilestone,
  OrderStatus,
  PaymentProviderType,
  MessageAttachment,
  DisputeRefundDestination,
  ReviewerRole,
} from "@freelance/types";
import { useAuth } from "../../shared/context/AuthContext";
import { useOrderDetail } from "../../hooks/useOrderDetail";
import { useDispute } from "../../hooks/useDispute";
import { OrderStatusTimeline } from "./OrderStatusTimeline";
import { RequirementsChecklist } from "./RequirementsChecklist";
import { PaymentModal, EscrowStatusBadge } from "../payments";
import { DisputeModal, DisputeThread } from "../disputes";
import { ReviewFormModal, ReviewsList } from "../reviews";
import { useReviews } from "../../hooks/useReviews";
import { getOrCreateConversation } from "@freelance/api";
import { supabase } from "../../shared/lib/supabaseClient";
import { uploadMediaFile } from "../../shared/lib/storage";
import {
  canFreelancerActivatePayment,
  canFreelancerDeliver,
  canClientApprove,
  canClientRequestRevision,
  canOpenDispute,
  canLeaveBilateralReview,
  calculateSplitFees,
  getAutoApproveCountdown,
  getOrderStatusMeta,
  formatCurrency,
} from "@freelance/core";
import { Card, Button, Badge, Modal } from "@freelance/ui";
import { SetFinalPricePanel } from "./SetFinalPricePanel";

const MILESTONE_STATUS_LABELS: Record<string, string> = {
  pendiente: "Pendiente",
  esperando_pago: "Pendiente de pago",
  en_progreso: "En desarrollo",
  entregado: "Entregado",
  aprobado: "Aprobado",
  en_disputa: "En mediación",
  cancelado: "Cancelado",
};

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, roles } = useAuth();
  const {
    order,
    loading,
    error,
    actionLoading,
    activatePayment,
    depositEscrowPayment,
    submitDelivery,
    requestRevision,
    approveDelivery,
    mutualCancel,
    toggleRequirement,
    addRequirement,
    refetch: refetchOrder,
  } = useOrderDetail(id);

  const {
    dispute,
    createDispute,
    postMessage,
    resolveDispute: executeResolveDispute,
    refetchDispute,
  } = useDispute(id);

  const { orderReviews, handleReviewCreated, handleReplyAdded } = useReviews({ orderId: id });

  // Modals & local states
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [deliveryTargetMilestone, setDeliveryTargetMilestone] = useState<OrderMilestone | null>(null);
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [deliveryFiles, setDeliveryFiles] = useState<MessageAttachment[]>([]);
  const [deliveryLinksText, setDeliveryLinksText] = useState("");
  const [uploadingDeliveryFile, setUploadingDeliveryFile] = useState(false);

  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [revisionTargetMilestone, setRevisionTargetMilestone] = useState<OrderMilestone | null>(null);
  const [revisionFeedback, setRevisionFeedback] = useState("");

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentTargetMilestone, setPaymentTargetMilestone] = useState<OrderMilestone | null>(null);

  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);

  const [actionBanner, setActionBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setActionBanner({ type, text });
    setTimeout(() => setActionBanner(null), 6000);
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">
        <span className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin mr-2" />
        Cargando detalles del acuerdo...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-xl mx-auto p-8 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Orden no encontrada</h2>
        <p className="text-xs text-slate-500">
          {error || "La orden solicitada no existe o no tienes permisos para visualizarla."}
        </p>
        <Link to="/orders">
          <Button variant="outline">Ver Mis Pedidos</Button>
        </Link>
      </div>
    );
  }

  const orderCurrency = (order.currency || "BOB") as CurrencyCode;
  const isClient = user?.id === order.clientId;
  const isFreelancer = user?.id === order.freelancerId;
  const isMilestones = order.paymentMode === "milestones" && (order.milestones?.length || 0) > 0;

  const baseSubtotal =
    order.subtotal ?? order.freelancerPrice ?? (order.price ? order.price / 1.05 : 0);
  const split = calculateSplitFees(baseSubtotal);
  const revisionsIncluded = order.revisionsIncluded ?? 2;
  const revisionsUsed = order.revisionsUsed ?? 0;

  const canActivate = user
    ? canFreelancerActivatePayment(order.status, order.freelancerId, user.id)
    : false;
  const canDeliver =
    !isMilestones && user
      ? canFreelancerDeliver(order.status, order.freelancerId, user.id)
      : false;
  const canApprove =
    !isMilestones && user ? canClientApprove(order.status, order.clientId, user.id) : false;
  const canRequestRev =
    !isMilestones && user
      ? canClientRequestRevision(
          order.status,
          order.clientId,
          user.id,
          revisionsUsed,
          revisionsIncluded
        )
      : false;
  const canDispute = user
    ? canOpenDispute(order.status, order.clientId, order.freelancerId, user.id)
    : false;
  const existingReviewerRoles: ReviewerRole[] = orderReviews
    .map((r) => r.reviewerRole)
    .filter((r): r is ReviewerRole => r === "client" || r === "freelancer");
  const bilateralReview = user
    ? canLeaveBilateralReview(
        order.status,
        order.clientId,
        order.freelancerId,
        user.id,
        existingReviewerRoles
      )
    : { canReview: false, role: null as ReviewerRole | null };
  const canReview = bilateralReview.canReview;

  const autoApproveInfo =
    order.status === "entregado" ? getAutoApproveCountdown(order.autoApproveAt) : null;

  const canCancelFree = ["pendiente_acuerdo", "acordado", "esperando_pago"].includes(order.status);
  const canMutualCancel = order.status === "en_progreso";
  const counterpartRequestedCancel = Boolean(
    order.cancelRequestedBy && user && order.cancelRequestedBy !== user.id
  );
  const iRequestedCancel = Boolean(
    order.cancelRequestedBy && user && order.cancelRequestedBy === user.id
  );

  // Handlers
  const handleActivatePayment = async (freelancerPrice: number, currency: CurrencyCode) => {
    const res = await activatePayment(freelancerPrice, currency);
    if (res.success) {
      showToast("success", "¡Precio confirmado y pago protegido habilitado para el cliente!");
    } else if (res.error) {
      showToast("error", res.error);
    }
  };

  const handleConfirmPayment = async (
    paymentMethod: PaymentProviderType,
    milestoneId?: string | null
  ) => {
    const res = await depositEscrowPayment(paymentMethod, milestoneId);
    if (res.success) {
      showToast(
        "success",
        "¡Pago protegido confirmado! Tu dinero está seguro y el proyecto ya está en marcha."
      );
    }
    return res;
  };

  const handleDeliveryFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDeliveryFile(true);
    const res = await uploadMediaFile(file, "deliveries");
    setUploadingDeliveryFile(false);
    if (res.url) {
      setDeliveryFiles((prev) => [
        ...prev,
        { name: res.name, url: res.url, size: res.size, type: file.type },
      ]);
    }
  };

  const handleDeliverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const externalLinks = deliveryLinksText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const res = await submitDelivery({
      notes: deliveryNotes,
      attachments: deliveryFiles,
      externalLinks,
      milestoneId: deliveryTargetMilestone?.id || null,
    });

    if (res.success) {
      setShowDeliveryModal(false);
      setDeliveryTargetMilestone(null);
      setDeliveryNotes("");
      setDeliveryFiles([]);
      setDeliveryLinksText("");
      showToast(
        "success",
        "¡Entrega registrada! El cliente tiene 5 días para revisar antes de la auto-aprobación."
      );
    } else if (res.error) {
      showToast("error", res.error);
    }
  };

  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await requestRevision(
      revisionFeedback,
      revisionTargetMilestone?.id || null
    );
    if (res.success) {
      setShowRevisionModal(false);
      setRevisionTargetMilestone(null);
      setRevisionFeedback("");
      showToast("success", "Solicitud de cambios enviada al freelancer.");
    } else if (res.error) {
      showToast("error", res.error);
    }
  };

  const handleApprove = async (milestoneId?: string | null, isAutoApprove = false) => {
    const res = await approveDelivery(
      isAutoApprove ? "Auto-aprobación tras cumplir plazo de 5 días" : "Entrega aprobada por el cliente",
      milestoneId || null,
      isAutoApprove
    );
    if (res.success) {
      showToast(
        "success",
        "¡Entrega aprobada! Los fondos netos fueron acreditados en la Billetera WorkIn del freelancer."
      );
    } else if (res.error) {
      showToast("error", res.error);
    }
  };

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await mutualCancel(cancelReason);
    if (res.success) {
      setShowCancelModal(false);
      setCancelReason("");
      showToast(
        "success",
        canCancelFree
          ? "Orden cancelada sin cargos."
          : counterpartRequestedCancel
          ? "Cancelación mutua confirmada. Se reembolsó el 100% total a la Billetera WorkIn del cliente."
          : "Solicitud de cancelación mutua enviada. Esperando confirmación de la contraparte."
      );
    } else if (res.error) {
      showToast("error", res.error);
    }
  };

  const handleCreateDispute = async (
    reason: string,
    description: string,
    evidenceAttachments?: MessageAttachment[]
  ) => {
    const res = await createDispute(reason, description, evidenceAttachments || []);
    if (res.success) {
      showToast("success", "Disputa abierta. Los fondos quedan congelados bajo mediación de Soporte.");
      await refetchOrder();
      await refetchDispute();
    }
    return res;
  };

  const handleResolveDispute = async (
    decision: "no_liberar" | "liberar_completo" | "liberar_parcial",
    freelancerPercentage: number,
    notes: string,
    refundDestination: DisputeRefundDestination = "wallet"
  ) => {
    const res = await executeResolveDispute(
      decision,
      freelancerPercentage,
      notes,
      refundDestination
    );
    if (res.success) {
      showToast("success", "Veredicto oficial ejecutado y fondos liquidados.");
      await refetchOrder();
      await refetchDispute();
    }
    return res;
  };

  const handleOpenOrderChat = async () => {
    const res = await getOrCreateConversation(supabase, order.clientId, order.freelancerId, order.id);
    if (res.data) navigate(`/messages/${res.data.id}`);
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link to="/orders" className="hover:text-slate-900">
              Mis Pedidos
            </Link>
            <span>/</span>
            <span className="font-mono text-slate-700">#{order.id.slice(0, 8)}</span>
            <Badge variant="neutral" size="sm">
              {orderCurrency}
            </Badge>
            {isMilestones && (
              <Badge variant="indigo" size="sm">
                Por Hitos ({order.milestones?.length})
              </Badge>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {order.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleOpenOrderChat}>
            💬 Chat del Proyecto
          </Button>

          {(canCancelFree || canMutualCancel) && !iRequestedCancel && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowCancelModal(true)}
              className="text-slate-600"
            >
              {canCancelFree ? "Cancelar Orden" : "Solicitar Cancelación Mutua"}
            </Button>
          )}

          {canDispute && order.status !== "en_disputa" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDisputeModal(true)}
              className="text-rose-700 border-rose-200 hover:bg-rose-50"
            >
              ⚖️ Abrir Disputa
            </Button>
          )}

          <Badge variant={isFreelancer ? "emerald" : "primary"} size="sm">
            {isFreelancer ? "Modo Freelancer" : "Modo Cliente"}
          </Badge>
        </div>
      </div>

      {actionBanner && (
        <div
          className={`p-4 rounded-xl border text-xs font-medium ${
            actionBanner.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {actionBanner.text}
        </div>
      )}

      {/* Mutual Cancellation Banner */}
      {counterpartRequestedCancel && order.status === "en_progreso" && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <Badge variant="warning" size="sm">
              Solicitud de Cancelación Mutua
            </Badge>
            <p className="text-xs text-slate-800">
              La contraparte solicitó cancelar el proyecto de mutuo acuerdo.
              {order.cancelReason ? ` Motivo: "${order.cancelReason}".` : ""} Si confirmas, el 100% total
              pagado se reembolsará a la Billetera WorkIn del cliente sin comisiones.
            </p>
          </div>
          <Button
            variant="danger"
            size="sm"
            loading={actionLoading}
            onClick={() => mutualCancel(order.cancelReason || "Confirmado de mutuo acuerdo")}
          >
            Confirmar Cancelación Mutua
          </Button>
        </div>
      )}

      {iRequestedCancel && order.status === "en_progreso" && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          ⏳ Enviaste una solicitud de cancelación mutua. Esperando confirmación de la contraparte (o abre una disputa si no hay acuerdo).
        </div>
      )}

      {/* Timeline */}
      <OrderStatusTimeline status={order.status} />

      {/* Set Final Price Panel */}
      {canActivate && (
        <SetFinalPricePanel
          initialCurrency={orderCurrency}
          onConfirm={handleActivatePayment}
          loading={actionLoading}
        />
      )}

      {/* Escrow Status */}
      <EscrowStatusBadge
        orderStatus={order.status}
        currency={orderCurrency}
        subtotal={order.subtotal}
        orderPrice={order.price}
        freelancerPrice={order.freelancerPrice}
        commissionAmount={order.commissionAmount}
        escrowHold={order.escrowHold}
        isClient={isClient}
        onOpenPaymentModal={
          !isMilestones
            ? () => {
                setPaymentTargetMilestone(null);
                setShowPaymentModal(true);
              }
            : undefined
        }
      />

      {/* MILESTONES PANEL */}
      {isMilestones && order.milestones && (
        <Card
          title={`Plan por Etapas (${order.milestones.length})`}
          description="Cada etapa cuenta con pago protegido y liberación independiente al aprobarse."
        >
          <div className="divide-y divide-slate-100">
            {order.milestones.map((ms) => {
              const msAuto = ms.status === "entregado" ? getAutoApproveCountdown(ms.autoApproveAt) : null;
              return (
                <div
                  key={ms.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-400">
                        Etapa #{ms.position}
                      </span>
                      <Badge
                        variant={
                          ms.status === "aprobado"
                            ? "emerald"
                            : ms.status === "en_progreso"
                            ? "indigo"
                            : ms.status === "entregado"
                            ? "primary"
                            : ms.status === "esperando_pago"
                            ? "warning"
                            : "neutral"
                        }
                        size="sm"
                      >
                        {MILESTONE_STATUS_LABELS[ms.status] || ms.status}
                      </Badge>
                      {msAuto && (
                        <span className="text-[11px] font-medium text-indigo-700">
                          ⏱️ {msAuto.label}
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-sm text-slate-900">{ms.title}</h4>
                    <p className="text-xs text-slate-500">
                      Servicio: <strong className="font-mono">{formatCurrency(ms.subtotal, ms.currency)}</strong> · Total protegido:{" "}
                      <strong className="font-mono">{formatCurrency(ms.totalCharged, ms.currency)}</strong> · Neto Profesional:{" "}
                      <strong className="font-mono text-emerald-700">{formatCurrency(ms.freelancerNet, ms.currency)}</strong> · {ms.deliveryDays}d
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isClient && (ms.status === "pendiente" || ms.status === "esperando_pago") && (
                      <Button
                        variant="emerald"
                        size="sm"
                        onClick={() => {
                          setPaymentTargetMilestone(ms);
                          setShowPaymentModal(true);
                        }}
                      >
                        🔒 Pagar etapa ({formatCurrency(ms.totalCharged, ms.currency)})
                      </Button>
                    )}

                    {isFreelancer && ms.status === "en_progreso" && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setDeliveryTargetMilestone(ms);
                          setShowDeliveryModal(true);
                        }}
                      >
                        📦 Entregar Hito
                      </Button>
                    )}

                    {isClient && ms.status === "entregado" && (
                      <>
                        {revisionsUsed < revisionsIncluded && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setRevisionTargetMilestone(ms);
                              setShowRevisionModal(true);
                            }}
                          >
                            Solicitar Cambios
                          </Button>
                        )}
                        <Button
                          variant="emerald"
                          size="sm"
                          loading={actionLoading}
                          onClick={() => handleApprove(ms.id, false)}
                        >
                          ✓ Aprobar Hito
                        </Button>
                      </>
                    )}

                    {ms.status === "entregado" && msAuto?.isExpired && (
                      <Button
                        variant="emerald"
                        size="sm"
                        loading={actionLoading}
                        onClick={() => handleApprove(ms.id, true)}
                      >
                        Auto-Aprobar (5d cumplidos)
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Dispute Thread */}
      {(order.status === "en_disputa" || dispute) && dispute && (
        <DisputeThread
          dispute={dispute}
          currentUserId={user?.id}
          orderPrice={order.price || 0}
          orderSubtotal={order.subtotal ?? split.subtotal}
          orderClientFee={order.clientFee ?? split.clientFee}
          currency={orderCurrency}
          userRoles={roles}
          onSendMessage={postMessage}
          onResolveDispute={handleResolveDispute}
        />
      )}

      {/* Single-order Deliver Action */}
      {canDeliver && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wide">
              🚀 Proyecto en Desarrollo
            </span>
            <p className="text-xs text-slate-700">
              Sube tus archivos entregables o enlaces de repositorio/Figma para que el cliente revise, apruebe la entrega y libere tu pago.
            </p>
          </div>
          <Button
            variant="emerald"
            size="md"
            onClick={() => {
              setDeliveryTargetMilestone(null);
              setShowDeliveryModal(true);
            }}
            disabled={actionLoading}
          >
            📦 Enviar Entrega
          </Button>
        </div>
      )}

      {/* Single-order Review / Approve / Auto-approve Banner */}
      {order.status === "entregado" && !isMilestones && (
        <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="emerald" size="sm">
                Entrega Lista para Revisión
              </Badge>
              {autoApproveInfo && (
                <Badge variant={autoApproveInfo.isExpired ? "warning" : "indigo"} size="sm">
                  ⏱️ Auto-aprobación: {autoApproveInfo.label}
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-700 leading-relaxed max-w-2xl">
              {isClient
                ? `Al aprobar se acreditarán ${formatCurrency(split.freelancerNet, orderCurrency)} netos a la billetera del freelancer. Revisiones disponibles: ${Math.max(0, revisionsIncluded - revisionsUsed)} de ${revisionsIncluded}.`
                : `Esperando revisión del cliente. Si no responde al vencer los 5 días, podrás ejecutar la auto-aprobación.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canRequestRev && (
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  setRevisionTargetMilestone(null);
                  setShowRevisionModal(true);
                }}
              >
                🔄 Solicitar Cambios ({revisionsIncluded - revisionsUsed})
              </Button>
            )}
            {canApprove && (
              <Button
                variant="emerald"
                size="md"
                loading={actionLoading}
                onClick={() => handleApprove(null, false)}
              >
                ✓ Aprobar y Liberar {formatCurrency(split.freelancerNet, orderCurrency)}
              </Button>
            )}
            {autoApproveInfo?.isExpired && (isFreelancer || isClient) && (
              <Button
                variant="primary"
                size="md"
                loading={actionLoading}
                onClick={() => handleApprove(null, true)}
              >
                Ejecutar Auto-Aprobación (5d)
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Review CTA */}
      {canReview && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold text-amber-800 uppercase">⭐ Valoración mutua</span>
            <h4 className="text-sm font-bold text-slate-900">
              Califica tu experiencia en este pedido
            </h4>
            <p className="text-xs text-slate-600">
              Las reseñas se publican juntas cuando ambas partes califican o automáticamente tras 7 días.
            </p>
          </div>
          <Button variant="primary" size="md" onClick={() => setShowReviewModal(true)}>
            ⭐ Dejar Calificación
          </Button>
        </div>
      )}

      {/* Main 2-column content */}
      <div className="grid lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          <Card title="Descripción del Acuerdo">
            <div className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {order.description}
            </div>
          </Card>

          {/* Deliveries Log */}
          {order.deliveries && order.deliveries.length > 0 && (
            <Card
              title={`Entregables Enviados (${order.deliveries.length})`}
              description="Archivos, enlaces externos y ronda de revisiones registradas"
            >
              <div className="space-y-4">
                {order.deliveries.map((del, idx) => (
                  <div
                    key={del.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        Entrega #{order.deliveries!.length - idx}
                      </span>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            del.status === "approved"
                              ? "emerald"
                              : del.status === "changes_requested"
                              ? "warning"
                              : "indigo"
                          }
                          size="sm"
                        >
                          {del.status === "approved"
                            ? "Aprobada"
                            : del.status === "changes_requested"
                            ? "Cambios solicitados"
                            : "Enviada"}
                        </Badge>
                        <span className="text-[10px] text-slate-400">
                          {new Date(del.createdAt).toLocaleString("es-BO")}
                        </span>
                      </div>
                    </div>

                    <p className="text-slate-700 whitespace-pre-line">{del.notes}</p>

                    {del.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {del.attachments.map((att, i) => (
                          <a
                            key={i}
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-slate-700 font-medium hover:border-slate-400"
                          >
                            📎 {att.name}
                          </a>
                        ))}
                      </div>
                    )}

                    {del.externalLinks.length > 0 && (
                      <div className="space-y-1 pt-1">
                        {del.externalLinks.map((url, i) => (
                          <a
                            key={i}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="block text-emerald-700 hover:underline font-medium break-all"
                          >
                            🔗 {url}
                          </a>
                        ))}
                      </div>
                    )}

                    {del.revisionFeedback && (
                      <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-amber-950">
                        <strong>Feedback de revisión del cliente:</strong> {del.revisionFeedback}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}

          <RequirementsChecklist
            requirements={order.requirements}
            onToggle={toggleRequirement}
            onAdd={addRequirement}
            canEdit={isFreelancer && order.status !== "cerrado" && order.status !== "aprobado"}
            isFreelancer={isFreelancer}
          />

          {orderReviews.length > 0 && (
            <Card
              title={`Valoraciones mutuas (${orderReviews.length})`}
              description="Calificaciones compartidas entre Cliente y Profesional"
            >
              <ReviewsList
                reviews={orderReviews}
                currentUserId={user?.id}
                onReplySuccess={handleReplyAdded}
              />
            </Card>
          )}

          {/* Audit History */}
          <Card
            title="Historial del Pedido"
            description="Registro cronológico de cada avance del pedido"
          >
            {order.statusHistory.length > 0 ? (
              <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {order.statusHistory.map((item) => (
                  <div key={item.id} className="relative text-xs space-y-0.5">
                    <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-slate-900 ring-4 ring-white" />
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {getOrderStatusMeta(item.newStatus as OrderStatus).label}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(item.createdAt).toLocaleString("es-BO")}
                      </span>
                    </div>
                    {item.changer && (
                      <p className="text-[11px] text-slate-500">
                        Por: <strong className="text-slate-800">{item.changer.fullName}</strong>
                      </p>
                    )}
                    {item.comment && (
                      <p className="text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100 mt-1 italic">
                        "{item.comment}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">Sin movimientos registrados.</p>
            )}
          </Card>
        </div>

        {/* Right Sidebar: Financial Summary */}
        <div className="space-y-5">
          <Card title="Resumen Económico">
            <div className="space-y-2.5 text-xs">
              {order.price === null ? (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900">
                  <p className="font-bold">Precio pendiente de acuerdo</p>
                  <p className="text-[11px] mt-1">
                    Coordina el alcance por chat. El profesional confirmará el precio en Bs. o USD para habilitar el pago seguro.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex justify-between pb-2 border-b border-slate-100">
                    <span className="text-slate-500">Precio del servicio</span>
                    <span className="font-mono font-bold text-slate-900">
                      {formatCurrency(split.subtotal, orderCurrency)}
                    </span>
                  </div>
                  <div className="flex justify-between pb-2 border-b border-slate-100">
                    <span className="text-slate-500">Garantía de Pago Seguro (+5%)</span>
                    <span className="font-mono text-slate-700">
                      {formatCurrency(split.clientFee, orderCurrency)}
                    </span>
                  </div>
                  <div className="flex justify-between pb-2 border-b border-slate-100 font-bold text-slate-900 text-sm">
                    <span>Total con pago protegido</span>
                    <span className="font-mono">
                      {formatCurrency(order.price, orderCurrency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Comisión de servicio (-5%)</span>
                    <span className="font-mono text-rose-600">
                      - {formatCurrency(split.freelancerFee, orderCurrency)}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-emerald-700 pt-1">
                    <span>Neto Profesional (Billetera)</span>
                    <span className="font-mono">
                      {formatCurrency(split.freelancerNet, orderCurrency)}
                    </span>
                  </div>
                </>
              )}

              <div className="flex justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-500">Plazo de Entrega</span>
                <span className="font-bold text-slate-900">{order.deliveryDays} días</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Revisiones usadas</span>
                <span className="font-bold text-slate-900">
                  {revisionsUsed} / {revisionsIncluded}
                </span>
              </div>
            </div>
          </Card>

          <Card title={isFreelancer ? "Cliente" : "Freelancer"}>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-slate-900 text-white font-bold text-base flex items-center justify-center shrink-0">
                {isFreelancer
                  ? (order.client.fullName || "C").charAt(0).toUpperCase()
                  : (order.freelancer.fullName || "F").charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                {isFreelancer ? (
                  <h4 className="font-bold text-sm text-slate-900 truncate">
                    {order.client.fullName}
                  </h4>
                ) : (
                  <Link
                    to={`/freelancers/${order.freelancerId}`}
                    className="font-bold text-sm text-slate-900 hover:text-emerald-700 truncate block"
                  >
                    {order.freelancer.fullName}
                  </Link>
                )}
                <p className="text-xs text-slate-500 truncate">
                  {isFreelancer
                    ? "Cliente WorkIn"
                    : order.freelancer.headline || "Freelancer Verificado"}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Delivery Modal (Files + External Links) */}
      <Modal
        isOpen={showDeliveryModal}
        onClose={() => setShowDeliveryModal(false)}
        title={
          deliveryTargetMilestone
            ? `Entregar Hito: ${deliveryTargetMilestone.title}`
            : "Enviar Entrega al Cliente"
        }
        subtitle="Adjunta tus archivos finales y/o enlaces (GitHub, Figma, Drive, despliegue)."
        maxWidth="lg"
      >
        <form onSubmit={handleDeliverSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Notas de la Entrega *
            </label>
            <textarea
              rows={4}
              required
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              placeholder="Detalla qué se entrega, instrucciones de acceso y pruebas realizadas..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Subir Archivos Entregables (Opcional)
            </label>
            <input
              type="file"
              onChange={handleDeliveryFileUpload}
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 py-1.5 file:text-xs file:font-semibold file:text-white"
            />
            {uploadingDeliveryFile && (
              <p className="text-xs text-indigo-600 mt-1">Subiendo archivo...</p>
            )}
            {deliveryFiles.length > 0 && (
              <ul className="mt-2 space-y-1">
                {deliveryFiles.map((f, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between text-xs bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-lg"
                  >
                    <span>📎 {f.name}</span>
                    <button
                      type="button"
                      onClick={() => setDeliveryFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-rose-600 font-bold cursor-pointer"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Enlaces Externos (uno por línea, opcional)
            </label>
            <textarea
              rows={2}
              value={deliveryLinksText}
              onChange={(e) => setDeliveryLinksText(e.target.value)}
              placeholder={"https://github.com/...\nhttps://figma.com/..."}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowDeliveryModal(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="emerald"
              loading={actionLoading}
              disabled={uploadingDeliveryFile}
            >
              Confirmar Entrega
            </Button>
          </div>
        </form>
      </Modal>

      {/* Request Revision Modal */}
      <Modal
        isOpen={showRevisionModal}
        onClose={() => setShowRevisionModal(false)}
        title="Solicitar Cambios en la Entrega"
        subtitle={`Te quedan ${Math.max(0, revisionsIncluded - revisionsUsed)} revisiones incluidas.`}
        maxWidth="md"
      >
        <form onSubmit={handleRevisionSubmit} className="space-y-4">
          <textarea
            rows={4}
            required
            value={revisionFeedback}
            onChange={(e) => setRevisionFeedback(e.target.value)}
            placeholder="Describe con precisión qué ajustes necesitas respecto a lo acordado..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setShowRevisionModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={actionLoading}>
              Enviar Solicitud de Cambios
            </Button>
          </div>
        </form>
      </Modal>

      {/* Cancel Order Modal */}
      <Modal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title={canCancelFree ? "Cancelar Orden sin Cargos" : "Solicitar Cancelación Mutua"}
        subtitle={
          canCancelFree
            ? "Aún no se realizó ningún pago. El pedido se cancelará de inmediato sin cargos."
            : "Si la contraparte confirma, se reembolsará el 100% total pagado a la Billetera WorkIn del cliente."
        }
        maxWidth="md"
      >
        <form onSubmit={handleCancelSubmit} className="space-y-4">
          <textarea
            rows={3}
            required
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Indica el motivo de la cancelación..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setShowCancelModal(false)}>
              Volver
            </Button>
            <Button type="submit" variant="danger" loading={actionLoading}>
              {canCancelFree ? "Confirmar Cancelación" : "Enviar Solicitud Mutua"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Escrow Checkout Modal */}
      <PaymentModal
        order={order}
        milestone={paymentTargetMilestone}
        isOpen={showPaymentModal}
        onClose={() => {
          setShowPaymentModal(false);
          setPaymentTargetMilestone(null);
        }}
        onConfirmPayment={handleConfirmPayment}
      />

      {/* Open Dispute Modal */}
      <DisputeModal
        orderId={order.id}
        orderTitle={order.title}
        isOpen={showDisputeModal}
        onClose={() => setShowDisputeModal(false)}
        onSubmit={handleCreateDispute}
      />

      {/* Review Modal */}
      <ReviewFormModal
        isOpen={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        orderId={order.id}
        clientId={order.clientId}
        freelancerId={order.freelancerId}
        reviewerRole={bilateralReview.role || "client"}
        serviceId={order.serviceId}
        orderTitle={order.title}
        freelancerName={order.freelancer?.fullName || "Freelancer"}
        counterpartName={
          bilateralReview.role === "freelancer"
            ? order.client?.fullName || "Cliente"
            : order.freelancer?.fullName || "Freelancer"
        }
        onSuccess={(newRev) => {
          handleReviewCreated(newRev);
          showToast(
            "success",
            "¡Gracias! Tu reseña fue registrada y se publicará cuando ambos califiquen o tras 7 días."
          );
        }}
      />
    </div>
  );
}
