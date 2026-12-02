import React, { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import type {
  Message,
  ConversationWithDetails,
  MessageAttachment,
  CurrencyCode,
} from "@freelance/types";
import { formatMessageDate, formatCurrency, calculateSplitFees } from "@freelance/core";
import { useAuth } from "../../shared/context/AuthContext";
import { Button, Badge } from "@freelance/ui";
import { uploadMediaFile } from "../../shared/lib/storage";
import { ChatProposalModal, type ChatProposalFormValues } from "./ChatProposalModal";

interface ChatWindowProps {
  conversation: ConversationWithDetails | null;
  messages: Message[];
  hasActiveEscrow: boolean;
  loading: boolean;
  sending: boolean;
  onSendMessage: (
    content: string,
    attachments?: MessageAttachment[]
  ) => Promise<{ success: boolean; error?: string; evasionFlagged?: boolean }>;
  onSendProposal: (
    values: ChatProposalFormValues
  ) => Promise<{ success: boolean; error?: string }>;
  onAcceptProposal: (proposalId: string) => Promise<{ orderId?: string; error?: string }>;
  onUpdateProposal: (
    proposalId: string,
    nextStatus: "rejected" | "withdrawn"
  ) => Promise<{ error?: string }>;
  messagesEndRef: React.RefObject<HTMLDivElement>;
  onBackToList?: () => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  conversation,
  messages,
  hasActiveEscrow,
  loading,
  sending,
  onSendMessage,
  onSendProposal,
  onAcceptProposal,
  onUpdateProposal,
  messagesEndRef,
  onBackToList,
}) => {
  const { user, isKycApproved } = useAuth();
  const navigate = useNavigate();

  const [inputText, setInputText] = useState("");
  const [attachmentsList, setAttachmentsList] = useState<MessageAttachment[]>([]);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [evasionNotice, setEvasionNotice] = useState(false);
  const [proposalModalOpen, setProposalModalOpen] = useState(false);
  const [proposalActionId, setProposalActionId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!conversation) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-50 text-center">
        <div className="w-16 h-16 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-3xl mb-3 shadow-xs">
          💬
        </div>
        <h3 className="text-base font-bold text-slate-900">
          Tus Mensajes y Propuestas
        </h3>
        <p className="text-xs text-slate-500 max-w-sm mt-1">
          Selecciona una conversación para coordinar requerimientos, enviar propuestas formales y contratar con pago protegido en 1 clic.
        </p>
      </div>
    );
  }

  const isClient = user?.id === conversation.clientId;
  const isFreelancerInChat = user?.id === conversation.freelancerId;
  const counterpart = isClient ? conversation.freelancer : conversation.client;

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() && attachmentsList.length === 0) return;

    setSendError(null);
    setEvasionNotice(false);
    const res = await onSendMessage(
      inputText.trim(),
      attachmentsList.length > 0 ? attachmentsList : undefined
    );

    if (res.success) {
      setInputText("");
      setAttachmentsList([]);
      if (res.evasionFlagged) {
        setEvasionNotice(true);
      }
    } else if (res.error) {
      setSendError(res.error);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setSendError("El archivo no debe superar los 10MB.");
      return;
    }

    setUploadingAttachment(true);
    setSendError(null);

    try {
      const res = await uploadMediaFile(file, "attachments");
      if (res.error) {
        setSendError(res.error);
      } else if (res.url) {
        setAttachmentsList((prev) => [...prev, { name: file.name, url: res.url }]);
      }
    } catch {
      setSendError("Error al procesar el archivo seleccionado.");
    } finally {
      setUploadingAttachment(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAccept = async (proposalId: string) => {
    setProposalActionId(proposalId);
    setSendError(null);
    const res = await onAcceptProposal(proposalId);
    setProposalActionId(null);
    if (res.error) {
      setSendError(res.error);
    } else if (res.orderId) {
      navigate(`/orders/${res.orderId}`);
    }
  };

  const handleProposalStatus = async (proposalId: string, status: "rejected" | "withdrawn") => {
    setProposalActionId(proposalId);
    setSendError(null);
    const res = await onUpdateProposal(proposalId, status);
    setProposalActionId(null);
    if (res.error) setSendError(res.error);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50/60 min-w-0">
      {/* Header */}
      <div className="h-16 px-4 border-b border-slate-200 bg-white flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {onBackToList && (
            <button
              type="button"
              onClick={onBackToList}
              className="md:hidden p-1.5 -ml-1 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              aria-label="Volver"
            >
              ←
            </button>
          )}

          <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center overflow-hidden font-bold text-sm shrink-0">
            {counterpart?.avatarUrl ? (
              <img
                src={counterpart.avatarUrl}
                alt={counterpart.fullName || "Usuario"}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{(counterpart?.fullName || "U")[0].toUpperCase()}</span>
            )}
          </div>

          <div className="min-w-0">
            {isClient && conversation.freelancer ? (
              <Link
                to={`/freelancers/${conversation.freelancer.id}`}
                className="text-sm font-bold text-slate-900 hover:text-emerald-700 truncate block"
              >
                {counterpart?.fullName || "Freelancer"}
              </Link>
            ) : (
              <h2 className="text-sm font-bold text-slate-900 truncate">
                {counterpart?.fullName || "Cliente WorkIn"}
              </h2>
            )}
            <p className="text-[11px] text-slate-400 truncate">
              {isClient
                ? conversation.freelancer?.headline || "Freelancer verificado"
                : "Cliente"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isFreelancerInChat && isKycApproved && (
            <Button
              variant="emerald"
              size="sm"
              onClick={() => setProposalModalOpen(true)}
            >
              📄 Enviar Propuesta
            </Button>
          )}

          {conversation.order && (
            <Link
              to={`/orders/${conversation.order.id}`}
              className="hidden sm:flex items-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-700 transition-colors"
            >
              <span className="font-semibold truncate max-w-[140px]">
                📋 {conversation.order.title}
              </span>
              <span className="text-[10px] font-bold text-emerald-700 bg-white px-1.5 py-0.5 rounded border border-emerald-200 tabular-money">
                {conversation.order.price !== null
                  ? formatCurrency(
                      conversation.order.price,
                      (conversation.order.currency || "BOB") as CurrencyCode
                    )
                  : "En acuerdo"}
              </span>
            </Link>
          )}
        </div>
      </div>

      {/* Conversation safety banner */}
      {!hasActiveEscrow && (
        <div className="px-4 py-2 bg-slate-900 text-slate-200 text-[11px] flex items-center justify-between gap-2 shrink-0">
          <span>
            🔒 <strong className="text-emerald-400">Tu seguridad primero:</strong> acuerda aquí con
            una Propuesta Formal para contar con pago protegido. Los datos de contacto directo se
            habilitan al confirmar el pedido.
          </span>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 text-xs gap-2">
            <span className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
            Cargando mensajes...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-slate-400 text-xs py-12">
            <span className="text-2xl mb-1">💬</span>
            <p className="font-semibold text-slate-700">Comienza la conversación</p>
            <p className="text-[11px] mt-0.5 max-w-xs">
              Coordina los detalles aquí y, cuando estén listos, el profesional puede enviar una Propuesta Formal con pago protegido.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = user?.id === msg.senderId;

            // Embedded Interactive Formal Proposal Card
            if (msg.messageType === "proposal" && msg.proposal) {
              const prop = msg.proposal;
              const split = calculateSplitFees(prop.subtotal);
              const isPending = prop.status === "pending";

              return (
                <div
                  key={msg.id}
                  className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                >
                  <div className="w-full max-w-md rounded-2xl bg-white border-2 border-slate-900/15 shadow-sm overflow-hidden">
                    <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold flex items-center gap-1.5">
                        <span>📄</span>
                        <span>Propuesta Formal WorkIn</span>
                      </span>
                      <Badge
                        variant={
                          prop.status === "accepted"
                            ? "emerald"
                            : prop.status === "rejected" || prop.status === "withdrawn"
                            ? "danger"
                            : "warning"
                        }
                        size="sm"
                      >
                        {prop.status === "pending"
                          ? "Pendiente"
                          : prop.status === "accepted"
                          ? "Aceptada"
                          : prop.status === "rejected"
                          ? "Rechazada"
                          : "Retirada"}
                      </Badge>
                    </div>

                    <div className="p-4 space-y-3 text-xs">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">{prop.title}</h4>
                        <p className="text-slate-600 mt-1 whitespace-pre-line">
                          {prop.description}
                        </p>
                      </div>

                      {prop.deliverables.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold uppercase text-slate-400">
                            Entregables
                          </span>
                          <ul className="space-y-1">
                            {prop.deliverables.map((d, i) => (
                              <li key={i} className="text-slate-700 flex items-start gap-1.5">
                                <span className="text-emerald-600">✓</span>
                                <span>{d}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {prop.paymentMode === "milestones" && prop.milestones.length > 0 && (
                        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                          <span className="text-[10px] font-bold uppercase text-slate-500 block">
                            Plan por Hitos ({prop.milestones.length})
                          </span>
                          {prop.milestones.map((m, i) => (
                            <div key={i} className="flex justify-between text-slate-700">
                              <span>
                                {i + 1}. {m.title} ({m.deliveryDays}d)
                              </span>
                              <span className="font-mono font-semibold">
                                {formatCurrency(m.subtotal, prop.currency)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3 space-y-1">
                        <div className="flex justify-between text-slate-700">
                          <span>Precio del servicio ({prop.currency})</span>
                          <span className="font-mono font-bold">
                            {formatCurrency(split.subtotal, prop.currency)}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Garantía de Pago Seguro (+5%)</span>
                          <span className="font-mono">
                            {formatCurrency(split.clientFee, prop.currency)}
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-emerald-200 pt-1 text-slate-900 font-bold">
                          <span>Total con pago protegido</span>
                          <span className="font-mono">
                            {formatCurrency(split.clientTotal, prop.currency)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>⏱️ {prop.deliveryDays} días</span>
                        <span>🔄 {prop.revisionsIncluded} revisiones</span>
                        <span>
                          {prop.paymentMode === "milestones" ? "Por Hitos" : "Pago Único"}
                        </span>
                      </div>

                      {/* Interactive Actions */}
                      {isPending && isClient && (
                        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                          <Button
                            variant="emerald"
                            size="sm"
                            className="flex-1"
                            loading={proposalActionId === prop.id}
                            onClick={() => handleAccept(prop.id)}
                          >
                            ✓ Aceptar propuesta y continuar
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={proposalActionId === prop.id}
                            onClick={() => handleProposalStatus(prop.id, "rejected")}
                          >
                            Rechazar
                          </Button>
                        </div>
                      )}

                      {isPending && isFreelancerInChat && (
                        <div className="flex justify-end pt-2 border-t border-slate-100">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={proposalActionId === prop.id}
                            onClick={() => handleProposalStatus(prop.id, "withdrawn")}
                          >
                            Retirar propuesta
                          </Button>
                        </div>
                      )}

                      {prop.status === "accepted" && prop.resultingOrderId && (
                        <Link to={`/orders/${prop.resultingOrderId}`} className="block pt-1">
                          <Button variant="primary" size="sm" className="w-full">
                            Ver pedido →
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`flex items-end gap-2 ${isMine ? "justify-end" : "justify-start"}`}
              >
                {!isMine && (
                  <div className="w-7 h-7 rounded-lg bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-700 shrink-0 mb-1 overflow-hidden">
                    {msg.sender?.avatarUrl ? (
                      <img src={msg.sender.avatarUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span>{(msg.sender?.fullName || "U")[0].toUpperCase()}</span>
                    )}
                  </div>
                )}

                <div className="max-w-[85%] sm:max-w-[70%] space-y-1">
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-2xs whitespace-pre-wrap break-words ${
                      isMine
                        ? "bg-slate-900 text-white rounded-br-xs"
                        : "bg-white text-slate-900 border border-slate-200/90 rounded-bl-xs"
                    }`}
                  >
                    {msg.content}

                    {msg.flaggedEvasion && (
                      <div className="mt-1.5 text-[10px] text-amber-300 font-medium">
                        🛡️ Datos de contacto ocultos automáticamente mientras el pedido no esté confirmado
                      </div>
                    )}

                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-white/15 space-y-1.5">
                        {msg.attachments.map((att, idx) => (
                          <a
                            key={idx}
                            href={att.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`flex items-center gap-2 p-1.5 rounded-lg text-[11px] transition-colors ${
                              isMine
                                ? "bg-white/10 hover:bg-white/20 text-white"
                                : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                            }`}
                          >
                            <span>📎</span>
                            <span className="truncate underline font-medium">{att.name}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  <div
                    className={`flex items-center gap-1 text-[10px] text-slate-400 px-1 ${
                      isMine ? "justify-end" : "justify-start"
                    }`}
                  >
                    <span>{formatMessageDate(msg.createdAt)}</span>
                    {isMine && (
                      <span className={msg.isRead ? "text-emerald-600 font-bold" : "text-slate-400"}>
                        {msg.isRead ? "✓✓" : "✓"}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Pending Attachments */}
      {attachmentsList.length > 0 && (
        <div className="px-4 py-2 bg-slate-100 border-t border-slate-200 flex flex-wrap gap-2">
          {attachmentsList.map((att, idx) => (
            <div
              key={idx}
              className="flex items-center gap-1.5 bg-white border border-slate-200 px-2.5 py-1 rounded-lg text-xs text-slate-700"
            >
              <span>📎</span>
              <span className="truncate max-w-[150px] font-medium">{att.name}</span>
              <button
                type="button"
                onClick={() => setAttachmentsList((prev) => prev.filter((_, i) => i !== idx))}
                className="text-slate-400 hover:text-rose-600 ml-1 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Composer */}
      <div className="p-3 sm:p-4 bg-white border-t border-slate-200 space-y-2">
        {evasionNotice && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900">
            🛡️ Por tu seguridad, ocultamos datos de contacto o pago externo mientras el pedido no
            esté confirmado. Usa una Propuesta Formal aquí mismo.
          </div>
        )}

        {sendError && (
          <p className="text-xs text-rose-600 px-1 font-medium">⚠️ {sendError}</p>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
          onChange={handleFileChange}
          className="hidden"
        />

        <form onSubmit={handleSend} className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingAttachment}
            className="p-2.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors shrink-0 cursor-pointer"
            title="Adjuntar archivo"
          >
            {uploadingAttachment ? "⏳" : "📎"}
          </button>

          <div className="flex-1">
            <textarea
              rows={1}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escribe un mensaje... (Enter para enviar)"
              className="w-full text-xs p-3 max-h-32 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900 focus:bg-white resize-none placeholder:text-slate-400"
              disabled={sending}
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={sending || (!inputText.trim() && attachmentsList.length === 0)}
            className="h-10 px-4 shrink-0"
          >
            {sending ? "..." : "Enviar"}
          </Button>
        </form>
      </div>

      {/* Formal Proposal Modal */}
      <ChatProposalModal
        open={proposalModalOpen}
        onClose={() => setProposalModalOpen(false)}
        onSubmit={onSendProposal}
      />
    </div>
  );
};
