import React, { useState } from "react";
import { Badge, Button, Card } from "@freelance/ui";
import {
  getDisputeStatusMeta,
  getDisputeReasonLabel,
  getDisputeDecisionLabel,
  formatCurrency,
} from "@freelance/core";
import { DisputeResolutionModal } from "./DisputeResolutionModal";
import { uploadMediaFile } from "../../shared/lib/storage";
import type {
  DisputeWithDetails,
  DisputeDecision,
  DisputeRefundDestination,
  CurrencyCode,
  MessageAttachment,
} from "@freelance/types";

interface DisputeThreadProps {
  dispute: DisputeWithDetails;
  currentUserId?: string;
  orderPrice: number;
  orderSubtotal?: number;
  orderClientFee?: number;
  currency?: CurrencyCode;
  userRoles?: string[];
  onSendMessage: (
    message: string,
    attachments?: MessageAttachment[]
  ) => Promise<{ success: boolean; error?: string | null }>;
  onResolveDispute: (
    decision: DisputeDecision,
    freelancerPercentage: number,
    notes: string,
    refundDestination?: DisputeRefundDestination
  ) => Promise<{ success: boolean; error?: string | null }>;
}

export const DisputeThread: React.FC<DisputeThreadProps> = ({
  dispute,
  currentUserId,
  orderPrice,
  orderSubtotal,
  orderClientFee,
  currency = "BOB",
  userRoles = [],
  onSendMessage,
  onResolveDispute,
}) => {
  const [newMessage, setNewMessage] = useState("");
  const [attachments, setAttachments] = useState<MessageAttachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [showResolutionModal, setShowResolutionModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const statusMeta = getDisputeStatusMeta(dispute.status);
  const isResolved = dispute.status === "resolved";
  const isSupportOrAdmin = userRoles.includes("soporte") || userRoles.includes("admin");

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const res = await uploadMediaFile(file, "disputes");
    setUploading(false);
    if (res.url) {
      setAttachments((prev) => [
        ...prev,
        { name: res.name, url: res.url, size: res.size, type: file.type },
      ]);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!newMessage.trim() && attachments.length === 0) || isSending) return;

    setIsSending(true);
    setErrorMsg(null);
    const res = await onSendMessage(
      newMessage.trim() || "📎 Evidencia adjunta",
      attachments
    );
    setIsSending(false);

    if (res.success) {
      setNewMessage("");
      setAttachments([]);
    } else {
      setErrorMsg(res.error || "No se pudo enviar el mensaje.");
    }
  };

  return (
    <div className="space-y-5">
      {/* Status Banner */}
      <div className="rounded-2xl border border-rose-300 bg-rose-50/80 p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant={statusMeta.badgeVariant} size="sm" dot>
                {statusMeta.label}
              </Badge>
              <span className="text-[11px] text-slate-500">
                Iniciada el {new Date(dispute.createdAt).toLocaleDateString("es-BO")}
              </span>
            </div>
            <h3 className="font-bold text-base text-slate-900">
              Motivo: {getDisputeReasonLabel(dispute.reason)}
            </h3>
            <p className="text-xs text-rose-950/80 leading-relaxed max-w-2xl">
              {dispute.description}
            </p>
          </div>

          {/* STRICT RBAC: Only Support or Admin */}
          {!isResolved && isSupportOrAdmin && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowResolutionModal(true)}
              className="shrink-0"
            >
              ⚖️ Emitir Veredicto (Soporte)
            </Button>
          )}
        </div>

        <div className="text-[11px] text-slate-600 flex items-center gap-1.5 pt-2 border-t border-rose-200/70">
          <span>🔒</span>
          <span>
            Pago resguardado en mediación:{" "}
            <strong className="font-mono">{formatCurrency(orderPrice, currency)}</strong>. Solo el
            equipo oficial de Soporte WorkIn puede liberar o reembolsar este pago.
          </span>
        </div>
      </div>

      {/* Verdict Card */}
      {isResolved && dispute.resolution && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-5 space-y-2.5">
          <div className="flex items-center gap-2">
            <Badge variant="emerald" size="sm" dot>
              Veredicto Oficial Emitido
            </Badge>
            <span className="text-xs text-slate-500">
              {new Date(dispute.resolution.createdAt).toLocaleDateString("es-BO")}
            </span>
          </div>
          <h4 className="font-bold text-sm text-emerald-950">
            {getDisputeDecisionLabel(dispute.resolution.decision)} (
            {dispute.resolution.freelancerPercentage}% freelancer)
          </h4>
          <p className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-emerald-200">
            "{dispute.resolution.resolutionNotes}"
          </p>
        </div>
      )}

      {/* Thread */}
      <Card
        title="Hilo de Mediación y Evidencias"
        description="Alegatos, archivos adjuntos y mensajes oficiales de Soporte"
      >
        <div className="space-y-4">
          <div className="max-h-[420px] overflow-y-auto space-y-3 pr-1">
            {dispute.messages && dispute.messages.length > 0 ? (
              dispute.messages.map((msg) => {
                const isMyMessage = msg.senderId === currentUserId;
                const msgAttachments = Array.isArray(msg.attachments)
                  ? (msg.attachments as MessageAttachment[])
                  : [];

                if (msg.isSupport) {
                  return (
                    <div
                      key={msg.id}
                      className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-amber-950">🛡️ Soporte Oficial WorkIn</span>
                        <span className="text-[10px] text-slate-500">
                          {new Date(msg.createdAt).toLocaleString("es-BO")}
                        </span>
                      </div>
                      <p className="text-xs text-amber-950 whitespace-pre-line">{msg.message}</p>
                    </div>
                  );
                }

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMyMessage ? "items-end" : "items-start"}`}
                  >
                    <span className="text-[10px] text-slate-400 mb-1 px-1">
                      <strong className="text-slate-700">
                        {isMyMessage ? "Tú" : msg.sender?.fullName || "Usuario"}
                      </strong>{" "}
                      · {new Date(msg.createdAt).toLocaleString("es-BO")}
                    </span>
                    <div
                      className={`max-w-xl rounded-2xl px-4 py-2.5 text-xs whitespace-pre-line space-y-2 ${
                        isMyMessage
                          ? "bg-slate-900 text-white rounded-br-xs"
                          : "bg-slate-100 text-slate-900 border border-slate-200 rounded-bl-xs"
                      }`}
                    >
                      <p>{msg.message}</p>
                      {msgAttachments.length > 0 && (
                        <div className="pt-1.5 border-t border-white/15 space-y-1">
                          {msgAttachments.map((att, i) => (
                            <a
                              key={i}
                              href={att.url}
                              target="_blank"
                              rel="noreferrer"
                              className={`block underline text-[11px] ${
                                isMyMessage ? "text-emerald-300" : "text-emerald-700"
                              }`}
                            >
                              📎 {att.name || "Ver evidencia"}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400 italic py-4 text-center">
                Aún no hay mensajes en el hilo.
              </p>
            )}
          </div>

          {!isResolved ? (
            <form onSubmit={handleSend} className="pt-3 border-t border-slate-100 space-y-2.5">
              <textarea
                rows={3}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Presenta tus argumentos o responde al mediador..."
                className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />

              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {attachments.map((att, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-700"
                    >
                      📎 {att.name}
                      <button
                        type="button"
                        onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-rose-600 font-bold cursor-pointer"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {errorMsg && <p className="text-xs text-rose-600 font-medium">⚠️ {errorMsg}</p>}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer">
                  <span>{uploading ? "⏳ Subiendo..." : "📎 Adjuntar evidencia"}</span>
                  <input
                    type="file"
                    accept="image/*,.pdf,.zip,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={isSending}
                  disabled={isSending || uploading || (!newMessage.trim() && attachments.length === 0)}
                >
                  Enviar Respuesta
                </Button>
              </div>
            </form>
          ) : (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500">
              🔒 Hilo cerrado tras emisión de veredicto definitivo.
            </div>
          )}
        </div>
      </Card>

      <DisputeResolutionModal
        orderPrice={orderPrice}
        orderSubtotal={orderSubtotal}
        orderClientFee={orderClientFee}
        currency={currency}
        isOpen={showResolutionModal}
        onClose={() => setShowResolutionModal(false)}
        onResolve={onResolveDispute}
      />
    </div>
  );
};
