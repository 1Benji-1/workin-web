import React, { useState } from "react";
import { Button, Modal } from "@freelance/ui";
import { getDisputeReasonLabel } from "@freelance/core";
import type { DisputeReason } from "@freelance/core";
import type { MessageAttachment } from "@freelance/types";
import { uploadMediaFile } from "../../shared/lib/storage";

interface DisputeModalProps {
  orderId: string;
  orderTitle: string;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    reason: string,
    description: string,
    evidenceAttachments?: MessageAttachment[]
  ) => Promise<{ success: boolean; error?: string | null }>;
}

const DISPUTE_REASONS: DisputeReason[] = [
  "entregables_incompletos",
  "calidad_deficiente",
  "desacuerdo_alcance",
  "cliente_no_responde",
  "cliente_rechaza_sin_motivo",
  "otro",
];

export const DisputeModal: React.FC<DisputeModalProps> = ({
  orderTitle,
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [selectedReason, setSelectedReason] = useState<DisputeReason>("entregables_incompletos");
  const [description, setDescription] = useState("");
  const [attachments, setAttachments] = useState<MessageAttachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setErrorMessage("Describe detalladamente los hechos para iniciar la mediación.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    const res = await onSubmit(selectedReason, description.trim(), attachments);
    setIsSubmitting(false);

    if (res.success) {
      setDescription("");
      setAttachments([]);
      onClose();
    } else {
      setErrorMessage(res.error || "Ocurrió un error al abrir la disputa.");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Abrir Disputa y Solicitar Mediación"
      subtitle={`Orden: ${orderTitle}`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-950 leading-relaxed">
          <strong>🔒 Pausa inmediata del pago:</strong> Tu dinero quedará resguardado hasta que el
          equipo de Soporte WorkIn revise las evidencias de ambas partes y emita una resolución justa.
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Motivo Principal
          </label>
          <select
            value={selectedReason}
            onChange={(e) => setSelectedReason(e.target.value as DisputeReason)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs text-slate-900 bg-white focus:border-slate-900 focus:outline-none"
          >
            {DISPUTE_REASONS.map((r) => (
              <option key={r} value={r}>
                {getDisputeReasonLabel(r)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Exposición de Hechos
          </label>
          <textarea
            rows={5}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Explica los hechos objetivos, entregables acordados y qué resolución solicitas..."
            className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Adjuntar Evidencia (Capturas, PDFs, Logs)
          </label>
          <input
            type="file"
            accept="image/*,.pdf,.zip,.txt"
            onChange={handleFileChange}
            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 py-1.5 file:text-xs file:font-semibold file:text-white"
          />
          {uploading && <p className="text-xs text-indigo-600 mt-1">Subiendo evidencia...</p>}
          {attachments.length > 0 && (
            <ul className="mt-2 space-y-1">
              {attachments.map((att, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg"
                >
                  <span>📎 {att.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-600 font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
            ⚠️ {errorMessage}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="danger"
            loading={isSubmitting}
            disabled={isSubmitting || uploading}
          >
            ⚖️ Confirmar y Abrir Disputa
          </Button>
        </div>
      </form>
    </Modal>
  );
};
