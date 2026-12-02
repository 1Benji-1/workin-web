import React, { useState } from "react";
import type { CurrencyCode } from "@freelance/types";
import { Button, Input } from "@freelance/ui";
import {
  calculateSplitFees,
  formatCurrency,
  getMinOrderSubtotal,
} from "@freelance/core";

interface SetFinalPricePanelProps {
  initialCurrency?: CurrencyCode;
  onConfirm: (freelancerPrice: number, currency: CurrencyCode) => Promise<void>;
  loading?: boolean;
}

export const SetFinalPricePanel: React.FC<SetFinalPricePanelProps> = ({
  initialCurrency = "BOB",
  onConfirm,
  loading = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currency, setCurrency] = useState<CurrencyCode>(initialCurrency);
  const [priceInput, setPriceInput] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const numericPrice = parseFloat(priceInput) || 0;
  const minPrice = getMinOrderSubtotal(currency);
  const split = calculateSplitFees(numericPrice);
  const isValidPrice = numericPrice >= minPrice;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPrice) {
      setErrorMsg(
        `El monto mínimo permitido en ${currency} es ${formatCurrency(minPrice, currency)}.`
      );
      return;
    }
    setErrorMsg(null);
    await onConfirm(numericPrice, currency);
  };

  if (!isOpen) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase tracking-wider">
            ⚡ Acción requerida del Profesional
          </span>
          <h3 className="font-bold text-slate-900 text-base">
            ¿Acordaste el alcance final con el cliente?
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Confirma el precio acordado en Bs. o USD para habilitar el pago seguro del cliente.
            Tarifa transparente: <strong>5% Garantía de Pago Seguro (cliente) + 5% comisión de servicio</strong>.
          </p>
        </div>

        <Button
          size="md"
          variant="emerald"
          onClick={() => setIsOpen(true)}
          className="shrink-0"
        >
          Confirmar precio y habilitar pago →
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md space-y-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
            Confirmación de precio del pedido
          </span>
          <h3 className="text-lg font-bold text-slate-900">
            Fijar Precio Acordado
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          ✕ Cancelar
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-5 items-start">
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Moneda del Pedido
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900"
              >
                <option value="BOB">🇧🇴 BOB (Bolivianos)</option>
                <option value="USD">🇺🇸 USD (Dólares)</option>
              </select>
            </div>

            <Input
              label={`Precio del Servicio (${currency})`}
              type="number"
              min={minPrice}
              step="any"
              placeholder={currency === "USD" ? "Ej: 155" : "Ej: 1000"}
              value={priceInput}
              onChange={(e) => {
                setPriceInput(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              required
              helperText={`Mínimo: ${formatCurrency(minPrice, currency)}.`}
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Desglose Transparente
            </span>

            <div className="flex justify-between text-slate-600">
              <span>Precio del servicio:</span>
              <span className="font-mono font-semibold text-slate-900">
                {formatCurrency(split.subtotal, currency)}
              </span>
            </div>

            <div className="flex justify-between text-slate-500">
              <span>Comisión de servicio (-5%):</span>
              <span className="font-mono text-rose-600">
                - {formatCurrency(split.freelancerFee, currency)}
              </span>
            </div>

            <div className="flex justify-between text-emerald-700 font-bold border-t border-slate-200 pt-2">
              <span>Tu ganancia neta en Billetera:</span>
              <span className="font-mono">{formatCurrency(split.freelancerNet, currency)}</span>
            </div>

            <div className="flex justify-between text-slate-600 pt-2 border-t border-slate-200">
              <span>Garantía de Pago Seguro (+5%):</span>
              <span className="font-mono">{formatCurrency(split.clientFee, currency)}</span>
            </div>

            <div className="flex justify-between items-baseline font-bold text-slate-900 text-sm">
              <span>Total a pagar por el cliente:</span>
              <span className="font-mono">{formatCurrency(split.clientTotal, currency)}</span>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {errorMsg}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setIsOpen(false)}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="emerald"
            size="lg"
            loading={loading}
            disabled={!isValidPrice || loading}
          >
            Confirmar precio ({formatCurrency(split.clientTotal, currency)})
          </Button>
        </div>
      </form>
    </div>
  );
};
