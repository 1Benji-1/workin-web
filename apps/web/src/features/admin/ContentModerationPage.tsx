import React, { useEffect, useState, useCallback } from "react";
import {
  getModerationCatalog,
  moderateServiceBySupport,
  moderateProjectBySupport,
  type ModerationServiceItem,
  type ModerationProjectItem,
} from "@freelance/api";
import { formatCurrency, getOpenProjectStatusLabel } from "@freelance/core";
import { AdminLayout } from "./AdminLayout";
import { supabase } from "../../shared/lib/supabaseClient";
import { Badge, Button, Card } from "@freelance/ui";

export function ContentModerationPage() {
  const [services, setServices] = useState<ModerationServiceItem[]>([]);
  const [projects, setProjects] = useState<ModerationProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await getModerationCatalog(supabase);
    if (res.error) setError(res.error.message);
    setServices(res.services);
    setProjects(res.projects);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const handleToggleService = async (srv: ModerationServiceItem) => {
    setBusyId(srv.id);
    const hide = !srv.isModeratedHidden;
    const reason = hide ? "Ocultado por violación de políticas del marketplace" : undefined;
    const { error: err } = await moderateServiceBySupport(supabase, srv.id, hide, reason);
    setBusyId(null);
    if (err) setError(err.message);
    else await loadCatalog();
  };

  const handleToggleProject = async (prj: ModerationProjectItem) => {
    setBusyId(prj.id);
    const hide = prj.status !== "moderated_hidden";
    const reason = hide ? "Proyecto ocultado por Soporte WorkIn" : undefined;
    const { error: err } = await moderateProjectBySupport(supabase, prj.id, hide, reason);
    setBusyId(null);
    if (err) setError(err.message);
    else await loadCatalog();
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Moderación Reactiva de Contenido
          </h2>
          <p className="text-xs text-slate-500">
            Los profesionales con identidad verificada publican de inmediato; desde aquí Soporte y SuperAdmin pueden ocultar o restaurar servicios y proyectos.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        <Card title={`Servicios del Catálogo (${services.length})`}>
          {loading ? (
            <p className="text-xs text-slate-400 py-6 text-center">Cargando servicios...</p>
          ) : services.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No hay servicios registrados.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {services.map((srv) => (
                <div
                  key={srv.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900">{srv.title}</span>
                      <Badge
                        variant={srv.isModeratedHidden ? "danger" : "emerald"}
                        size="sm"
                      >
                        {srv.isModeratedHidden
                          ? "Oculto por Moderación"
                          : srv.status === "active"
                          ? "Activo"
                          : srv.status === "paused"
                          ? "Pausado"
                          : srv.status}
                      </Badge>
                    </div>
                    <p className="text-slate-500 mt-0.5">
                      Por <strong>{srv.freelancerName}</strong> ·{" "}
                      <span className="font-mono">{formatCurrency(srv.price, srv.currency)}</span>
                    </p>
                  </div>
                  <Button
                    variant={srv.isModeratedHidden ? "emerald" : "outline"}
                    size="sm"
                    loading={busyId === srv.id}
                    onClick={() => handleToggleService(srv)}
                    className="shrink-0"
                  >
                    {srv.isModeratedHidden ? "Restaurar" : "Ocultar Servicio"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title={`Proyectos Abiertos (${projects.length})`}>
          {loading ? (
            <p className="text-xs text-slate-400 py-6 text-center">Cargando proyectos...</p>
          ) : projects.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No hay proyectos registrados.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {projects.map((prj) => {
                const isHidden = prj.status === "moderated_hidden";
                return (
                  <div
                    key={prj.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">{prj.title}</span>
                        <Badge variant={isHidden ? "danger" : "neutral"} size="sm">
                          {getOpenProjectStatusLabel(prj.status)}
                        </Badge>
                      </div>
                      <p className="text-slate-500 mt-0.5">
                        Cliente: <strong>{prj.clientName}</strong> · {prj.currency}
                      </p>
                    </div>
                    <Button
                      variant={isHidden ? "emerald" : "outline"}
                      size="sm"
                      loading={busyId === prj.id}
                      onClick={() => handleToggleProject(prj)}
                      className="shrink-0"
                    >
                      {isHidden ? "Restaurar" : "Ocultar Proyecto"}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </AdminLayout>
  );
}
