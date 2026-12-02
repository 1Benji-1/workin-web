import React, { useEffect, useState } from "react";
import { Button, Badge, Modal } from "@freelance/ui";
import { calculateSplitFees, formatCurrency } from "@freelance/core";
import { getUserWallets } from "@freelance/api";
import type {
  OrderWithDetails,
  OrderMilestone,
  CurrencyCode,
  PaymentProviderType,
} from "@freelance/types";
import { supabase } from "../../shared/lib/supabaseClient";
import { useAuth } from "../../shared/context/AuthContext";
import { useCurrency } from "../../shared/context/CurrencyContext";

interface PaymentModalProps {
  order: OrderWithDetails;
  milestone?: OrderMilestone | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirmPayment: (
    paymentMethod: PaymentProviderType,
    milestoneId?: string | null
  ) => Promise<{ success: boolean; error?: string | null }>;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  order,
  milestone,
  isOpen,
  onClose,
  onConfirmPayment,
}) => {
  const { user } = useAuth();
  const { formatWithReference } = useCurrency();

  const orderCurrency = (milestone?.currency || order.currency || "BOB") as CurrencyCode;
  // Método externo único actual: USDT (internamente 'solana_usdc' por compatibilidad con BD/RPC)
  const [selectedMethod, setSelectedMethod] = useState<PaymentProviderType>("solana_usdc");
  const [walletAvailable, setWalletAvailable] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !user) return;
    setSelectedMethod("solana_usdc");
    setErrorMessage(null);
    getUserWallets(supabase, user.id).then(({ data }) => {
      const w = data.find((item) => item.currency === orderCurrency);
      setWalletAvailable(w?.availableBalance || 0);
    });
  }, [isOpen, user, orderCurrency]);

  const subtotal = milestone
    ? milestone.subtotal
    : order.subtotal ?? order.freelancerPrice ?? (order.price ? order.price / 1.05 : 0);
  const split = calculateSplitFees(subtotal);
  const total = milestone ? milestone.totalCharged : order.price ?? split.clientTotal;
  const totalRef = formatWithReference(total, orderCurrency);
  const insufficientWallet =
    selectedMethod === "wallet_balance" && walletAvailable < total;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (insufficientWallet) {
      setErrorMessage(
        `Saldo insuficiente en tu Billetera ${orderCurrency} (disponible: ${formatCurrency(walletAvailable, orderCurrency)}).`
      );
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    const result = await onConfirmPayment(selectedMethod, milestone?.id || null);
    setIsProcessing(false);

    if (result.success) {
      onClose();
    } else {
      setErrorMessage(result.error || "Ocurrió un error al procesar tu pago protegido.");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={milestone ? `Pagar etapa: ${milestone.title}` : "Completar Pago Protegido"}
      subtitle={`Pedido: ${order.title}`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Resumen económico */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Precio del servicio ({orderCurrency})</span>
            <span className="font-mono font-semibold text-slate-900">
              {formatCurrency(split.subtotal, orderCurrency)}
            </span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Garantía de Pago Seguro (+5%)</span>
            <span className="font-mono font-semibold text-slate-900">
              + {formatCurrency(split.clientFee, orderCurrency)}
            </span>
          </div>
          <div className="flex justify-between items-baseline border-t border-slate-200 pt-2.5 text-slate-900">
            <span className="font-bold text-sm">Total a pagar</span>
            <div className="text-right">
              <span className="text-xl font-extrabold font-mono block">
                {totalRef.primary}
              </span>
              {totalRef.reference && (
                <span className="text-[11px] text-slate-400 font-mono">
                  {totalRef.reference}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Método de pago único externo: USDT (+ saldo WorkIn solo si disponible > 0) */}
        <div className="space-y-2.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Método de pago
          </label>

          {/* 1. USDT (Red Solana) */}
          <label
            className={`flex items-center justify-between gap-3 p-4 rounded-xl border text-xs cursor-pointer transition-all ${
              selectedMethod === "solana_usdc"
                ? "border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <div className="flex items-start gap-3">
              <input
                type="radio"
                name="paymentMethod"
                value="solana_usdc"
                checked={selectedMethod === "solana_usdc"}
                onChange={() => setSelectedMethod("solana_usdc")}
                className="accent-emerald-600 mt-0.5"
              />
              <div>
                <span className="font-bold text-slate-900 block">
                  💵 Pago seguro en USDT (Red Solana)
                </span>
                <span className="text-[11px] text-slate-500 leading-relaxed block mt-0.5">
                  Pago rápido y protegido en dólares digitales USDT. Tu dinero queda resguardado por
                  WorkIn hasta que apruebes la entrega.
                </span>
              </div>
            </div>
            <Badge variant="emerald" size="sm">
              USDT
            </Badge>
          </label>

          {/* 2. Saldo disponible en Billetera WorkIn (solo si > 0) */}
          {walletAvailable > 0 && (
            <label
              className={`flex items-center justify-between gap-3 p-4 rounded-xl border text-xs cursor-pointer transition-all ${
                selectedMethod === "wallet_balance"
                  ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="wallet_balance"
                  checked={selectedMethod === "wallet_balance"}
                  onChange={() => setSelectedMethod("wallet_balance")}
                  className="accent-slate-900 mt-0.5"
                />
                <div>
                  <span className="font-bold text-slate-900 block">
                    💼 Usar saldo disponible en mi Billetera WorkIn ({orderCurrency})
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Disponible:{" "}
                    <strong className="font-mono text-slate-800">
                      {formatCurrency(walletAvailable, orderCurrency)}
                    </strong>
                  </span>
                </div>
              </div>
              <Badge variant={walletAvailable >= total ? "emerald" : "neutral"} size="sm">
                {walletAvailable >= total ? "Suficiente" : "Saldo parcial"}
              </Badge>
            </label>
          )}
        </div>

        {/* Panel informativo limpio de confirmación USDT */}
        {selectedMethod === "solana_usdc" && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 text-xs space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-emerald-950">
                Referencia del pedido
              </span>
              <span className="font-mono font-bold text-emerald-800">
                WK-{order.id.slice(0, 8).toUpperCase()}
              </span>
            </div>
            <p className="text-[11px] text-emerald-900/80 leading-relaxed">
              Al confirmar, tu pago de{" "}
              <strong className="font-mono">{formatCurrency(total, orderCurrency)}</strong> quedará
              protegido y el profesional podrá comenzar a trabajar de inmediato.
            </p>
          </div>
        )}

        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-700">
            ⚠️ {errorMessage}
          </div>
        )}

        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-end gap-3">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isProcessing}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="emerald"
              size="lg"
              loading={isProcessing}
              disabled={isProcessing || insufficientWallet}
            >
              {selectedMethod === "wallet_balance"
                ? `🔒 Pagar de forma segura ${formatCurrency(total, orderCurrency)} con saldo WorkIn`
                : `🔒 Pagar de forma segura ${formatCurrency(total, orderCurrency)} en USDT`}
            </Button>
          </div>
          <p className="text-[11px] text-slate-500 text-right">
            Tu dinero queda resguardado por WorkIn hasta que apruebes la entrega.
          </p>
        </div>
      </form>
    </Modal>
  );
};
