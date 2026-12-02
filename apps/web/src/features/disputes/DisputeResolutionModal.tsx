import React, { useState } from "react";
import { Button, Modal } from "@freelance/ui";
import { calculateDisputeSplitV3, formatCurrency } from "@freelance/core";
import type { DisputeDecision } from "@freelance/core";
import type { CurrencyCode, DisputeRefundDestination } from "@freelance/types";

interface DisputeResolutionModalProps {
  orderPrice: number;
  orderSubtotal?: number;
  orderClientFee?: number;
  currency?: CurrencyCode;
  isOpen: boolean;
  onClose: () => void;
  onResolve: (
    decision: DisputeDecision,
    freelancerPercentage: number,
    notes: string,
    refundDestination: DisputeRefundDestination
  ) => Promise<{ success: boolean; error?: string | null }>;
}

export const DisputeResolutionModal: React.FC<DisputeResolutionModalProps> = ({
  orderPrice,
  orderSubtotal,
  orderClientFee,
  currency = "BOB",
  isOpen,
  onClose,
  onResolve,
}) => {
  const [decision, setDecision] = useState<DisputeDecision>("liberar_parcial");
  const [percentage, setPercentage] = useState<number>(50);
  const [refundDestination, setRefundDestination] = useState<DisputeRefundDestination>("wallet");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const subtotal = orderSubtotal ?? Number((orderPrice / 1.05).toFixed(2));
  const clientFee = orderClientFee ?? Number((orderPrice - subtotal).toFixed(2));
  const finalPct =
    decision === "no_liberar" ? 0 : decision === "liberar_completo" ? 100 : percentage;

  const split = calculateDisputeSplitV3(subtotal, clientFee, finalPct, refundDestination);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      setErrorMessage("Ingresa la justificación oficial del veredicto.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    const res = await onResolve(decision, finalPct, notes.trim(), refundDestination);
    setIsSubmitting(false);

    if (res.success) {
      onClose();
    } else {
      setErrorMessage(res.error || "Ocurrió un error al emitir la resolución.");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Emitir Veredicto Oficial (Soporte / Admin)"
      subtitle={`Total resguardado: ${formatCurrency(split.clientPaidTotal, currency)} (Servicio ${formatCurrency(subtotal, currency)} + 5% Garantía ${formatCurrency(clientFee, currency)})`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Decisión del Mediador
          </label>

          {[
            {
              val: "no_liberar" as DisputeDecision,
              title: "❌ No Liberar Fondos (Reembolso al Cliente)",
              desc: "Incumplimiento verificable del freelancer. Se reembolsa al cliente según la doble regla financiera.",
            },
            {
              val: "liberar_completo" as DisputeDecision,
              title: "✅ Liberar Pago Completo (100% Freelancer)",
              desc: "Entrega conforme a lo pactado. Freelancer recibe subtotal menos 5% en su Billetera.",
            },
            {
              val: "liberar_parcial" as DisputeDecision,
              title: "⚖️ Liberación Parcial (División Proporcional)",
              desc: "Avance intermedio comprobable. Se divide el subtotal entre ambas partes.",
            },
          ].map((opt) => (
            <label
              key={opt.val}
              className={`flex items-start gap-3 p-3.5 rounded-xl border text-xs cursor-pointer transition-all ${
                decision === opt.val
                  ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <input
                type="radio"
                name="decision"
                checked={decision === opt.val}
                onChange={() => setDecision(opt.val)}
                className="mt-0.5 accent-slate-900"
              />
              <div>
                <span className="font-bold text-slate-900 block">{opt.title}</span>
                <span className="text-[11px] text-slate-500 block mt-0.5">{opt.desc}</span>
              </div>
            </label>
          ))}
        </div>

        {/* Double Financial Rule selector when Refunding 100% */}
        {decision === "no_liberar" && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-2 text-xs">
            <span className="font-bold text-indigo-950 block uppercase text-[11px]">
              Destino del Reembolso (Doble Regla Financiera)
            </span>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="radio"
                name="refundDest"
                checked={refundDestination === "wallet"}
                onChange={() => setRefundDestination("wallet")}
                className="mt-0.5 accent-emerald-600"
              />
              <span>
                <strong>Billetera WorkIn (100% Total):</strong> Cliente recupera{" "}
                <strong className="font-mono">{formatCurrency(split.clientPaidTotal, currency)}</strong>{" "}
                (incluye el 5% de protección). WorkIn retiene 0.
              </span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="radio"
                name="refundDest"
                checked={refundDestination === "external"}
                onChange={() => setRefundDestination("external")}
                className="mt-0.5 accent-slate-900"
              />
              <span>
                <strong>Reembolso Externo:</strong> Cliente recupera el 100% del monto del servicio
                (<strong className="font-mono">{formatCurrency(subtotal, currency)}</strong>);
                WorkIn retiene el 5% de Garantía de Pago Seguro (<strong className="font-mono">{formatCurrency(clientFee, currency)}</strong>).
              </span>
            </label>
          </div>
        )}

        {/* Slider for partial split */}
        {decision === "liberar_parcial" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-2 text-xs">
            <div className="flex justify-between font-bold">
              <span className="text-slate-700">Porcentaje sobre Subtotal para Freelancer</span>
              <span className="font-mono text-slate-900">{percentage}%</span>
            </div>
            <input
              type="range"
              min="5"
              max="95"
              step="5"
              value={percentage}
              onChange={(e) => setPercentage(Number(e.target.value))}
              className="w-full accent-slate-900"
            />
          </div>
        )}

        {/* Live exact accounting breakdown */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-xs">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">
            Liquidación Contable Exacta ({currency})
          </span>
          <div className="flex justify-between text-slate-700">
            <span>Neto a Billetera Freelancer (-5% sobre su parte)</span>
            <span className="font-mono font-bold text-emerald-700">
              {formatCurrency(split.freelancerNet, currency)}
            </span>
          </div>
          <div className="flex justify-between text-slate-700">
            <span>Reembolso al Cliente ({refundDestination === "wallet" ? "Billetera" : "Externo"})</span>
            <span className="font-mono font-bold text-indigo-700">
              {formatCurrency(split.clientRefund, currency)}
            </span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-1.5 text-slate-500">
            <span>Comisión retenida por WorkIn</span>
            <span className="font-mono font-semibold">
              {formatCurrency(split.platformFee, currency)}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Fundamentación Oficial del Veredicto
          </label>
          <textarea
            rows={3}
            required
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Documenta el análisis de evidencias y la base del fallo..."
            className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
          />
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
          <Button type="submit" variant="primary" loading={isSubmitting}>
            ⚖️ Ejecutar Veredicto Definitivo
          </Button>
        </div>
      </form>
    </Modal>
  );
};
