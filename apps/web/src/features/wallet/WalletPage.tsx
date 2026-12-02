import React, { useEffect, useState, useCallback } from "react";
import type {
  Wallet,
  WalletTransaction,
  WithdrawalRequest,
  CurrencyCode,
} from "@freelance/types";
import {
  getUserWallets,
  getWalletTransactions,
  getWithdrawalRequests,
  requestWalletWithdrawal,
} from "@freelance/api";
import {
  formatCurrency,
  getWithdrawalStatusLabel,
  getWithdrawalMethodLabel,
} from "@freelance/core";
import { Card, Button, Badge, Input, Modal, EmptyState } from "@freelance/ui";
import { DashboardLayout } from "../../shared/components/DashboardLayout";
import { supabase } from "../../shared/lib/supabaseClient";
import { useAuth } from "../../shared/context/AuthContext";

const TX_TYPE_LABELS: Record<string, { label: string; sign: "+" | "-" | ""; tone: string }> = {
  escrow_hold: { label: "Pago resguardado", sign: "", tone: "text-indigo-700" },
  escrow_release: { label: "Pago liberado a tu billetera", sign: "+", tone: "text-emerald-700" },
  escrow_refund_wallet: { label: "Reembolso acreditado en billetera", sign: "+", tone: "text-emerald-700" },
  refund_credit: { label: "Reembolso acreditado en billetera", sign: "+", tone: "text-emerald-700" },
  escrow_refund_external: { label: "Reembolso a método original", sign: "+", tone: "text-emerald-700" },
  wallet_payment: { label: "Pago de pedido con saldo", sign: "-", tone: "text-rose-700" },
  order_payment_debit: { label: "Pago de pedido con saldo", sign: "-", tone: "text-rose-700" },
  withdrawal_request: { label: "Solicitud de retiro", sign: "-", tone: "text-amber-700" },
  withdrawal_completed: { label: "Retiro completado", sign: "-", tone: "text-slate-700" },
  withdrawal_rejected: { label: "Devolución por retiro rechazado", sign: "+", tone: "text-emerald-700" },
  withdrawal_rejected_refund: { label: "Devolución por retiro rechazado", sign: "+", tone: "text-emerald-700" },
};

