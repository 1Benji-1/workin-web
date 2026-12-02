import React, { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import type { CurrencyCode } from "@freelance/types";
import {
  calculateSplitFees,
  formatCurrency,
  getMinOrderSubtotal,
  getServiceTierLabel,
} from "@freelance/core";
import { useAuth } from "../../shared/context/AuthContext";
import { useCategories } from "../../hooks/useCategories";
import {
  createService,
  getServiceById,
  updateService,
  upsertServicePackages,
} from "@freelance/api";
import { supabase } from "../../shared/lib/supabaseClient";
import { Card, Input, Button, Badge } from "@freelance/ui";
import { ImageUpload } from "../../shared/components/ImageUpload";

type TierKey = "basico" | "estandar" | "premium";

interface PackageDraft {
  enabled: boolean;
  title: string;
  description: string;
  price: string;
  deliveryDays: string;
  revisions: string;
}

const DEFAULT_PACKAGES: Record<TierKey, PackageDraft> = {
  basico: {
    enabled: true,
    title: "Paquete Básico",
    description: "",
    price: "",
    deliveryDays: "3",
    revisions: "2",
  },
  estandar: {
    enabled: false,
    title: "Paquete Estándar",
    description: "",
    price: "",
    deliveryDays: "5",
    revisions: "3",
  },
  premium: {
    enabled: false,
    title: "Paquete Premium",
    description: "",
    price: "",
    deliveryDays: "7",
    revisions: "5",
  },
};

const TIERS: TierKey[] = ["basico", "estandar", "premium"];

export default function ServiceForm() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);

  const { user, profile, isKycApproved } = useAuth();
  const { categories, loading: loadingCats } = useCategories();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>("BOB");
  const [price, setPrice] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("3");
  const [coverImage, setCoverImage] = useState("");
  const [status, setStatus] = useState<"active" | "paused">("active");

  const [enablePackages, setEnablePackages] = useState(false);
  const [packagesDraft, setPackagesDraft] =
    useState<Record<TierKey, PackageDraft>>(DEFAULT_PACKAGES);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isEditing && id) {
      getServiceById(supabase, id).then(({ data, error }) => {
        if (error || !data) {
          setErrorMsg("No se pudo cargar el servicio para edición.");
        } else {
          if (user && data.freelancer_id !== user.id) {
            setErrorMsg("No tienes permisos para editar este servicio.");
            return;
          }
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const raw = data as any;
          setTitle(raw.title);
          setCategoryId(raw.category_id);
          setDescription(raw.description);
          setCurrency((raw.currency || "BOB") as CurrencyCode);
          setPrice(String(raw.price));
          setDeliveryDays(String(raw.delivery_days));
          setCoverImage(raw.cover_image || "");
          setStatus(raw.status as "active" | "paused");

          if (Array.isArray(raw.packages) && raw.packages.length > 0) {
            setEnablePackages(true);
            const nextDraft: Record<TierKey, PackageDraft> = {
              basico: { ...DEFAULT_PACKAGES.basico },
              estandar: { ...DEFAULT_PACKAGES.estandar, enabled: false },
              premium: { ...DEFAULT_PACKAGES.premium, enabled: false },
            };
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            for (const pkg of raw.packages as any[]) {
              const tier = pkg.tier as TierKey;
              if (tier && nextDraft[tier]) {
                nextDraft[tier] = {
                  enabled: true,
                  title: pkg.title || nextDraft[tier].title,
                  description: pkg.description || "",
                  price: String(pkg.price ?? ""),
                  deliveryDays: String(pkg.delivery_days ?? "3"),
                  revisions: String(pkg.revisions ?? "2"),
                };
              }
            }
            nextDraft.basico.enabled = true;
            setPackagesDraft(nextDraft);
          }
        }
      });
    }
  }, [id, isEditing, user]);

  const numericPrice = parseFloat(price) || 0;
  const minPrice = getMinOrderSubtotal(currency);
  const split = calculateSplitFees(numericPrice);
  const blockedByVerification = !isEditing && !isKycApproved;

  const updatePackageField = (
    tier: TierKey,
    field: keyof PackageDraft,
    value: string | boolean
  ) => {
    setPackagesDraft((prev) => ({
      ...prev,
      [tier]: {
        ...prev[tier],
        [field]: value,
      },
    }));
  };

  const handleTogglePackages = (checked: boolean) => {
    setEnablePackages(checked);
    if (checked && !packagesDraft.basico.price && price) {
      setPackagesDraft((prev) => ({
        ...prev,
        basico: {
          ...prev.basico,
          enabled: true,
          price,
          deliveryDays: deliveryDays || "3",
        },
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || blockedByVerification) return;
    setErrorMsg(null);

    if (!categoryId) {
      setErrorMsg("Debes seleccionar una categoría para tu servicio.");
      return;
    }

    let finalPrice = numericPrice;
    let finalDeliveryDays = parseInt(deliveryDays, 10) || 1;
    const packagesPayload: Array<{
      tier: TierKey;
      title: string;
      description: string;
      price: number;
      delivery_days: number;
      revisions: number;
    }> = [];

    if (enablePackages) {
      for (const tier of TIERS) {
        const draft = packagesDraft[tier];
        const isActive = tier === "basico" ? true : draft.enabled;
        if (!isActive) continue;

        const pkgPrice = parseFloat(draft.price) || 0;
        const pkgDays = parseInt(draft.deliveryDays, 10) || 0;
        const pkgRevs = parseInt(draft.revisions, 10);

        if (!draft.title.trim() || !draft.description.trim()) {
          setErrorMsg(
            `Completa el nombre y qué incluye el paquete ${getServiceTierLabel(tier)}.`
          );
          return;
        }
        if (pkgPrice < minPrice) {
          setErrorMsg(
            `El precio mínimo del paquete ${getServiceTierLabel(tier)} en ${currency} es ${formatCurrency(minPrice, currency)}.`
          );
          return;
        }
        if (pkgDays < 1 || pkgDays > 90) {
          setErrorMsg(
            `El plazo de entrega del paquete ${getServiceTierLabel(tier)} debe estar entre 1 y 90 días.`
          );
          return;
        }

        packagesPayload.push({
          tier,
          title: draft.title.trim(),
          description: draft.description.trim(),
          price: pkgPrice,
          delivery_days: pkgDays,
          revisions: Number.isFinite(pkgRevs) && pkgRevs >= 0 ? pkgRevs : 1,
        });
      }

      const basico = packagesPayload.find((p) => p.tier === "basico");
      if (!basico) {
        setErrorMsg("El paquete Básico es obligatorio cuando activas paquetes por niveles.");
        return;
      }
      finalPrice = basico.price;
      finalDeliveryDays = basico.delivery_days;
    } else {
      if (numericPrice < minPrice) {
        setErrorMsg(`El precio mínimo en ${currency} es ${formatCurrency(minPrice, currency)}.`);
        return;
      }
    }

    setSubmitting(true);

    try {
      if (isEditing && id) {
        const { error } = await updateService(supabase, id, {
          title,
          category_id: categoryId,
          description,
          price: finalPrice,
          delivery_days: finalDeliveryDays,
          cover_image: coverImage || null,
          status,
          ...({ currency } as Record<string, unknown>),
        });

        if (error) {
          setSubmitting(false);
          setErrorMsg(error.message);
          return;
        }

        const { error: pkgErr } = await upsertServicePackages(
          supabase,
          id,
          enablePackages ? packagesPayload : []
        );

        setSubmitting(false);
        if (pkgErr) {
          setErrorMsg(pkgErr.message);
        } else {
          navigate(`/services/${id}`);
        }
      } else {
        const { data: newService, error } = await createService(
          supabase,
          {
            freelancer_id: user.id,
            category_id: categoryId,
            title,
            description,
            price: finalPrice,
            delivery_days: finalDeliveryDays,
            cover_image: coverImage || null,
            status,
            ...({ currency } as Record<string, unknown>),
          },
          enablePackages ? packagesPayload : undefined
        );

        setSubmitting(false);
        if (error || !newService) {
          setErrorMsg(error?.message || "Error al crear el servicio.");
        } else {
          navigate(`/services/${newService.id}`);
        }
      }
    } catch (err: unknown) {
      setSubmitting(false);
      setErrorMsg(err instanceof Error ? err.message : "Error inesperado al guardar servicio.");
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {isEditing ? "Editar Servicio" : "Publicar Nuevo Servicio"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Define un servicio claro (precio único o hasta 3 paquetes) y cobra con Pago Protegido en WorkIn.
          </p>
        </div>
        <Link to="/freelancer/dashboard">
          <Button variant="outline" size="sm">
            ← Volver al Panel
          </Button>
        </Link>
      </div>

      {/* Verification Gate */}
      {blockedByVerification && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="warning" dot>
                {profile?.kycStatus === "pending"
                  ? "Identidad en revisión"
                  : "Verificación de identidad"}
              </Badge>
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              {profile?.kycStatus === "pending"
                ? "Tu verificación de identidad está siendo revisada por nuestro equipo"
                : "Verifica tu identidad antes de publicar servicios"}
            </h3>
            <p className="text-xs text-slate-700 max-w-xl">
              Para dar mayor confianza a los clientes y cuidar la calidad del marketplace, todos
              los profesionales verifican su identidad antes de publicar servicios o enviar
              propuestas.
            </p>
          </div>
          <Link to="/profile?tab=kyc" className="shrink-0">
            <Button variant="emerald" size="sm">
              {profile?.kycStatus === "pending" ? "Ver estado" : "Verificar mi identidad →"}
            </Button>
          </Link>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card title="Información del Servicio">
          <div className="space-y-4">
            <Input
              label="Título del Servicio"
              placeholder="Ej: Desarrollo de Landing Page en React & Tailwind optimizada para conversión"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              disabled={blockedByVerification}
              helperText="Sé específico sobre el entregable principal que recibirá el cliente."
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Categoría
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
                disabled={loadingCats || blockedByVerification}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                <option value="">Selecciona una categoría...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Descripción y Entregables Incluidos
              </label>
              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                disabled={blockedByVerification}
                placeholder="Detalla qué incluye el servicio, entregables exactos, rondas de revisión y qué necesitas del cliente para comenzar..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
          </div>
        </Card>

        <Card title="Precios, Paquetes y Plazo de Entrega">
          <div className="space-y-5">
            {/* Moneda + Toggle de paquetes */}
            <div className="grid sm:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Moneda Base
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  disabled={blockedByVerification}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  <option value="BOB">🇧🇴 BOB (Bs.)</option>
                  <option value="USD">🇺🇸 USD ($)</option>
                </select>
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enablePackages}
                  onChange={(e) => handleTogglePackages(e.target.checked)}
                  disabled={blockedByVerification}
                  className="mt-0.5 h-4 w-4 accent-emerald-600 rounded"
                />
                <div className="min-w-0">
                  <span className="text-xs font-bold text-slate-900 block">
                    Ofrecer paquetes por niveles (Básico, Estándar, Premium)
                  </span>
                  <span className="text-[11px] text-slate-500 block leading-snug">
                    Los compradores eligen más rápido cuando pueden comparar opciones de alcance y precio.
                  </span>
                </div>
              </label>
            </div>

            {!enablePackages ? (
              <>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Input
                    label={`Precio del Servicio (${currency})`}
                    type="number"
                    min={minPrice}
                    step="1"
                    placeholder={currency === "USD" ? "Ej: 150" : "Ej: 350"}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    required
                    disabled={blockedByVerification}
                  />

                  <Input
                    label="Entrega Estimada (Días)"
                    type="number"
                    min="1"
                    max="90"
                    placeholder="3"
                    value={deliveryDays}
                    onChange={(e) => setDeliveryDays(e.target.value)}
                    required
                    disabled={blockedByVerification}
                  />
                </div>

                {/* Live 5% + 5% Split Preview */}
                {numericPrice > 0 && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Precio publicado</span>
                      <span className="font-semibold tabular-money">
                        {formatCurrency(split.subtotal, currency)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-500">
                      <span>Comisión de servicio (5%)</span>
                      <span className="text-rose-600 font-medium tabular-money">
                        - {formatCurrency(split.freelancerFee, currency)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-sm">
                      <span className="font-bold text-slate-900">Tu ganancia neta al aprobarse</span>
                      <span className="font-bold text-emerald-700 tabular-money">
                        {formatCurrency(split.freelancerNet, currency)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 pt-1">
                      El cliente paga aparte +5% de Garantía de Pago Seguro (
                      {formatCurrency(split.clientFee, currency)}) para un total de{" "}
                      <strong className="text-slate-600">
                        {formatCurrency(split.clientTotal, currency)}
                      </strong>
                      .
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-4">
                {TIERS.map((tier) => {
                  const draft = packagesDraft[tier];
                  const isMandatory = tier === "basico";
                  const isActive = isMandatory || draft.enabled;
                  const tierPrice = parseFloat(draft.price) || 0;
                  const tierSplit = calculateSplitFees(tierPrice);

                  return (
                    <div
                      key={tier}
                      className={`rounded-2xl border p-4 space-y-4 transition-colors ${
                        isActive
                          ? "border-slate-200 bg-white"
                          : "border-dashed border-slate-200 bg-slate-50/70"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={isActive ? "emerald" : "neutral"}
                            size="sm"
                          >
                            {getServiceTierLabel(tier)}
                          </Badge>
                          <span className="text-xs text-slate-500">
                            {isMandatory ? "Obligatorio (precio base)" : "Opcional"}
                          </span>
                        </div>
                        {!isMandatory && (
                          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={draft.enabled}
                              onChange={(e) =>
                                updatePackageField(tier, "enabled", e.target.checked)
                              }
                              disabled={blockedByVerification}
                              className="h-4 w-4 accent-emerald-600 rounded"
                            />
                            <span>Activar</span>
                          </label>
                        )}
                      </div>

                      {isActive && (
                        <div className="space-y-3">
                          <div className="grid sm:grid-cols-2 gap-3">
                            <Input
                              label="Nombre del paquete"
                              placeholder={`Ej: ${getServiceTierLabel(tier)} completo`}
                              value={draft.title}
                              onChange={(e) =>
                                updatePackageField(tier, "title", e.target.value)
                              }
                              required
                              disabled={blockedByVerification}
                            />
                            <Input
                              label={`Precio (${currency})`}
                              type="number"
                              min={minPrice}
                              step="1"
                              placeholder={currency === "USD" ? "Ej: 100" : "Ej: 300"}
                              value={draft.price}
                              onChange={(e) =>
                                updatePackageField(tier, "price", e.target.value)
                              }
                              required
                              disabled={blockedByVerification}
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Qué incluye este paquete
                            </label>
                            <textarea
                              rows={2}
                              value={draft.description}
                              onChange={(e) =>
                                updatePackageField(tier, "description", e.target.value)
                              }
                              required
                              disabled={blockedByVerification}
                              placeholder="Detalla los entregables específicos de este nivel..."
                              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                            />
                          </div>

                          <div className="grid sm:grid-cols-2 gap-3">
                            <Input
                              label="Plazo de entrega (días)"
                              type="number"
                              min="1"
                              max="90"
                              value={draft.deliveryDays}
                              onChange={(e) =>
                                updatePackageField(tier, "deliveryDays", e.target.value)
                              }
                              required
                              disabled={blockedByVerification}
                            />
                            <Input
                              label="Revisiones incluidas"
                              type="number"
                              min="0"
                              max="20"
                              value={draft.revisions}
                              onChange={(e) =>
                                updatePackageField(tier, "revisions", e.target.value)
                              }
                              required
                              disabled={blockedByVerification}
                            />
                          </div>

                          {tierPrice > 0 && (
                            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <span className="text-slate-600">
                                Tu ganancia neta (-5%):{" "}
                                <strong className="text-emerald-700 tabular-money">
                                  {formatCurrency(tierSplit.freelancerNet, currency)}
                                </strong>
                              </span>
                              <span className="text-slate-500">
                                Total cliente (+5% garantía):{" "}
                                <strong className="text-slate-800 tabular-money">
                                  {formatCurrency(tierSplit.clientTotal, currency)}
                                </strong>
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <ImageUpload
              label="Portada del Servicio (Opcional)"
              mode="cover"
              folder="services"
              value={coverImage}
              onChange={(url) => setCoverImage(url)}
              helperText="Una buena imagen de portada multiplica las visitas en el catálogo."
            />

            <div className="max-w-xs">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Visibilidad
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "active" | "paused")}
                disabled={blockedByVerification}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                <option value="active">Activo (visible en el Marketplace)</option>
                <option value="paused">Pausado (oculto temporalmente)</option>
              </select>
            </div>
          </div>
        </Card>

        <div className="flex justify-end gap-3 pt-2">
          <Link to="/freelancer/dashboard">
            <Button type="button" variant="ghost">
              Cancelar
            </Button>
          </Link>
          <Button
            type="submit"
            variant="emerald"
            size="lg"
            loading={submitting}
            disabled={submitting || blockedByVerification}
          >
            {isEditing ? "Actualizar Servicio" : "Publicar Servicio"}
          </Button>
        </div>
      </form>
    </div>
  );
}
