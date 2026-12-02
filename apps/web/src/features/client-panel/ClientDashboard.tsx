import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { OpenProject, CurrencyCode } from "@freelance/types";
import { getOpenProjects } from "@freelance/api";
import { useAuth } from "../../shared/context/AuthContext";
import { useCurrency } from "../../shared/context/CurrencyContext";
import { useOrders } from "../../hooks/useOrders";
import { getOrderStatusMeta, getOpenProjectStatusLabel } from "@freelance/core";
import { Card, Badge, Button, StatCard } from "@freelance/ui";
import { DashboardLayout } from "../../shared/components/DashboardLayout";
import { supabase } from "../../shared/lib/supabaseClient";

export default function ClientDashboard() {
  const { profile, user } = useAuth();
  const { formatAmount, convert, currency } = useCurrency();
  const { orders, loading } = useOrders({ roleFilter: "as_client" });
  const [myProjects, setMyProjects] = useState<OpenProject[]>([]);

  useEffect(() => {
    if (!user) return;
    getOpenProjects(supabase, { clientId: user.id }).then(({ data }) => setMyProjects(data));
  }, [user]);

  const escrowHeldConverted = orders
    .filter((o) => o.status === "en_progreso" || o.status === "entregado")
    .reduce((acc, o) => {
      const ordCur = ((o as { currency?: CurrencyCode }).currency || "BOB") as CurrencyCode;
      return acc + convert(o.price || 0, ordCur, currency);
    }, 0);

  const activeOrders = orders.filter(
    (o) =>
      o.status === "en_progreso" ||
      o.status === "esperando_pago" ||
      o.status === "acordado" ||
      o.status === "pendiente_acuerdo"
  );

  const deliveredOrders = orders.filter((o) => o.status === "entregado");
  const completedOrders = orders.filter(
    (o) => o.status === "aprobado" || o.status === "cerrado"
  );

  return (
    <DashboardLayout
      title="Panel de Cliente"
      subtitle={`Bienvenido, ${profile?.fullName || user?.email || "Cliente"}. Gestiona tus proyectos, pedidos y pagos protegidos.`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/projects/new">
            <Button size="sm" variant="emerald">
              + Publicar Proyecto
            </Button>
          </Link>
          <Link to="/categories">
            <Button variant="outline" size="sm">
              Explorar Servicios
            </Button>
          </Link>
        </div>
      }
    >
      {/* 4 KPI StatCards (Obsidian & Emerald Trust) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Pagos resguardados"
          value={formatAmount(escrowHeldConverted, currency)}
          subtitle={`Equivalente en ${currency}`}
          tone="emerald"
          icon={<span>🔒</span>}
        />
        <StatCard
          label="Pedidos Activos"
          value={activeOrders.length}
          subtitle="En acuerdo, pago o desarrollo"
          tone="default"
          icon={<span>⚡</span>}
        />
        <StatCard
          label="Entregas por Revisar"
          value={deliveredOrders.length}
          subtitle="Esperando tu aprobación (5 días)"
          tone="amber"
          icon={<span>📦</span>}
        />
        <StatCard
          label="Completados"
          value={completedOrders.length}
          subtitle={`${myProjects.length} proyectos abiertos publicados`}
          tone="indigo"
          icon={<span>✓</span>}
        />
      </div>

      {/* Pending Deliveries Alert */}
      {deliveredOrders.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">⏳</span>
            <div>
              <h4 className="text-sm font-bold">
                Tienes {deliveredOrders.length} entrega(s) esperando tu revisión
              </h4>
              <p className="text-xs text-amber-800">
                Aprueba los entregables o solicita cambios antes de que venza el contador de 5 días.
              </p>
            </div>
          </div>
          <Link to={`/orders/${deliveredOrders[0].id}`}>
            <Button size="sm" variant="primary">
              Revisar Entrega →
            </Button>
          </Link>
        </div>
      )}

      {/* Open Projects Posted by Client */}
      {myProjects.length > 0 && (
        <Card
          title="Mis Proyectos Abiertos"
          description="Requerimientos publicados en el tablero recibiendo propuestas"
          headerAction={
            <Link to="/projects/new">
              <Button variant="outline" size="sm">
                + Nuevo
              </Button>
            </Link>
          }
        >
          <div className="divide-y divide-slate-100">
            {myProjects.slice(0, 4).map((proj) => (
              <div
                key={proj.id}
                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <Badge variant={proj.status === "open" ? "emerald" : "neutral"} size="sm">
                      {getOpenProjectStatusLabel(proj.status)}
                    </Badge>
                    <span className="text-xs text-slate-400">{proj.currency}</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 truncate">{proj.title}</h4>
                </div>
                <Link to={`/projects/${proj.id}`} className="shrink-0">
                  <Button variant="outline" size="sm">
                    Ver Propuestas →
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Recent Orders */}
      <Card
        title="Mis Contrataciones Recientes"
        description="Seguimiento en tiempo real de tus pedidos con pago protegido"
        headerAction={
          <Link to="/orders" className="text-xs font-semibold text-emerald-700 hover:underline">
            Ver todas ({orders.length}) →
          </Link>
        }
      >
        {loading ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Cargando tus contrataciones...
          </div>
        ) : orders.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {orders.slice(0, 6).map((ord) => {
              const meta = getOrderStatusMeta(ord.status);
              const ordCur = ((ord as { currency?: CurrencyCode }).currency || "BOB") as CurrencyCode;

              return (
                <div
                  key={ord.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {ord.freelancer?.avatarUrl ? (
                      <img
                        src={ord.freelancer.avatarUrl}
                        alt={ord.freelancer.fullName || "Freelancer"}
                        className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-bold text-sm flex items-center justify-center shrink-0">
                        {(ord.freelancer?.fullName || "F")[0].toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={meta.badgeVariant} size="sm">
                          {meta.label}
                        </Badge>
                        <span className="font-mono text-xs text-slate-400">
                          #{ord.id.slice(0, 8)}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 truncate">{ord.title}</h4>
                      <p className="text-xs text-slate-500">
                        Freelancer:{" "}
                        <Link
                          to={`/freelancers/${ord.freelancerId}`}
                          className="font-semibold text-slate-800 hover:text-emerald-700"
                        >
                          {ord.freelancer?.fullName || "Profesional"}
                        </Link>{" "}
                        · {ord.deliveryDays} días
                      </p>
                      <span className="text-xs font-bold text-slate-900 tabular-money block">
                        {ord.price !== null
                          ? formatAmount(ord.price, ordCur)
                          : "Pendiente de propuesta"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link to="/messages">
                      <Button variant="ghost" size="sm">
                        💬 Chat
                      </Button>
                    </Link>
                    <Link to={`/orders/${ord.id}`}>
                      <Button
                        size="sm"
                        variant={ord.status === "entregado" ? "emerald" : "outline"}
                      >
                        {ord.status === "entregado" ? "Revisar Entrega" : "Ver Orden →"}
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-10 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 space-y-3">
            <span className="text-3xl block">💼</span>
            <h4 className="font-bold text-sm text-slate-900">
              Aún no tienes contrataciones activas
            </h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Contrata un servicio de precio fijo o publica un Proyecto Abierto para recibir propuestas de talento verificado.
            </p>
            <div className="flex justify-center gap-2 pt-1">
              <Link to="/categories">
                <Button size="sm" variant="primary">
                  Explorar Servicios
                </Button>
              </Link>
              <Link to="/projects/new">
                <Button size="sm" variant="emerald">
                  Publicar Proyecto
                </Button>
              </Link>
            </div>
          </div>
        )}
      </Card>
    </DashboardLayout>
  );
}
