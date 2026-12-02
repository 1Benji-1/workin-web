import React, { useState, useEffect } from "react";
import type {
  DisputeWithDetails,
  OrderRequirement,
  DisputeMessage,
  DisputeRefundDestination,
  CurrencyCode,
  MessageAttachment,
} from "@freelance/types";
import {
  calculateDisputeSplitV3,
  formatCurrency,
  getDisputeReasonLabel,
  getDisputeDecisionLabel,
} from "@freelance/core";
import {
  resolveOrderDispute,
  getOrderRequirements,
  getDisputeMessages,
} from "@freelance/api";
import { supabase } from "../../shared/lib/supabaseClient";
import { Button, Badge } from "@freelance/ui";

interface DisputeMediationModalProps {
  dispute: DisputeWithDetails;
  isOpen: boolean;
  onClose: () => void;
  onResolved: () => void;
}

export function DisputeMediationModal({
  dispute,
  isOpen,
  onClose,
  onResolved,
}: DisputeMediationModalProps) {
  const [activeTab, setActiveTab] = useState<"evidence" | "requirements" | "messages">("evidence");
  const [requirements, setRequirements] = useState<OrderRequirement[]>([]);
  const [messages, setMessages] = useState<DisputeMessage[]>([]);
  const [isLoadingEvidence, setIsLoadingEvidence] = useState(false);

  const [decision, setDecision] = useState<"no_liberar" | "liberar_completo" | "liberar_parcial">(
    "liberar_parcial"
  );
  const [freelancerPct, setFreelancerPct] = useState<number>(50);
  const [refundDestination, setRefundDestination] = useState<DisputeRefundDestination>("wallet");
  const [notes, setNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const orderPrice = dispute.order?.price || 0;
  const currency = (dispute.order?.currency || "BOB") as CurrencyCode;
  const subtotal = dispute.order?.subtotal ?? Number((orderPrice / 1.05).toFixed(2));
  const clientFee = dispute.order?.clientFee ?? Number((orderPrice - subtotal).toFixed(2));
  const isAlreadyResolved = dispute.status === "resolved";

  useEffect(() => {
    if (!isOpen || !dispute.orderId) return;

    async function loadEvidence() {
      setIsLoadingEvidence(true);
      try {
        const [reqsRes, msgsRes] = await Promise.all([
          getOrderRequirements(supabase, dispute.orderId),
          getDisputeMessages(supabase, dispute.id),
        ]);
        if (reqsRes.data) setRequirements(reqsRes.data);
        if (msgsRes.data) setMessages(msgsRes.data);
      } finally {
        setIsLoadingEvidence(false);
      }
    }

    loadEvidence();
  }, [isOpen, dispute.id, dispute.orderId]);

  if (!isOpen) return null;

  const splitPct =
    decision === "no_liberar" ? 0 : decision === "liberar_completo" ? 100 : freelancerPct;
  const split = calculateDisputeSplitV3(subtotal, clientFee, splitPct, refundDestination);

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      setErrorMsg("Debes ingresar una justificación detallada para el veredicto.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const { data, error } = await resolveOrderDispute(
        supabase,
        dispute.id,
        decision,
        splitPct,
        notes.trim(),
        refundDestination
      );
      if (error) throw error;
      if (data && !data.success) throw new Error("No se pudo aplicar el veredicto.");
      onResolved();
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error al procesar veredicto");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full my-8 shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-slate-50">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-rose-700 uppercase">
              <span>⚖️ Mediación Oficial</span>
              <span>•</span>
              <span className="font-mono text-slate-500">#{dispute.id.slice(0, 8)}</span>
              <Badge variant="neutral" size="sm">
                {currency}
              </Badge>
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
              {dispute.order?.title || "Orden en Disputa"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Monto resguardado:{" "}
              <strong className="font-mono text-slate-900">
                {formatCurrency(split.clientPaidTotal, currency)}
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-200/60 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 max-h-[75vh] overflow-y-auto">
          {/* Left Panel */}
          <div className="lg:col-span-7 p-6 border-b lg:border-b-0 lg:border-r border-slate-200 space-y-5">
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Iniciador</span>
                <p className="text-xs font-bold text-slate-900 truncate">
                  {dispute.initiator?.fullName || "Iniciador"}
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Demandado</span>
                <p className="text-xs font-bold text-slate-900 truncate">
                  {dispute.respondent?.fullName || "Demandado"}
                </p>
              </div>
            </div>

            <div className="flex border-b border-slate-200 gap-4">
              {[
                { id: "evidence", label: "Alegatos" },
                { id: "requirements", label: `Requerimientos (${requirements.length})` },
                { id: "messages", label: `Hilo y Evidencias (${messages.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as "evidence" | "requirements" | "messages")}
                  className={`pb-2 text-xs font-bold cursor-pointer ${
                    activeTab === t.id
                      ? "text-slate-900 border-b-2 border-slate-900"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeTab === "evidence" && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1">
                <span className="font-bold text-amber-950 block">
                  Motivo: {getDisputeReasonLabel(dispute.reason)}
                </span>
                <p className="text-amber-900 whitespace-pre-wrap">{dispute.description}</p>
              </div>
            )}

            {activeTab === "requirements" && (
              <div className="space-y-2">
                {isLoadingEvidence ? (
                  <p className="text-xs text-slate-400">Cargando...</p>
                ) : requirements.length > 0 ? (
                  requirements.map((req) => (
                    <div key={req.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                      <span className="font-semibold text-slate-900 block">{req.description}</span>
                      <span className="text-[10px] text-slate-500">
                        {req.isCompleted ? "✓ Completado" : "Pendiente"}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 text-center py-4">Sin requerimientos registrados.</p>
                )}
              </div>
            )}

            {activeTab === "messages" && (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {isLoadingEvidence ? (
                  <p className="text-xs text-slate-400">Cargando...</p>
                ) : messages.length > 0 ? (
                  messages.map((m) => {
                    const atts = Array.isArray(m.attachments)
                      ? (m.attachments as MessageAttachment[])
                      : [];
                    return (
                      <div key={m.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                        <div className="flex justify-between">
                          <span className="font-bold text-slate-900">{m.sender?.fullName || "Usuario"}</span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(m.createdAt).toLocaleString("es-BO")}
                          </span>
                        </div>
                        <p className="text-slate-700 whitespace-pre-wrap">{m.message}</p>
                        {atts.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {atts.map((a, idx) => (
                              <a
                                key={idx}
                                href={a.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-emerald-700 underline text-[11px]"
                              >
                                📎 {a.name || "Evidencia"}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-slate-400 text-center py-4">Sin mensajes adicionales.</p>
                )}
              </div>
            )}
          </div>

          {/* Right Panel: Verdict */}
          <div className="lg:col-span-5 p-6 bg-slate-50/50 space-y-5">
            {isAlreadyResolved ? (
              <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2 text-xs">
                <span className="text-2xl">✅</span>
                <h3 className="text-sm font-bold text-emerald-900">Disputa Resuelta</h3>
                <p>
                  Decisión:{" "}
                  <strong>
                    {dispute.resolution?.decision
                      ? getDisputeDecisionLabel(dispute.resolution.decision)
                      : "Resuelta"}
                  </strong>{" "}
                  ({dispute.resolution?.freelancerPercentage}%)
                </p>
                {dispute.resolution?.resolutionNotes && (
                  <p className="bg-white p-3 rounded-xl text-left border border-emerald-100">
                    {dispute.resolution.resolutionNotes}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleResolve} className="space-y-4">
                <h3 className="text-sm font-extrabold text-slate-900 uppercase">Emitir Veredicto</h3>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    {errorMsg}
                  </div>
                )}

                <div className="space-y-2 text-xs">
                  {[
                    { v: "liberar_parcial", t: "⚖️ División Parcial" },
                    { v: "liberar_completo", t: "✅ Liberar 100% Freelancer" },
                    { v: "no_liberar", t: "❌ Reembolso al Cliente" },
                  ].map((opt) => (
                    <label
                      key={opt.v}
                      className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer ${
                        decision === opt.v ? "bg-white border-slate-900 ring-1 ring-slate-900" : "bg-white border-slate-200"
                      }`}
                    >
                      <input
                        type="radio"
                        name="decision"
                        checked={decision === opt.v}
                        onChange={() => setDecision(opt.v as "no_liberar" | "liberar_completo" | "liberar_parcial")}
                        className="accent-slate-900"
                      />
                      <span className="font-bold text-slate-900">{opt.t}</span>
                    </label>
                  ))}
                </div>

                {decision === "no_liberar" && (
                  <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 space-y-1.5 text-xs">
                    <span className="font-bold text-indigo-950 block text-[11px]">Destino de Reembolso</span>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="refundDestAdmin"
                        checked={refundDestination === "wallet"}
                        onChange={() => setRefundDestination("wallet")}
                      />
                      <span>Billetera WorkIn (100% total)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="refundDestAdmin"
                        checked={refundDestination === "external"}
                        onChange={() => setRefundDestination("external")}
                      />
                      <span>Externo (100% subtotal · WorkIn retiene 5%)</span>
                    </label>
                  </div>
                )}

                {decision === "liberar_parcial" && (
                  <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5 text-xs">
                    <div className="flex justify-between font-bold">
                      <span>Freelancer %</span>
                      <span className="font-mono">{freelancerPct}%</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="95"
                      step="5"
                      value={freelancerPct}
                      onChange={(e) => setFreelancerPct(Number(e.target.value))}
                      className="w-full accent-slate-900"
                    />
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Reembolso Cliente</span>
                    <span className="font-mono font-bold text-indigo-700">
                      {formatCurrency(split.clientRefund, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Neto Freelancer</span>
                    <span className="font-mono font-bold text-emerald-700">
                      {formatCurrency(split.freelancerNet, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-1 text-[11px] text-slate-400">
                    <span>Comisión WorkIn</span>
                    <span className="font-mono">{formatCurrency(split.platformFee, currency)}</span>
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Fundamentación oficial del veredicto..."
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 bg-white"
                />

                <Button type="submit" variant="primary" loading={isSubmitting} className="w-full">
                  ⚖️ Confirmar y Ejecutar Veredicto
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
