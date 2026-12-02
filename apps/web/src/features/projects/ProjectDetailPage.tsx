import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import type {
  OpenProject,
  ProjectProposal,
  PaymentMode,
  MilestonePlanInput,
} from "@freelance/types";
import {
  getOpenProjectById,
  getProposalsByProject,
  submitProjectProposal,
  acceptProjectProposal,
} from "@freelance/api";
import {
  calculateSplitFees,
  formatCurrency,
  getMinOrderSubtotal,
  getOpenProjectStatusLabel,
} from "@freelance/core";
import { Card, Button, Input, Badge, EmptyState } from "@freelance/ui";
import { supabase } from "../../shared/lib/supabaseClient";
import { useAuth } from "../../shared/context/AuthContext";
import { useCurrency } from "../../shared/context/CurrencyContext";

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, roles, isKycApproved } = useAuth();
  const { formatWithReference } = useCurrency();

  const [project, setProject] = useState<OpenProject | null>(null);
  const [proposals, setProposals] = useState<ProjectProposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Proposal form state (for KYC-approved freelancer)
  const [coverLetter, setCoverLetter] = useState("");
  const [proposedPrice, setProposedPrice] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("7");
  const [revisionsIncluded, setRevisionsIncluded] = useState("2");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("single");
  const [milestones, setMilestones] = useState<MilestonePlanInput[]>([
    { title: "Hito 1: Prototipo / Avance inicial", subtotal: 0, deliveryDays: 3 },
    { title: "Hito 2: Entrega final completa", subtotal: 0, deliveryDays: 4 },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setErrorMsg(null);
    const [projRes, propRes] = await Promise.all([
      getOpenProjectById(supabase, id),
      getProposalsByProject(supabase, id),
    ]);
    if (projRes.error || !projRes.data) {
      setErrorMsg(projRes.error?.message || "Proyecto no encontrado");
      setLoading(false);
      return;
    }
    setProject(projRes.data);
    setProposals(propRes.data);
    setDeliveryDays(String(projRes.data.deliveryDays || 7));
    setLoading(false);
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isOwner = Boolean(user && project && user.id === project.clientId);
  const isFreelancer = roles.includes("freelancer");
  const myExistingProposal = user
    ? proposals.find((p) => p.freelancerId === user.id)
    : undefined;

  const milestonesSum = milestones.reduce((acc, m) => acc + (Number(m.subtotal) || 0), 0);
  const effectiveSubtotal =
    paymentMode === "milestones" ? milestonesSum : parseFloat(proposedPrice) || 0;
  const split = calculateSplitFees(effectiveSubtotal);

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !project) return;
    setFeedback(null);

    const minAmount = getMinOrderSubtotal(project.currency);
    if (effectiveSubtotal < minAmount) {
      setFeedback({
        type: "error",
        text: `El monto mínimo en ${project.currency} es ${formatCurrency(minAmount, project.currency)}.`,
      });
      return;
    }

    if (paymentMode === "milestones") {
      if (milestones.some((m) => !m.title.trim() || Number(m.subtotal) <= 0)) {
        setFeedback({
          type: "error",
          text: "Cada hito debe tener título y monto mayor a 0.",
        });
        return;
      }
    }

    setSubmitting(true);
    const { error } = await submitProjectProposal(supabase, {
      projectId: project.id,
      freelancerId: user.id,
      coverLetter,
      proposedPrice: effectiveSubtotal,
      currency: project.currency,
      deliveryDays:
        paymentMode === "milestones"
          ? milestones.reduce((acc, m) => acc + Math.max(1, Number(m.deliveryDays) || 1), 0)
          : Math.max(1, parseInt(deliveryDays, 10) || 1),
      revisionsIncluded: Math.max(1, parseInt(revisionsIncluded, 10) || 2),
      paymentMode,
      milestonesPlan: paymentMode === "milestones" ? milestones : [],
    });
    setSubmitting(false);

    if (error) {
      setFeedback({ type: "error", text: error.message });
      return;
    }

    setFeedback({
      type: "success",
      text: "¡Postulación enviada! El cliente revisará tu propuesta y podrá aceptarla para habilitar el pago seguro.",
    });
    await loadData();
  };

  const handleAcceptProposal = async (proposalId: string) => {
    setAcceptingId(proposalId);
    setFeedback(null);
    const { data, error } = await acceptProjectProposal(supabase, proposalId);
    setAcceptingId(null);

    if (error) {
      setFeedback({ type: "error", text: error.message });
      return;
    }

    const orderId = (data as { order_id?: string } | null)?.order_id;
    if (orderId) {
      navigate(`/orders/${orderId}`);
    } else {
      await loadData();
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-6 space-y-4">
        <div className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
        <div className="h-64 rounded-2xl bg-slate-200/60 animate-pulse" />
      </div>
    );
  }

  if (errorMsg || !project) {
    return (
      <div className="max-w-3xl mx-auto p-8">
        <EmptyState
          icon="📋"
          title="Proyecto no encontrado"
          description={errorMsg || "Este proyecto ya no está disponible."}
          action={
            <Link to="/projects">
              <Button variant="outline">← Volver al Tablero</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const budgetMinFmt =
    project.budgetMin !== null ? formatWithReference(project.budgetMin, project.currency) : null;
  const budgetMaxFmt =
    project.budgetMax !== null ? formatWithReference(project.budgetMax, project.currency) : null;

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link to="/projects" className="text-xs font-semibold text-slate-500 hover:text-slate-900">
          ← Volver a Proyectos Abiertos
        </Link>
        <Badge variant={project.status === "open" ? "emerald" : "neutral"} dot>
          {getOpenProjectStatusLabel(project.status)}
        </Badge>
      </div>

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

      {/* Project Overview Card */}
      <Card>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {project.category && (
              <Badge variant="neutral" size="sm">
                {project.category.icon} {project.category.name}
              </Badge>
            )}
            <Badge variant="indigo" size="sm">
              Moneda: {project.currency}
            </Badge>
            <span className="text-xs text-slate-400">
              Publicado el {new Date(project.createdAt).toLocaleDateString("es-BO")}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {project.title}
          </h1>

          <div className="grid sm:grid-cols-3 gap-3 rounded-2xl bg-slate-50 border border-slate-200/80 p-4 text-xs">
            <div>
              <span className="text-slate-400 block uppercase font-bold text-[10px]">
                Presupuesto Estimado
              </span>
              <span className="font-bold text-slate-900 text-sm tabular-money">
                {budgetMinFmt && budgetMaxFmt
                  ? `${budgetMinFmt.primary} – ${budgetMaxFmt.primary}`
                  : budgetMaxFmt
                  ? `Hasta ${budgetMaxFmt.primary}`
                  : budgetMinFmt
                  ? `Desde ${budgetMinFmt.primary}`
                  : "Abierto a cotización"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block uppercase font-bold text-[10px]">
                Plazo Objetivo
              </span>
              <span className="font-bold text-slate-900 text-sm">
                ⏱️ {project.deliveryDays} días
              </span>
            </div>
            <div>
              <span className="text-slate-400 block uppercase font-bold text-[10px]">
                Publicado por
              </span>
              <span className="font-bold text-slate-900 text-sm">
                {project.client?.fullName || "Cliente WorkIn"}
              </span>
            </div>
          </div>

          <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line pt-1">
            {project.description}
          </div>

          {project.attachments.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Archivos adjuntos
              </span>
              <div className="flex flex-wrap gap-2">
                {project.attachments.map((att, idx) => (
                  <a
                    key={idx}
                    href={att.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-400"
                  >
                    📎 {att.name}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* OWNER VIEW: Proposals received */}
      {isOwner && (
        <Card
          title={`Postulaciones Recibidas (${proposals.length})`}
          description="Revisa los perfiles verificados y acepta una propuesta para generar el pedido con pago protegido."
        >
          {proposals.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">
              Aún no hay postulaciones. Cuando un freelancer verificado envíe una propuesta aparecerá aquí.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {proposals.map((prop) => {
                const propSplit = calculateSplitFees(prop.proposedPrice);
                return (
                  <div key={prop.id} className="py-5 first:pt-0 last:pb-0 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <Link to={`/freelancers/${prop.freelancerId}`}>
                          {prop.freelancer?.avatarUrl ? (
                            <img
                              src={prop.freelancer.avatarUrl}
                              alt={prop.freelancer.fullName || "Freelancer"}
                              className="w-11 h-11 rounded-xl object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white font-bold flex items-center justify-center">
                              {(prop.freelancer?.fullName || "F")[0].toUpperCase()}
                            </div>
                          )}
                        </Link>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/freelancers/${prop.freelancerId}`}
                              className="font-bold text-sm text-slate-900 hover:text-emerald-700"
                            >
                              {prop.freelancer?.fullName || "Freelancer"}
                            </Link>
                            {prop.freelancer?.isVerified && (
                              <Badge variant="emerald" size="sm">
                                ✓ Verificado
                              </Badge>
                            )}
                            <Badge
                              variant={
                                prop.status === "accepted"
                                  ? "emerald"
                                  : prop.status === "rejected"
                                  ? "danger"
                                  : "neutral"
                              }
                              size="sm"
                            >
                              {prop.status === "accepted"
                                ? "Aceptada"
                                : prop.status === "rejected"
                                ? "Rechazada"
                                : prop.status === "withdrawn"
                                ? "Retirada"
                                : "Pendiente"}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500">
                            {prop.freelancer?.headline || "Especialista"} · ★{" "}
                            {(prop.freelancer?.ratingAvg || 0).toFixed(1)}
                          </p>
                        </div>
                      </div>

                      <div className="sm:text-right">
                        <span className="text-lg font-extrabold text-slate-900 tabular-money block">
                          {formatCurrency(prop.proposedPrice, prop.currency)}
                        </span>
                        <span className="text-[11px] text-slate-500 block">
                          Total con Garantía (+5%):{" "}
                          <strong>{formatCurrency(propSplit.clientTotal, prop.currency)}</strong>
                        </span>
                        <span className="text-[11px] text-slate-400">
                          ⏱️ {prop.deliveryDays} días · {prop.revisionsIncluded} rev. ·{" "}
                          {prop.paymentMode === "milestones" ? "Por Hitos" : "Pago Único"}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                      {prop.coverLetter}
                    </p>

                    {prop.paymentMode === "milestones" && prop.milestonesPlan.length > 0 && (
                      <div className="space-y-1.5 pl-2 border-l-2 border-emerald-500">
                        <span className="text-[11px] font-bold uppercase text-slate-500">
                          Plan de Hitos Propuesto
                        </span>
                        {prop.milestonesPlan.map((m, idx) => (
                          <div
                            key={idx}
                            className="flex justify-between text-xs text-slate-700"
                          >
                            <span>
                              {idx + 1}. {m.title} ({m.deliveryDays}d)
                            </span>
                            <span className="font-mono font-semibold">
                              {formatCurrency(m.subtotal, prop.currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {project.status === "open" && prop.status === "pending" && (
                      <div className="flex justify-end gap-2 pt-1">
                        <Link to={`/freelancers/${prop.freelancerId}`}>
                          <Button variant="outline" size="sm">
                            Ver Perfil
                          </Button>
                        </Link>
                        <Button
                          variant="emerald"
                          size="sm"
                          loading={acceptingId === prop.id}
                          onClick={() => handleAcceptProposal(prop.id)}
                        >
                          Aceptar propuesta y continuar al pago →
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* FREELANCER VIEW: Submit Proposal */}
      {!isOwner && project.status === "open" && (
        <Card
          title="Enviar Propuesta Formal"
          description="Detalla tu enfoque, plazo y precio. Si el cliente acepta, se creará el pedido con pago protegido."
        >
          {!user ? (
            <div className="text-center py-6 space-y-3">
              <p className="text-sm text-slate-600">
                Inicia sesión como profesional verificado para postular a este proyecto.
              </p>
              <Link to={`/login?next=/projects/${project.id}`}>
                <Button variant="primary">Iniciar Sesión</Button>
              </Link>
            </div>
          ) : !isFreelancer ? (
            <div className="text-center py-6 space-y-3">
              <p className="text-sm text-slate-600">
                Activa el modo Freelancer y completa tu verificación de identidad para enviar postulaciones.
              </p>
              <Link to="/profile?tab=kyc">
                <Button variant="emerald">Activar Modo Freelancer</Button>
              </Link>
            </div>
          ) : !isKycApproved ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-amber-900">
                <strong>Verificación de identidad requerida:</strong> Debes tener tu identidad verificada antes de postular a encargos abiertos.
              </p>
              <Link to="/profile?tab=kyc">
                <Button variant="emerald" size="sm">
                  Verificar identidad →
                </Button>
              </Link>
            </div>
          ) : myExistingProposal ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-1.5">
              <div className="flex items-center gap-2">
                <Badge variant="emerald" size="sm">
                  ✓ Propuesta Enviada
                </Badge>
                <span className="text-xs font-mono font-bold text-slate-800">
                  {formatCurrency(myExistingProposal.proposedPrice, myExistingProposal.currency)}
                </span>
              </div>
              <p className="text-xs text-slate-700">{myExistingProposal.coverLetter}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmitProposal} className="space-y-5">
              {/* Payment Mode Switch */}
              <div className="grid grid-cols-2 gap-2 max-w-sm">
                <button
                  type="button"
                  onClick={() => setPaymentMode("single")}
                  className={`rounded-xl py-2 px-3 text-xs font-bold border transition-colors cursor-pointer ${
                    paymentMode === "single"
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200"
                  }`}
                >
                  Pago Único
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode("milestones")}
                  className={`rounded-xl py-2 px-3 text-xs font-bold border transition-colors cursor-pointer ${
                    paymentMode === "milestones"
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200"
                  }`}
                >
                  Por Hitos (Milestones)
                </button>
              </div>

              {paymentMode === "single" ? (
                <div className="grid sm:grid-cols-3 gap-4">
                  <Input
                    label={`Tu Precio (${project.currency})`}
                    type="number"
                    min={getMinOrderSubtotal(project.currency)}
                    step="1"
                    value={proposedPrice}
                    onChange={(e) => setProposedPrice(e.target.value)}
                    required
                  />
                  <Input
                    label="Plazo de Entrega (Días)"
                    type="number"
                    min="1"
                    value={deliveryDays}
                    onChange={(e) => setDeliveryDays(e.target.value)}
                    required
                  />
                  <Input
                    label="Revisiones Incluidas"
                    type="number"
                    min="1"
                    max="10"
                    value={revisionsIncluded}
                    onChange={(e) => setRevisionsIncluded(e.target.value)}
                    required
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Estructura de Hitos ({project.currency})
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setMilestones((prev) => [
                          ...prev,
                          { title: `Hito ${prev.length + 1}`, subtotal: 0, deliveryDays: 3 },
                        ])
                      }
                    >
                      + Agregar Hito
                    </Button>
                  </div>
                  {milestones.map((m, idx) => (
                    <div
                      key={idx}
                      className="grid sm:grid-cols-12 gap-2.5 items-end rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                    >
                      <div className="sm:col-span-6">
                        <Input
                          label={`Título Hito ${idx + 1}`}
                          value={m.title}
                          onChange={(e) =>
                            setMilestones((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, title: e.target.value } : item
                              )
                            )
                          }
                          required
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Input
                          label={`Monto (${project.currency})`}
                          type="number"
                          min="1"
                          value={m.subtotal || ""}
                          onChange={(e) =>
                            setMilestones((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, subtotal: parseFloat(e.target.value) || 0 } : item
                              )
                            )
                          }
                          required
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <Input
                          label="Días"
                          type="number"
                          min="1"
                          value={m.deliveryDays}
                          onChange={(e) =>
                            setMilestones((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, deliveryDays: parseInt(e.target.value, 10) || 1 }
                                  : item
                              )
                            )
                          }
                          required
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        {milestones.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setMilestones((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-xs font-bold text-rose-600 hover:underline py-2 cursor-pointer"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Carta de Presentación y Plan de Entregables
                </label>
                <textarea
                  rows={4}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  required
                  placeholder="Explica tu experiencia relevante, cómo abordarás el proyecto y qué entregables concretos recibirá el cliente..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>

              {effectiveSubtotal > 0 && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal de tu propuesta</span>
                    <span className="font-mono font-semibold">
                      {formatCurrency(split.subtotal, project.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Comisión WorkIn Freelancer (5%)</span>
                    <span className="font-mono text-rose-600">
                      - {formatCurrency(split.freelancerFee, project.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold text-sm text-emerald-700">
                    <span>Recibes neto en tu Billetera WorkIn</span>
                    <span className="font-mono">
                      {formatCurrency(split.freelancerNet, project.currency)}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button type="submit" variant="emerald" size="lg" loading={submitting}>
                  Enviar Propuesta Formal
                </Button>
              </div>
            </form>
          )}
        </Card>
      )}
    </div>
  );
}
