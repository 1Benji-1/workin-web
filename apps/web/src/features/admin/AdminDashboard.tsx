import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { AdminLayout } from "./AdminLayout";
import { getAdminDashboardMetrics } from "@freelance/api";
import { formatCurrency } from "@freelance/core";
import { supabase } from "../../shared/lib/supabaseClient";
import { useAuth } from "../../shared/context/AuthContext";
import type { AdminDashboardMetrics } from "@freelance/types";
import { Button, StatCard, Badge } from "@freelance/ui";

export function AdminDashboard() {
  const { roles } = useAuth();
  const isAdmin = roles.includes("admin");
  const [metrics, setMetrics] = useState<AdminDashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = async () => {
    setIsLoading(true);
    setError(null);
    const { data, error: err } = await getAdminDashboardMetrics(supabase);
    if (err) {
      setError(err.message);
    } else {
      setMetrics(data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Resumen Operativo Global
            </h2>
            <p className="text-xs text-slate-500">
              Métricas consolidadas en vivo de pagos protegidos (BOB / USD), verificaciones de identidad, disputas y retiros.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchMetrics} disabled={isLoading}>
            🔄 Actualizar
          </Button>
        </div>

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
            Error al consultar métricas: {error}
          </div>
        )}

        {/* Primary KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Pagos Resguardados (BOB / USD)"
            value={
              isLoading
                ? "..."
                : formatCurrency(metrics?.financials.escrow_held_bob ?? metrics?.financials.escrow_held ?? 0, "BOB")
            }
            subtitle={`USD resguardado: ${formatCurrency(metrics?.financials.escrow_held_usd ?? 0, "USD")}`}
            tone="emerald"
            icon={<span>🔒</span>}
          />
          <StatCard
            label="Comisiones 5%+5% (BOB)"
            value={
              isLoading
                ? "..."
                : formatCurrency(metrics?.financials.platform_fees_bob ?? metrics?.financials.platform_fees ?? 0, "BOB")
            }
            subtitle={`Comisiones USD: ${formatCurrency(metrics?.financials.platform_fees_usd ?? 0, "USD")}`}
            tone="indigo"
            icon={<span>📈</span>}
          />
          <StatCard
            label="Identidades por Verificar"
            value={isLoading ? "..." : metrics?.users.kyc_pending ?? 0}
            subtitle={`Aprobadas: ${metrics?.users.kyc_approved ?? 0} · Retiros pend.: ${metrics?.financials.withdrawals_pending ?? 0}`}
            tone="amber"
            icon={<span>🪪</span>}
          />
          <StatCard
            label="Disputas Abiertas"
            value={isLoading ? "..." : metrics?.disputes.open ?? 0}
            subtitle={`Resueltas: ${metrics?.disputes.resolved ?? 0} · Usuarios: ${metrics?.users.total ?? 0}`}
            tone={(metrics?.disputes.open ?? 0) > 0 ? "rose" : "default"}
            icon={<span>⚖️</span>}
          />
        </div>

        {/* Operational Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Estado de Órdenes y Proyectos</h3>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-600 font-medium">Órdenes Activas</span>
                <Badge variant="primary" size="sm">{metrics?.orders.active ?? 0}</Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-600 font-medium">Órdenes Completadas</span>
                <Badge variant="emerald" size="sm">{metrics?.orders.completed ?? 0}</Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-600 font-medium">Órdenes en Disputa</span>
                <Badge variant="danger" size="sm">{metrics?.orders.disputed ?? 0}</Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-600 font-medium">Proyectos Abiertos</span>
                <Badge variant="indigo" size="sm">{metrics?.orders.open_projects ?? 0}</Badge>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Accesos Rápidos del Backoffice</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-3">
                <div>
                  <span className="font-bold text-sm text-slate-900 block">🪪 Verificación de identidad</span>
                  <p className="text-xs text-slate-500 mt-1">
                    Revisa CI, pasaporte o credencial universitaria y aprueba profesionales verificados.
                  </p>
                </div>
                <Link to="/admin/kyc">
                  <Button size="sm" variant="emerald" className="w-full">
                    Abrir Verificaciones ({metrics?.users.kyc_pending ?? 0}) →
                  </Button>
                </Link>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-3">
                <div>
                  <span className="font-bold text-sm text-slate-900 block">⚖️ Disputas y Mediación</span>
                  <p className="text-xs text-slate-500 mt-1">
                    Evalúa evidencias y ejecuta fallos con la doble regla financiera 5%+5%.
                  </p>
                </div>
                <Link to="/admin/disputes">
                  <Button size="sm" variant="primary" className="w-full">
                    Abrir Disputas ({metrics?.disputes.open ?? 0}) →
                  </Button>
                </Link>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-3">
                <div>
                  <span className="font-bold text-sm text-slate-900 block">💳 Pagos Protegidos y Retiros</span>
                  <p className="text-xs text-slate-500 mt-1">
                    Auditoría de pagos resguardados BOB/USD y liquidación de retiros de billetera.
                  </p>
                </div>
                <Link to="/admin/payments">
                  <Button size="sm" variant="outline" className="w-full bg-white">
                    Ver Pagos y Retiros →
                  </Button>
                </Link>
              </div>

              {isAdmin ? (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-3">
                  <div>
                    <span className="font-bold text-sm text-slate-900 block">⚙️ Configuración SuperAdmin</span>
                    <p className="text-xs text-slate-500 mt-1">
                      Ajusta tasa USD ↔ BOB, días de auto-aprobación y gestión de usuarios/roles.
                    </p>
                  </div>
                  <Link to="/admin/settings">
                    <Button size="sm" variant="outline" className="w-full bg-white">
                      Abrir Configuración →
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-3">
                  <div>
                    <span className="font-bold text-sm text-slate-900 block">🛡️ Moderación de Contenido</span>
                    <p className="text-xs text-slate-500 mt-1">
                      Oculta o restaura servicios y proyectos reportados en el marketplace.
                    </p>
                  </div>
                  <Link to="/admin/moderation">
                    <Button size="sm" variant="outline" className="w-full bg-white">
                      Abrir Moderación →
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
