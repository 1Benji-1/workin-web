import React, { useEffect, useState, useCallback } from "react";
import type { FreelancerVerification } from "@freelance/types";
import { getKycVerificationQueue, reviewFreelancerKyc } from "@freelance/api";
import { AdminLayout } from "./AdminLayout";
import { supabase } from "../../shared/lib/supabaseClient";
import { Badge, Button, Modal, EmptyState } from "@freelance/ui";

export function KycApprovalQueue() {
  const [items, setItems] = useState<FreelancerVerification[]>([]);
  const [filter, setFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<FreelancerVerification | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await getKycVerificationQueue(supabase, filter);
    if (err) setError(err.message);
    setItems(data);
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleApprove = async (item: FreelancerVerification) => {
    setProcessingId(item.id);
    const { error: err } = await reviewFreelancerKyc(supabase, item.id, "approved");
    setProcessingId(null);
    if (err) {
      setError(err.message);
    } else {
      await loadQueue();
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || !rejectReason.trim()) return;
    setProcessingId(rejectTarget.id);
    const { error: err } = await reviewFreelancerKyc(
      supabase,
      rejectTarget.id,
      "rejected",
      rejectReason.trim()
    );
    setProcessingId(null);
    if (err) {
      setError(err.message);
    } else {
      setRejectTarget(null);
      setRejectReason("");
      await loadQueue();
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Verificación de Identidad (Profesionales)
            </h2>
            <p className="text-xs text-slate-500">
              Valida CI, pasaporte o credencial universitaria antes de habilitar la publicación de servicios.
            </p>
          </div>

          <div className="inline-flex bg-white rounded-xl p-1 border border-slate-200 text-xs font-semibold">
            {(["pending", "approved", "rejected", "all"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-lg capitalize cursor-pointer ${
                  filter === tab
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab === "pending"
                  ? "Pendientes"
                  : tab === "approved"
                  ? "Aprobados"
                  : tab === "rejected"
                  ? "Rechazados"
                  : "Todos"}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-32 rounded-2xl bg-slate-200/60 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon="🪪"
            title="No hay solicitudes de verificación en esta vista"
            description="Cuando un profesional envíe sus documentos de identidad aparecerán aquí para revisión."
          />
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">
                      {item.user?.fullName || "Freelancer"}
                    </span>
                    <Badge
                      variant={
                        item.status === "approved"
                          ? "emerald"
                          : item.status === "rejected"
                          ? "danger"
                          : "warning"
                      }
                      size="sm"
                      dot
                    >
                      {item.status === "approved"
                        ? "Aprobada"
                        : item.status === "rejected"
                        ? "Rechazada"
                        : "Pendiente"}
                    </Badge>
                    <span className="text-[11px] font-mono text-slate-400">
                      {item.documentType === "ci"
                        ? "CI / DNI"
                        : item.documentType === "pasaporte"
                        ? "Pasaporte"
                        : "Credencial Univ."}{" "}
                      · {item.documentNumber}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">
                    📍 {item.city}, {item.country}
                    {item.universityOrInstitution ? ` · 🎓 ${item.universityOrInstitution}` : ""}
                    {" · "}Enviada el {new Date(item.submittedAt).toLocaleString("es-BO")}
                  </p>

                  {item.rejectionReason && (
                    <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-1.5">
                      <strong>Motivo rechazo:</strong> {item.rejectionReason}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {item.documentFrontUrl && (
                      <a
                        href={item.documentFrontUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800"
                      >
                        📄 Ver Anverso
                      </a>
                    )}
                    {item.documentBackUrl && (
                      <a
                        href={item.documentBackUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800"
                      >
                        📄 Ver Reverso
                      </a>
                    )}
                    {item.selfieUrl && (
                      <a
                        href={item.selfieUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800"
                      >
                        🤳 Ver Selfie
                      </a>
                    )}
                  </div>
                </div>

                {item.status === "pending" && (
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="emerald"
                      size="sm"
                      loading={processingId === item.id}
                      onClick={() => handleApprove(item)}
                    >
                      ✓ Aprobar identidad
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={processingId === item.id}
                      onClick={() => {
                        setRejectTarget(item);
                        setRejectReason("");
                      }}
                    >
                      Rechazar
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <Modal
          isOpen={Boolean(rejectTarget)}
          onClose={() => setRejectTarget(null)}
          title="Rechazar Verificación de Identidad"
          subtitle={`Freelancer: ${rejectTarget?.user?.fullName || ""}`}
          maxWidth="md"
        >
          <form onSubmit={handleRejectSubmit} className="space-y-4">
            <textarea
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Indica qué debe corregir (ej: foto borrosa, documento vencido, nombre no coincide)..."
              className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setRejectTarget(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="danger" loading={Boolean(processingId)}>
                Confirmar Rechazo
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </AdminLayout>
  );
}