export default function WalletPage() {
  const { user, profile } = useAuth();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Withdrawal modal state — único método activo: USDT (internamente 'solana_usdc')
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [withdrawCurrency, setWithdrawCurrency] = useState<CurrencyCode>("BOB");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [solanaAddress, setSolanaAddress] = useState(profile?.solanaWalletAddress || "");
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);

  const loadWalletData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [wRes, txRes, wdRes] = await Promise.all([
      getUserWallets(supabase, user.id),
      getWalletTransactions(supabase, user.id, 50),
      getWithdrawalRequests(supabase, { userId: user.id }),
    ]);
    setWallets(wRes.data);
    setTransactions(txRes.data);
    setWithdrawals(wdRes.data);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadWalletData();
  }, [loadWalletData]);

  const bobWallet = wallets.find((w) => w.currency === "BOB") || {
    currency: "BOB" as CurrencyCode,
    availableBalance: 0,
    escrowBalance: 0,
    totalEarned: 0,
    totalWithdrawn: 0,
  };
  const usdWallet = wallets.find((w) => w.currency === "USD") || {
    currency: "USD" as CurrencyCode,
    availableBalance: 0,
    escrowBalance: 0,
    totalEarned: 0,
    totalWithdrawn: 0,
  };

  const selectedWallet = withdrawCurrency === "USD" ? usdWallet : bobWallet;

  const openWithdrawFor = (cur: CurrencyCode) => {
    setWithdrawCurrency(cur);
    setWithdrawAmount("");
    setSolanaAddress(profile?.solanaWalletAddress || "");
    setFeedback(null);
    setWithdrawModalOpen(true);
  };

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(withdrawAmount) || 0;
    if (amountNum <= 0 || amountNum > selectedWallet.availableBalance) {
      setFeedback({
        type: "error",
        text: "Ingresa un monto válido dentro de tu saldo disponible.",
      });
      return;
    }

    if (!solanaAddress.trim()) {
      setFeedback({
        type: "error",
        text: "Ingresa tu dirección de billetera Solana para recibir el retiro en USDT.",
      });
      return;
    }

    setSubmittingWithdraw(true);
    const { error } = await requestWalletWithdrawal(supabase, {
      currency: withdrawCurrency,
      amount: amountNum,
      method: "solana_usdc",
      destinationDetails: { solana_address: solanaAddress.trim() },
    });
    setSubmittingWithdraw(false);

    if (error) {
      setFeedback({ type: "error", text: error.message });
      return;
    }

    setWithdrawModalOpen(false);
    setFeedback({
      type: "success",
      text: `Solicitud de retiro por ${formatCurrency(amountNum, withdrawCurrency)} enviada. Nuestro equipo de pagos la procesará a la brevedad.`,
    });
    await loadWalletData();
  };

  return (
    <DashboardLayout
      title="Mi Billetera"
      subtitle="Tus saldos, dinero en pedidos activos, historial de transacciones y retiros en USDT."
    >
      {feedback && (
        <div
          className={`p-4 rounded-xl text-sm font-medium border ${
            feedback.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-700 border-rose-200"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Dual Currency Wallet Cards */}
      <div className="grid md:grid-cols-2 gap-5">
        {[
          { title: "Billetera Bolivianos (BOB)", flag: "🇧🇴", data: bobWallet, cur: "BOB" as CurrencyCode },
          { title: "Billetera Dólares (USD)", flag: "🇺🇸", data: usdWallet, cur: "USD" as CurrencyCode },
        ].map((item) => (
          <div
            key={item.cur}
            className="rounded-3xl bg-slate-900 text-white p-6 shadow-md space-y-5 border border-slate-800"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                {item.flag} {item.title}
              </span>
              <Badge variant="emerald" size="sm">
                {item.cur}
              </Badge>
            </div>

            <div>
              <span className="text-[11px] text-slate-400 block">Saldo Disponible</span>
              <span className="text-3xl font-extrabold tracking-tight tabular-money block mt-0.5">
                {formatCurrency(item.data.availableBalance, item.cur)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-800 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block">En pedidos activos</span>
                <span className="font-mono font-bold text-indigo-300">
                  {formatCurrency(item.data.escrowBalance, item.cur)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Total Ganado</span>
                <span className="font-mono font-bold text-emerald-300">
                  {formatCurrency(item.data.totalEarned, item.cur)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Retirado</span>
                <span className="font-mono font-bold text-slate-300">
                  {formatCurrency(item.data.totalWithdrawn, item.cur)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Button
                variant="emerald"
                size="sm"
                disabled={item.data.availableBalance <= 0}
                onClick={() => openWithdrawFor(item.cur)}
              >
                Retirar en USDT ({item.cur})
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Withdrawal Requests */}
      <Card
        title={`Solicitudes de Retiro (${withdrawals.length})`}
        description="Retiros directos hacia tu billetera USDT (Red Solana)"
      >
        {loading ? (
          <div className="py-6 text-center text-xs text-slate-400">Cargando retiros...</div>
        ) : withdrawals.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">
            Aún no has solicitado retiros. Tu saldo disponible también puede usarse para contratar otros servicios.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {withdrawals.map((wd) => (
              <div
                key={wd.id}
                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 tabular-money text-sm">
                      {formatCurrency(wd.amount, wd.currency)}
                    </span>
                    <Badge
                      variant={
                        wd.status === "completed"
                          ? "emerald"
                          : wd.status === "rejected"
                          ? "danger"
                          : "warning"
                      }
                      size="sm"
                    >
                      {getWithdrawalStatusLabel(wd.status)}
                    </Badge>
                    <span className="text-slate-500 font-medium text-[11px]">
                      {getWithdrawalMethodLabel(wd.method)}
                    </span>
                  </div>
                  <p className="text-slate-500">
                    {new Date(wd.createdAt).toLocaleString("es-BO")}
                    {wd.adminNotes ? ` · Nota: ${wd.adminNotes}` : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Historial de transacciones */}
      <Card
        title="Historial de transacciones"
        description="Registro de tus cobros liberados, reembolsos, pagos con saldo y retiros"
      >
        {loading ? (
          <div className="py-8 text-center text-xs text-slate-400">Cargando movimientos...</div>
        ) : transactions.length === 0 ? (
          <EmptyState
            icon="📒"
            title="Sin movimientos todavía"
            description="Tus cobros por pedidos aprobados, reembolsos a billetera y retiros aparecerán registrados aquí."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {transactions.map((tx) => {
              const meta = TX_TYPE_LABELS[tx.type] || {
                label: "Movimiento en billetera",
                sign: "",
                tone: "text-slate-800",
              };
              return (
                <div
                  key={tx.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 block">{meta.label}</span>
                    <span className="text-slate-500 block truncate">
                      {tx.description || "Movimiento interno WorkIn"}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(tx.createdAt).toLocaleString("es-BO")}
                    </span>
                  </div>
                  <span className={`font-mono font-bold text-sm shrink-0 ${meta.tone}`}>
                    {meta.sign}
                    {formatCurrency(Math.abs(tx.amount), tx.currency)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Withdrawal Request Modal — USDT only */}
      <Modal
        isOpen={withdrawModalOpen}
        onClose={() => setWithdrawModalOpen(false)}
        title={`Solicitar Retiro (${withdrawCurrency})`}
        subtitle={`Disponible: ${formatCurrency(selectedWallet.availableBalance, withdrawCurrency)}`}
        maxWidth="md"
      >
        <form onSubmit={handleWithdrawSubmit} className="space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-emerald-950 block">
                💵 Retiro directo en USDT (Red Solana)
              </span>
              <span className="text-[11px] text-emerald-800">
                Envío directo a tu billetera USDT sobre la red Solana.
              </span>
            </div>
            <Badge variant="emerald" size="sm">
              USDT
            </Badge>
          </div>

          <Input
            label={`Monto a retirar (${withdrawCurrency})`}
            type="number"
            min="1"
            max={selectedWallet.availableBalance}
            step="0.01"
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
            required
          />

          <Input
            label="Dirección de billetera USDT (Red Solana)"
            placeholder="Ej: 7xKXt..."
            value={solanaAddress}
            onChange={(e) => setSolanaAddress(e.target.value)}
            required
            helperText="Verifica cuidadosamente tu dirección de red Solana antes de enviar la solicitud."
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setWithdrawModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="emerald" loading={submittingWithdraw}>
              Enviar Solicitud de Retiro
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
