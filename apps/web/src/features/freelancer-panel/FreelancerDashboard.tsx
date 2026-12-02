import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import type { CurrencyCode, Wallet } from "@freelance/types";
import { useAuth } from "../../shared/context/AuthContext";
import { useCurrency } from "../../shared/context/CurrencyContext";
import {
  getServicesByFreelancer,
  updateService,
  getPayoutsByFreelancer,
  getUserWallets,
} from "@freelance/api";
import type { PayoutWithOrder } from "@freelance/api";
import { useOrders } from "../../hooks/useOrders";
import {
  getOrderStatusMeta,
  canFreelancerActivatePayment,
  calculateSplitFees,
} from "@freelance/core";
import { supabase } from "../../shared/lib/supabaseClient";
import { Card, Button, Badge, StatCard } from "@freelance/ui";
import { DashboardLayout } from "../../shared/components/DashboardLayout";
import { PayoutHistory } from "../payments";

interface FreelancerServiceItem {
  id: string;
  title: string;
  description: string;
  price: number;
  currency?: CurrencyCode;
  delivery_days: number;
  status: string;
  rating: number;
  reviews_count: number;
  category?: {
    name: string;
    icon: string | null;
  } | null;
}

export default function FreelancerDashboard() {
  const { user, profile, isKycApproved } = useAuth();
  const { formatAmount, convert, currency } = useCurrency();
  const { orders: myOrders, loading: loadingOrders } = useOrders({
    roleFilter: "as_freelancer",
  });

  const [myServices, setMyServices] = useState<FreelancerServiceItem[]>([]);
  const [payouts, setPayouts] = useState<PayoutWithOrder[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [loadingPayouts, setLoadingPayouts] = useState(true);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoadingServices(true);
    setLoadingPayouts(true);
    try {
      const [{ data: srvs }, { data: pos }, { data: wals }] = await Promise.all([
        getServicesByFreelancer(supabase, user.id),
        getPayoutsByFreelancer(supabase, user.id),
        getUserWallets(supabase, user.id),
      ]);

      if (srvs) setMyServices(srvs as unknown as FreelancerServiceItem[]);
      if (pos) setPayouts(pos);
      if (wals) setWallets(wals);
    } finally {
      setLoadingServices(false);
      setLoadingPayouts(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleServiceStatus = async (serviceId: string, currentStatus: string) => {
    setStatusUpdatingId(serviceId);
    try {
      const newStatus = currentStatus === "active" ? "paused" : "active";
      await updateService(supabase, serviceId, { status: newStatus });
      await loadData();
    } finally {
      setStatusUpdatingId(null);
    }
  };

  // Escrow retenido neto real (5% descuento sobre subtotal) o desde wallets
  const escrowFromOrders = myOrders
    .filter((o) => o.status === "en_progreso" || o.status === "entregado")
    .reduce((acc, o) => {
      const ordCur = ((o as { currency?: CurrencyCode }).currency || "BOB") as CurrencyCode;
      const subtotal = o.freelancerPrice ?? (o.price ? o.price / 1.05 : 0);
      const net = calculateSplitFees(subtotal).freelancerNet;
      return acc + convert(net, ordCur, currency);
    }, 0);

  const availableWalletTotal = wallets.reduce(
    (acc, w) => acc + convert(w.availableBalance, w.currency, currency),
    0
  );

  const hasCompleteProfile = Boolean(
    profile?.headline && profile.headline.trim().length > 0 && (profile.skills?.length || 0) > 0
  );
  const onboardingSteps = [
    {
      label: "Completa tu perfil profesional (titular y habilidades)",
      done: hasCompleteProfile,
      to: "/profile",
      cta: "Completar perfil →",
    },
    {
      label: "Verifica tu identidad para ganar confianza y publicar",
      done: isKycApproved,
      to: "/profile?tab=kyc",
      cta: profile?.kycStatus === "pending" ? "Ver estado →" : "Verificar identidad →",
    },
    {
      label: "Publica tu primer servicio en el catálogo",
      done: myServices.length > 0,
      to: "/services/new",
      cta: "Publicar servicio →",
    },
  ];
  const completedStepsCount = onboardingSteps.filter((s) => s.done).length;
  const showOnboardingChecklist = !loadingServices && completedStepsCount < onboardingSteps.length;

  return (
    <DashboardLayout
      title="Panel de Freelancer"
      subtitle={`Bienvenido, ${profile?.fullName || user?.email}. Gestiona tus servicios, propuestas y ganancias.`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/projects">
            <Button variant="outline" size="sm">
              Explorar Encargos
            </Button>
          </Link>
          <Link to="/services/new">
            <Button variant="emerald" size="sm">
              + Publicar Servicio
            </Button>
          </Link>
        </div>
      }
    >
      {/* Verification Gate Banner */}
      {!isKycApproved && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <Badge variant="warning" size="sm" dot>
              {profile?.kycStatus === "pending"
                ? "Verificación en revisión"
                : "Verificación de identidad requerida"}
            </Badge>
            <h3 className="text-sm font-bold text-slate-900">
              {profile?.kycStatus === "pending"
                ? "Tu verificación de identidad está siendo revisada por Soporte"
                : "Verifica tu identidad para publicar servicios y postular a encargos"}
            </h3>
            <p className="text-xs text-slate-700">
              Al aprobarse recibirás la insignia de Identidad verificada en tu perfil público.
            </p>
          </div>
          <Link to="/profile?tab=kyc" className="shrink-0">
            <Button variant="emerald" size="sm">
              {profile?.kycStatus === "pending" ? "Ver estado →" : "Verificar identidad →"}
            </Button>
          </Link>
        </div>
      )}

      {/* Checklist de Primeros Pasos */}
      {showOnboardingChecklist && (
        <Card
          title="Primeros pasos para empezar a vender"
          description="Completa estos 3 pasos para destacar tu perfil y recibir tus primeros clientes."
          headerAction={
            <Badge variant="emerald" size="sm">
              {completedStepsCount} / {onboardingSteps.length} completados
            </Badge>
          }
        >
          <div className="divide-y divide-slate-100">
            {onboardingSteps.map((step) => (
              <div
                key={step.label}
                className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`h-5 w-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                      step.done
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-400 border border-slate-200"
                    }`}
                  >
                    {step.done ? "✓" : "•"}
                  </span>
                  <span
                    className={
                      step.done
                        ? "text-slate-400 line-through"
                        : "text-slate-800 font-semibold"
                    }
                  >
                    {step.label}
                  </span>
                </div>
                {!step.done && (
                  <Link
                    to={step.to}
                    className="text-xs font-semibold text-emerald-700 hover:underline shrink-0"
                  >
                    {step.cta}
                  </Link>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 4 KPI StatCards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Por cobrar en pedidos activos"
          value={formatAmount(escrowFromOrders, currency)}
          subtitle={`Neto estimado en ${currency} (-5%)`}
          tone="indigo"
          icon={<span>🛡️</span>}
        />
        <StatCard
          label="Saldo disponible para retirar"
          value={formatAmount(availableWalletTotal, currency)}
          subtitle="Listo para retirar en USDT"
          tone="emerald"
          icon={<span>💵</span>}
        />
        <StatCard
          label="Servicios Publicados"
          value={myServices.length}
          subtitle={`${myServices.filter((s) => s.status === "active").length} activos en catálogo`}
          tone="default"
          icon={<span>💼</span>}
        />
        <StatCard
          label="Reputación Verificada"
          value={profile?.ratingAvg ? `${Number(profile.ratingAvg).toFixed(1)} ★` : "Nuevo"}
          subtitle={`${profile?.reviewsCount ?? 0} reseñas recibidas`}
          tone="amber"
          icon={<span>⭐</span>}
        />
      </div>

      {/* My Services */}
      <Card
        title="Mis Servicios Publicados"
        description="Ofertas de precio fijo visibles en el catálogo público"
        headerAction={
          user ? (
            <Link
              to={`/freelancers/${user.id}`}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Ver mi perfil público →
            </Link>
          ) : undefined
        }
      >
        {loadingServices ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Cargando tus servicios...
          </div>
        ) : myServices.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {myServices.map((srv) => {
              const srvCur = (srv.currency || "BOB") as CurrencyCode;
              return (
                <div
                  key={srv.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-xl shrink-0">
                      {srv.category?.icon || "💼"}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-sm text-slate-900 truncate">{srv.title}</h4>
                        <Badge
                          variant={srv.status === "active" ? "emerald" : "neutral"}
                          size="sm"
                        >
                          {srv.status === "active" ? "Activo" : "Pausado"}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500">
                        {srv.category?.name} · {srv.delivery_days} días · ★{" "}
                        {Number(srv.rating).toFixed(1)}
                      </p>
                      <span className="text-xs font-bold text-slate-900 tabular-money block">
                        {formatAmount(srv.price, srvCur)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link to={`/services/${srv.id}`}>
                      <Button variant="ghost" size="sm">
                        Ver
                      </Button>
                    </Link>
                    <Link to={`/services/${srv.id}/edit`}>
                      <Button variant="outline" size="sm">
                        Editar
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={statusUpdatingId === srv.id}
                      onClick={() => handleToggleServiceStatus(srv.id, srv.status)}
                    >
                      {srv.status === "active" ? "Pausar" : "Reactivar"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-10 border border-dashed border-slate-200 rounded-2xl space-y-3 bg-slate-50/70">
            <span className="text-3xl block">🚀</span>
            <h4 className="font-bold text-slate-900 text-sm">
              Aún no has publicado servicios
            </h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Publica tu primer servicio con precio fijo o postula en el tablero de proyectos abiertos.
            </p>
            <div className="flex justify-center gap-2 pt-1">
              <Link to="/services/new">
                <Button size="sm" variant="emerald">
                  + Publicar Servicio
                </Button>
              </Link>
              <Link to="/projects">
                <Button size="sm" variant="outline">
                  Ver Proyectos Abiertos
                </Button>
              </Link>
            </div>
          </div>
        )}
      </Card>

      {/* Incoming Orders */}
      <Card
        title="Órdenes Recibidas"
        description="Pedidos activos, hitos y solicitudes de contratación"
      >
        {loadingOrders ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Cargando pedidos entrantes...
          </div>
        ) : myOrders.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {myOrders.map((ord) => {
              const meta = getOrderStatusMeta(ord.status);
              const ordCur = ((ord as { currency?: CurrencyCode }).currency || "BOB") as CurrencyCode;
              const canActivate = user
                ? canFreelancerActivatePayment(ord.status, ord.freelancerId, user.id)
                : false;

              return (
                <div
                  key={ord.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={meta.badgeVariant} size="sm">
                        {meta.label}
                      </Badge>
                      <span className="font-mono text-xs text-slate-400">
                        #{ord.id.slice(0, 8)}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-900">{ord.title}</h4>
                    <p className="text-xs text-slate-500">
                      Cliente: <strong className="text-slate-800">{ord.client.fullName}</strong> ·{" "}
                      {ord.deliveryDays} días
                    </p>
                    <span className="text-xs font-bold text-slate-900 tabular-money block">
                      {ord.price !== null
                        ? formatAmount(ord.price, ordCur)
                        : "Precio pendiente de acuerdo"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {canActivate && (
                      <Link to={`/orders/${ord.id}`}>
                        <Button size="sm" variant="emerald">
                          Fijar Precio
                        </Button>
                      </Link>
                    )}
                    <Link to={`/orders/${ord.id}`}>
                      <Button variant="outline" size="sm">
                        Ver Orden →
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <span className="text-2xl block">📋</span>
            <h4 className="font-bold text-sm text-slate-900">
              No tienes órdenes activas por ahora
            </h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Cuando un cliente contrate tu servicio o acepte tu propuesta, aparecerá aquí lista para iniciar.
            </p>
          </div>
        )}
      </Card>

      <PayoutHistory payouts={payouts} loading={loadingPayouts} />
    </DashboardLayout>
  );
}
