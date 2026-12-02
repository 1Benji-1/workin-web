import React, { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "./AdminLayout";
import {
  getAdminPaymentsList,
  getWithdrawalRequests,
  adminProcessWithdrawal,
} from "@freelance/api";
import {
  formatCurrency,
  getWithdrawalMethodLabel,
  getWithdrawalStatusLabel,
} from "@freelance/core";
import { supabase } from "../../shared/lib/supabaseClient";
import { useAuth } from "../../shared/context/AuthContext";
import type { AdminPaymentRecord, WithdrawalRequest, CurrencyCode } from "@freelance/types";
import { Badge, Button } from "@freelance/ui";

export function PaymentsOverview() {
  const { roles } = useAuth();
  const isSuperAdmin = roles.includes("admin");

  const [section, setSection] = useState<"escrow" | "withdrawals">("escrow");
  const [payments, setPayments] = useState<AdminPaymentRecord[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const [payRes, wdRes] = await Promise.all([
      getAdminPaymentsList(supabase, statusFilter),
      getWithdrawalRequests(supabase, {}),
    ]);
    if (payRes.error) setError(payRes.error.message);
    if (wdRes.error) setError(wdRes.error.message);
    setPayments(payRes.data || []);
    setWithdrawals(wdRes.data || []);
    setIsLoading(false);
  }, [statusFilter]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleProcessWithdrawal = async (
    id: string,
    decision: "completed" | "rejected"
  ) => {
    setBusyId(id);
    setError(null);
    const notes =
      decision === "completed"
        ? "Desembolso ejecutado y verificado por SuperAdmin"
        : "Solicitud rechazada — saldo devuelto automáticamente a Billetera WorkIn";
    const { error: err } = await adminProcessWithdrawal(supabase, id, decision, notes);
    setBusyId(null);
    if (err) setError(err.message);
    else await fetchAll();
  };

  const pendingWithdrawalsCount = withdrawals.filter((w) => w.status === "pending").length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "held":
        return <Badge variant="warning" size="sm">En Custodia</Badge>;
      case "released":
        return <Badge variant="emerald" size="sm">Liberado</Badge>;
      case "refunded":
        return <Badge variant="danger" size="sm">Reembolsado</Badge>;
      case "partially_released":
        return <Badge variant="indigo" size="sm">Parcial</Badge>;
      default:
        return <Badge variant="neutral" size="sm">{status}</Badge>;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Pagos Protegidos y Retiros
            </h2>
            <p className="text-xs text-slate-500">
              Supervisa pagos resguardados BOB/USD y gestiona solicitudes de retiro de billetera.
            </p>
          </div>

          <div className="inline-flex bg-white rounded-xl p-1 border border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSection("escrow")}
              className={`px-3.5 py-1.5 rounded-lg cursor-pointer ${
                section === "escrow" ? "bg-slate-900 text-white" : "text-slate-600"
              }`}
            >
              Pagos resguardados ({payments.length})
            </button>
            <button
              type="button"
              onClick={() => setSection("withdrawals")}
              className={`px-3.5 py-1.5 rounded-lg cursor-pointer ${
                section === "withdrawals" ? "bg-slate-900 text-white" : "text-slate-600"
              }`}
            >
              Retiros ({pendingWithdrawalsCount} pend.)
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
            {error}
          </div>
        )}

        {section === "escrow" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex bg-white rounded-xl p-1 border border-slate-200 text-xs font-semibold">
                {[
                  { k: "all", l: "Todos" },
                  { k: "held", l: "En Custodia" },
                  { k: "released", l: "Liberados" },
                  { k: "refunded", l: "Reembolsados" },
                ].map((opt) => (
                  <button
                    key={opt.k}
                    type="button"
                    onClick={() => setStatusFilter(opt.k)}
                    className={`px-3 py-1 rounded-lg cursor-pointer ${
                      statusFilter === opt.k ? "bg-slate-900 text-white" : "text-slate-600"
                    }`}
                  >
                    {opt.l}
                  </button>
                ))}
              </div>
              <Button variant="outline" size="sm" onClick={fetchAll}>
                🔄 Actualizar
              </Button>
            </div>

            <div className="bg-white rounded-2xl shadow-2xs border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                      <th className="py-3.5 px-4">Orden</th>
                      <th className="py-3.5 px-4">Partes</th>
                      <th className="py-3.5 px-4">Monto resguardado</th>
                      <th className="py-3.5 px-4">Comisión (5%+5%)</th>
                      <th className="py-3.5 px-4">Neto Freelancer</th>
                      <th className="py-3.5 px-4">Estado</th>
                      <th className="py-3.5 px-4">Fecha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isLoading && payments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          Cargando movimientos...
                        </td>
                      </tr>
                    ) : payments.length > 0 ? (
                      payments.map((p) => {
                        const cur = (p.currency || "BOB") as CurrencyCode;
                        return (
                          <tr key={p.id} className="hover:bg-slate-50/70">
                            <td className="py-3.5 px-4 max-w-[200px]">
                              <p className="font-bold text-slate-900 truncate">{p.orderTitle}</p>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {cur} · #{p.id.slice(0, 8)}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-600">
                              <span className="block">C: {p.clientName}</span>
                              <span className="block text-slate-400">F: {p.freelancerName}</span>
                            </td>
                            <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                              {formatCurrency(p.grossAmount, cur)}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-slate-600">
                              {formatCurrency(p.platformFee, cur)}
                            </td>
                            <td className="py-3.5 px-4 font-mono font-bold text-emerald-700">
                              {formatCurrency(p.netAmount, cur)}
                            </td>
                            <td className="py-3.5 px-4">{getStatusBadge(p.status)}</td>
                            <td className="py-3.5 px-4 text-slate-500 text-[11px] whitespace-nowrap">
                              {new Date(p.heldAt).toLocaleDateString("es-BO")}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400">
                          No hay pagos resguardados registrados.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-2xs border border-slate-200 overflow-hidden">
            {!isSuperAdmin && (
              <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 text-xs text-amber-900">
                🔒 Modo lectura (Soporte): solo SuperAdmin puede liquidar o rechazar solicitudes de retiro.
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                    <th className="py-3.5 px-4">Usuario</th>
                    <th className="py-3.5 px-4">Monto</th>
                    <th className="py-3.5 px-4">Método y Destino</th>
                    <th className="py-3.5 px-4">Estado</th>
                    <th className="py-3.5 px-4">Fecha</th>
                    {isSuperAdmin && <th className="py-3.5 px-4 text-right">Acción SuperAdmin</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {withdrawals.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        No hay solicitudes de retiro registradas.
                      </td>
                    </tr>
                  ) : (
                    withdrawals.map((wd) => (
                      <tr key={wd.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          {wd.user?.fullName || wd.userId.slice(0, 8)}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          {formatCurrency(wd.amount, wd.currency)}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          <span className="text-[11px] block font-bold text-slate-800">
                            {getWithdrawalMethodLabel(wd.method)}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {Object.entries(wd.destinationDetails)
                              .map(([k, v]) => `${k}: ${v}`)
                              .join(" · ")}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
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
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                          {new Date(wd.createdAt).toLocaleDateString("es-BO")}
                        </td>
                        {isSuperAdmin && (
                          <td className="py-3.5 px-4 text-right">
                            {wd.status === "pending" ? (
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="emerald"
                                  loading={busyId === wd.id}
                                  onClick={() => handleProcessWithdrawal(wd.id, "completed")}
                                >
                                  ✓ Liquidar
                                </Button>
                                <Button
                                  size="sm"
                                  variant="danger"
                                  disabled={busyId === wd.id}
                                  onClick={() => handleProcessWithdrawal(wd.id, "rejected")}
                                >
                                  Rechazar
                                </Button>
                              </div>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
