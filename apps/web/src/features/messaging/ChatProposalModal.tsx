import React, { useState } from "react";
import type { CurrencyCode, PaymentMode, MilestonePlanInput } from "@freelance/types";
import { calculateSplitFees, formatCurrency, getMinOrderSubtotal } from "@freelance/core";
import { Modal, Input, Button } from "@freelance/ui";

export interface ChatProposalFormValues {
  title: string;
  description: string;
  currency: CurrencyCode;
  subtotal: number;
  deliveryDays: number;
  revisionsIncluded: number;
  paymentMode: PaymentMode;
  deliverables: string[];
  milestones: MilestonePlanInput[];
}

interface ChatProposalModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: ChatProposalFormValues) => Promise<{ success: boolean; error?: string }>;
}

export function ChatProposalModal({ open, onClose, onSubmit }: ChatProposalModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deliverablesText, setDeliverablesText] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>("BOB");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("single");
  const [subtotal, setSubtotal] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("5");
  const [revisionsIncluded, setRevisionsIncluded] = useState("2");
  const [milestones, setMilestones] = useState<MilestonePlanInput[]>([
    { title: "Hito 1: Avance inicial", subtotal: 0, deliveryDays: 3 },
    { title: "Hito 2: Entrega final", subtotal: 0, deliveryDays: 3 },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const milestonesSum = milestones.reduce((acc, m) => acc + (Number(m.subtotal) || 0), 0);
  const effectiveSubtotal =
    paymentMode === "milestones" ? milestonesSum : parseFloat(subtotal) || 0;
  const split = calculateSplitFees(effectiveSubtotal);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const minAmount = getMinOrderSubtotal(currency);
    if (effectiveSubtotal < minAmount) {
      setErrorMsg(`El monto mínimo en ${currency} es ${formatCurrency(minAmount, currency)}.`);
      return;
    }

    if (paymentMode === "milestones") {
      if (milestones.some((m) => !m.title.trim() || Number(m.subtotal) <= 0)) {
        setErrorMsg("Completa título y monto mayor a 0 en todos los hitos.");
        return;
      }
    }

    const deliverables = deliverablesText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    setSubmitting(true);
    const res = await onSubmit({
      title,
      description,
      currency,
      subtotal: effectiveSubtotal,
      deliveryDays:
        paymentMode === "milestones"
          ? milestones.reduce((acc, m) => acc + Math.max(1, Number(m.deliveryDays) || 1), 0)
          : Math.max(1, parseInt(deliveryDays, 10) || 1),
      revisionsIncluded: Math.max(0, parseInt(revisionsIncluded, 10) || 2),
      paymentMode,
      deliverables,
      milestones: paymentMode === "milestones" ? milestones : [],
    });
    setSubmitting(false);

    if (!res.success) {
      setErrorMsg(res.error || "No se pudo enviar la propuesta.");
      return;
    }

    setTitle("");
    setDescription("");
    setDeliverablesText("");
    setSubtotal("");
    onClose();
  };

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title="Enviar Propuesta Formal en el Chat"
      subtitle="El cliente podrá aceptarla en un clic para crear el pedido y realizar el pago protegido."
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {errorMsg}
          </div>
        )}

        <Input
          label="Título del Proyecto / Propuesta"
          placeholder="Ej: Diseño UI + Frontend Landing Page WorkIn"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Descripción del Alcance
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            placeholder="Resume lo acordado en el chat, alcance exacto y criterios de entrega..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Lista de Entregables (uno por línea)
          </label>
          <textarea
            rows={2}
            value={deliverablesText}
            onChange={(e) => setDeliverablesText(e.target.value)}
            placeholder={"Código fuente en repositorio\nDespliegue responsive verificado"}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
              Modalidad de Pago
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setPaymentMode("single")}
                className={`rounded-xl py-2 text-xs font-bold border cursor-pointer ${
                  paymentMode === "single"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200"
                }`}
              >
                Pago Único
              </button>
              <button
                type="button"
                onClick={() => setPaymentMode("milestones")}
                className={`rounded-xl py-2 text-xs font-bold border cursor-pointer ${
                  paymentMode === "milestones"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200"
                }`}
              >
                Por Hitos
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
              Moneda
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
            >
              <option value="BOB">🇧🇴 BOB (Bs.)</option>
              <option value="USD">🇺🇸 USD ($)</option>
            </select>
          </div>
        </div>

        {paymentMode === "single" ? (
          <div className="grid sm:grid-cols-3 gap-3">
            <Input
              label={`Subtotal (${currency})`}
              type="number"
              min={getMinOrderSubtotal(currency)}
              step="1"
              value={subtotal}
              onChange={(e) => setSubtotal(e.target.value)}
              required
            />
            <Input
              label="Entrega (Días)"
              type="number"
              min="1"
              value={deliveryDays}
              onChange={(e) => setDeliveryDays(e.target.value)}
              required
            />
            <Input
              label="Revisiones"
              type="number"
              min="0"
              max="10"
              value={revisionsIncluded}
              onChange={(e) => setRevisionsIncluded(e.target.value)}
              required
            />
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">Hitos del Proyecto</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setMilestones((prev) => [
                    ...prev,
                    { title: `Hito ${prev.length + 1}`, subtotal: 0, deliveryDays: 3 },
                  ])
                }
              >
                + Hito
              </Button>
            </div>
            {milestones.map((m, idx) => (
              <div
                key={idx}
                className="grid sm:grid-cols-12 gap-2 items-end rounded-xl bg-slate-50 border border-slate-200 p-2.5"
              >
                <div className="sm:col-span-6">
                  <Input
                    label={`Hito ${idx + 1}`}
                    value={m.title}
                    onChange={(e) =>
                      setMilestones((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, title: e.target.value } : item
                        )
                      )
                    }
                    required
                  />
                </div>
                <div className="sm:col-span-3">
                  <Input
                    label={currency}
                    type="number"
                    min="1"
                    value={m.subtotal || ""}
                    onChange={(e) =>
                      setMilestones((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, subtotal: parseFloat(e.target.value) || 0 }
                            : item
                        )
                      )
                    }
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    label="Días"
                    type="number"
                    min="1"
                    value={m.deliveryDays}
                    onChange={(e) =>
                      setMilestones((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, deliveryDays: parseInt(e.target.value, 10) || 1 }
                            : item
                        )
                      )
                    }
                    required
                  />
                </div>
                <div className="sm:col-span-1 text-right">
                  {milestones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setMilestones((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-xs font-bold text-rose-600 py-2 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {effectiveSubtotal > 0 && (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
            <div className="flex justify-between text-slate-600">
              <span>Cliente paga (+5% Garantía de Pago Seguro)</span>
              <span className="font-mono font-bold text-slate-900">
                {formatCurrency(split.clientTotal, currency)}
              </span>
            </div>
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>Tú recibes neto (-5% comisión WorkIn)</span>
              <span className="font-mono font-bold">
                {formatCurrency(split.freelancerNet, currency)}
              </span>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="emerald" loading={submitting}>
            Enviar Propuesta al Chat
          </Button>
        </div>
      </form>
    </Modal>
  );
}
