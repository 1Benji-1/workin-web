import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import type { CurrencyCode, OrderStatus } from "@freelance/types";
import { useOrders } from "../../hooks/useOrders";
import { getOrderStatusMeta, formatCurrency } from "@freelance/core";
import { useAuth } from "../../shared/context/AuthContext";
import { Button, Badge, EmptyState } from "@freelance/ui";
import { DashboardLayout } from "../../shared/components/DashboardLayout";

type StatusGroup = "all" | "active" | "review" | "completed" | "dispute";

const ACTIVE_STATUSES = new Set<OrderStatus>([
  "pendiente_acuerdo",
  "acordado",
  "esperando_pago",
  "en_progreso",
]);

function matchesStatusGroup(status: OrderStatus, group: StatusGroup): boolean {
  if (group === "all") return true;
  if (group === "active") return ACTIVE_STATUSES.has(status);
  if (group === "review") return status === "entregado";
  if (group === "completed") return status === "aprobado" || status === "cerrado";
  if (group === "dispute") return status === "en_disputa";
  return true;
}

export default function OrdersListPage() {
  const { user } = useAuth();
  const [filterRole, setFilterRole] = useState<"all" | "as_client" | "as_freelancer">("all");
  const [statusFilter, setStatusFilter] = useState<StatusGroup>("all");

  const { orders, loading, error, refetch } = useOrders({
    roleFilter: filterRole === "all" ? undefined : filterRole,
  });

  const statusCounts = useMemo(() => {
    return {
      all: orders.length,
      active: orders.filter((o) => matchesStatusGroup(o.status, "active")).length,
      review: orders.filter((o) => matchesStatusGroup(o.status, "review")).length,
      completed: orders.filter((o) => matchesStatusGroup(o.status, "completed")).length,
      dispute: orders.filter((o) => matchesStatusGroup(o.status, "dispute")).length,
    };
  }, [orders]);

  const filteredOrders = useMemo(
    () => orders.filter((o) => matchesStatusGroup(o.status, statusFilter)),
    [orders, statusFilter]
  );

  return (
    <DashboardLayout
      title="Mis Pedidos"
      subtitle="Seguimiento en vivo de tus pedidos, entregas y pagos protegidos."
      actions={
        <Link to="/categories">
          <Button variant="outline" size="sm">
            Explorar Marketplace
          </Button>
        </Link>
      }
    >
      {/* Filtros por Rol y Estado */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-white rounded-xl border border-slate-200/90 shadow-2xs">
          {[
            { key: "all", label: "Todos" },
            { key: "as_client", label: "Como Cliente" },
            { key: "as_freelancer", label: "Como Freelancer" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterRole(tab.key as "all" | "as_client" | "as_freelancer")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filterRole === tab.key
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "all", label: "Todos" },
              { key: "active", label: "Activos" },
              { key: "review", label: "Por revisar" },
              { key: "completed", label: "Finalizados" },
              { key: "dispute", label: "En mediación" },
            ] as Array<{ key: StatusGroup; label: string }>
          ).map((tab) => {
            const count = statusCounts[tab.key];
            const isActive = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  isActive
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                <span>{tab.label}</span>
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-slate-200/60 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {error}
          <button
            onClick={() => refetch()}
            className="block mt-2 underline font-semibold cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      ) : filteredOrders.length > 0 ? (
        <div className="grid gap-3.5">
          {filteredOrders.map((order) => {
            const meta = getOrderStatusMeta(order.status);
            const isClient = user?.id === order.clientId;
            const ordCur = (order.currency || "BOB") as CurrencyCode;

            return (
              <div
                key={order.id}
                className="p-5 rounded-2xl border border-slate-200/90 bg-white hover:border-slate-300 hover:shadow-sm transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={meta.badgeVariant} size="sm">
                      {meta.label}
                    </Badge>
                    <Badge variant="neutral" size="sm">
                      {ordCur}
                    </Badge>
                    {order.paymentMode === "milestones" && (
                      <Badge variant="indigo" size="sm">
                        Por Etapas
                      </Badge>
                    )}
                    <span className="text-[11px] font-mono text-slate-400">
                      #{order.id.slice(0, 8)}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      · {new Date(order.createdAt).toLocaleDateString("es-BO")}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm sm:text-base text-slate-900 truncate">
                    {order.title}
                  </h3>

                  <p className="text-xs text-slate-500">
                    {isClient ? "Profesional:" : "Cliente:"}{" "}
                    <strong className="text-slate-800">
                      {isClient ? order.freelancer.fullName : order.client.fullName}
                    </strong>{" "}
                    · {order.deliveryDays} días
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                  <span className="text-base sm:text-lg font-extrabold text-slate-900 tabular-money">
                    {order.price !== null
                      ? formatCurrency(order.price, ordCur)
                      : "Por acordar"}
                  </span>

                  <Link to={`/orders/${order.id}`}>
                    <Button size="sm" variant="primary">
                      Ver Pedido →
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon="📋"
          title="No tienes pedidos en esta vista"
          description="Contrata un servicio, acepta una propuesta en el chat o publica un encargo abierto para comenzar."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {statusFilter !== "all" && (
                <Button variant="outline" size="sm" onClick={() => setStatusFilter("all")}>
                  Ver todos los estados
                </Button>
              )}
              <Link to="/categories">
                <Button variant="primary" size="sm">
                  Explorar Marketplace
                </Button>
              </Link>
            </div>
          }
        />
      )}
    </DashboardLayout>
  );
}
