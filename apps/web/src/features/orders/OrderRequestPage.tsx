import React, { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, Link, useSearchParams } from "react-router-dom";
import type { CurrencyCode } from "@freelance/types";
import { useAuth } from "../../shared/context/AuthContext";
import { getServiceById, createOrder } from "@freelance/api";
import { supabase } from "../../shared/lib/supabaseClient";
import { Button, Input, Card, Badge } from "@freelance/ui";
import {
  calculateSplitFees,
  formatCurrency,
  getServiceTierLabel,
} from "@freelance/core";

type TierKey = "basico" | "estandar" | "premium";

interface RequestedPackage {
  id: string;
  tier: TierKey;
  title: string;
  description: string;
  price: number;
  delivery_days: number;
  revisions: number;
}

interface RequestedService {
  id: string;
  freelancer_id: string;
  title: string;
  description: string;
  price: number;
  currency?: CurrencyCode;
  delivery_days: number;
  packages?: RequestedPackage[] | null;
  freelancer?: {
    full_name: string | null;
  } | null;
  category?: {
    name: string;
    icon: string | null;
  } | null;
}

const TIER_ORDER: Record<TierKey, number> = {
  basico: 0,
  estandar: 1,
  premium: 2,
};

export default function OrderRequestPage() {
  const { serviceId } = useParams<{ serviceId: string }>();
  const [searchParams] = useSearchParams();
  const packageIdParam = searchParams.get("package");
  const { user } = useAuth();
  const navigate = useNavigate();

  const [service, setService] = useState<RequestedService | null>(null);
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("3");
  const [requirementsList, setRequirementsList] = useState<string[]>([
    "Entrega de archivos fuente editables",
    "Revisión y ajustes según especificaciones",
  ]);
  const [newReqInput, setNewReqInput] = useState("");

  useEffect(() => {
    async function loadService() {
      if (!serviceId) return;
      setLoading(true);
      try {
        const { data, error } = await getServiceById(supabase, serviceId);
        if (error || !data) {
          setErrorMsg("No se encontró el servicio solicitado.");
        } else {
          const srv = data as unknown as RequestedService;
          setService(srv);
          setTitle(srv.title);

          const pkgs = Array.isArray(srv.packages)
            ? [...srv.packages].sort(
                (a, b) => (TIER_ORDER[a.tier] ?? 9) - (TIER_ORDER[b.tier] ?? 9)
              )
            : [];

          if (pkgs.length > 0) {
            const matched =
              (packageIdParam && pkgs.find((p) => p.id === packageIdParam)) || pkgs[0];
            setSelectedPackageId(matched.id);
            setDeliveryDays(String(matched.delivery_days || srv.delivery_days || 3));
            setDescription(
              `Contratación del servicio: ${srv.title} (Paquete ${getServiceTierLabel(matched.tier)} — ${matched.title}).\nDetalles de mi proyecto: `
            );
          } else {
            setSelectedPackageId(null);
            setDeliveryDays(String(srv.delivery_days || 3));
            setDescription(
              `Contratación del servicio: ${srv.title}.\nDetalles de mi proyecto: `
            );
          }
        }
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : "Error al cargar servicio");
      } finally {
        setLoading(false);
      }
    }

    loadService();
  }, [serviceId, packageIdParam]);

  const sortedPackages = useMemo(() => {
    if (!service?.packages || !Array.isArray(service.packages)) return [];
    return [...service.packages].sort(
      (a, b) => (TIER_ORDER[a.tier] ?? 9) - (TIER_ORDER[b.tier] ?? 9)
    );
  }, [service?.packages]);

  const selectedPackage = useMemo(() => {
    if (sortedPackages.length === 0) return null;
    return sortedPackages.find((p) => p.id === selectedPackageId) || sortedPackages[0];
  }, [sortedPackages, selectedPackageId]);

  const handleSelectPackage = (pkg: RequestedPackage) => {
    setSelectedPackageId(pkg.id);
    setDeliveryDays(String(pkg.delivery_days || 3));
  };

  const handleAddRequirement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReqInput.trim()) return;
    setRequirementsList((prev) => [...prev, newReqInput.trim()]);
    setNewReqInput("");
  };

  const handleRemoveRequirement = (idx: number) => {
    setRequirementsList((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !service) return;

    if (user.id === service.freelancer_id) {
      setErrorMsg("No puedes contratar un servicio que tú mismo publicaste.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const effectivePrice = selectedPackage
      ? Number(selectedPackage.price)
      : Number(service.price);

    try {
      const { data: newOrder, error } = await createOrder(supabase, {
        clientId: user.id,
        freelancerId: service.freelancer_id,
        serviceId: service.id,
        packageId: selectedPackage?.id,
        revisionsIncluded: selectedPackage?.revisions ?? 2,
        subtotal: effectivePrice,
        title,
        description,
        currency: (service.currency || "BOB") as CurrencyCode,
        deliveryDays: parseInt(deliveryDays, 10),
        requirements: requirementsList,
      });

      if (error || !newOrder) {
        throw new Error(error?.message || "Error al crear el pedido");
      }

      navigate(`/orders/${newOrder.id}`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error al procesar la solicitud");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-500">
        Cargando formulario de contratación...
      </div>
    );
  }

  if (!service) {
    return (
      <div className="max-w-xl mx-auto p-8 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Servicio no disponible</h2>
        <p className="text-xs text-slate-500">{errorMsg}</p>
        <Link to="/categories">
          <Button variant="outline">Volver al Marketplace</Button>
        </Link>
      </div>
    );
  }

  const srvCur = (service.currency || "BOB") as CurrencyCode;
  const effectivePrice = selectedPackage
    ? Number(selectedPackage.price)
    : Number(service.price);
  const split = calculateSplitFees(effectivePrice);

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Stepper visual de 3 pasos */}
      <div className="rounded-2xl bg-white border border-slate-200/90 px-4 py-3.5 shadow-2xs">
        <ol className="grid grid-cols-3 gap-2 text-xs">
          <li className="flex items-center gap-2 font-bold text-emerald-700">
            <span className="h-6 w-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[11px] shrink-0">
              1
            </span>
            <span className="truncate">Detalles del pedido</span>
          </li>
          <li className="flex items-center gap-2 font-medium text-slate-400">
            <span className="h-6 w-6 rounded-full bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center text-[11px] shrink-0">
              2
            </span>
            <span className="truncate">Pago protegido</span>
          </li>
          <li className="flex items-center gap-2 font-medium text-slate-400">
            <span className="h-6 w-6 rounded-full bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center text-[11px] shrink-0">
              3
            </span>
            <span className="truncate">Entrega y aprobación</span>
          </li>
        </ol>
      </div>

      <div className="border-b border-slate-200 pb-4 space-y-1.5">
        <Badge variant="emerald" size="sm" dot>
          Contratación con Pago Protegido
        </Badge>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Iniciar Pedido de Servicio
        </h1>
        <p className="text-sm text-slate-500">
          Detalla tus requerimientos y entregables esperados. El profesional confirmará el alcance para habilitar tu pago seguro.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Selector de paquetes si el servicio ofrece niveles */}
      {sortedPackages.length > 0 && (
        <div className="space-y-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
            Paquete seleccionado
          </span>
          <div className="grid sm:grid-cols-3 gap-3">
            {sortedPackages.map((pkg) => {
              const isActive = selectedPackage?.id === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => handleSelectPackage(pkg)}
                  className={`text-left rounded-2xl border p-4 transition-all cursor-pointer space-y-1.5 ${
                    isActive
                      ? "border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      {getServiceTierLabel(pkg.tier)}
                    </span>
                    <span className="text-sm font-extrabold text-slate-900 tabular-money">
                      {formatCurrency(Number(pkg.price), srvCur)}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 line-clamp-1">{pkg.title}</p>
                  <p className="text-[11px] text-slate-500">
                    ⏱️ {pkg.delivery_days}d · 🔄 {pkg.revisions} rev.
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Service Summary */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-xl shrink-0">
            {service.category?.icon || "💼"}
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">{service.title}</h3>
            <p className="text-xs text-slate-500">
              Profesional:{" "}
              <strong className="text-slate-800">
                {service.freelancer?.full_name || "Profesional WorkIn"}
              </strong>
              {selectedPackage && (
                <span>
                  {" "}
                  · Paquete{" "}
                  <strong className="text-emerald-700">
                    {getServiceTierLabel(selectedPackage.tier)}
                  </strong>{" "}
                  ({selectedPackage.revisions} revisiones)
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="sm:text-right">
          <span className="text-[11px] text-slate-400 font-semibold uppercase block">
            Precio del servicio ({srvCur})
          </span>
          <span className="text-xl font-extrabold text-slate-900 tabular-money block">
            {formatCurrency(split.subtotal, srvCur)}
          </span>
          <span className="text-[11px] text-emerald-700">
            Total con Garantía de Pago Seguro (+5%): {formatCurrency(split.clientTotal, srvCur)}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card title="Alcance del Proyecto">
          <div className="space-y-4">
            <Input
              label="Título del Pedido"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Descripción y Requerimientos Detallados
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
            <Input
              label="Plazo Estimado (Días)"
              type="number"
              min="1"
              max="120"
              value={deliveryDays}
              onChange={(e) => setDeliveryDays(e.target.value)}
              required
            />
          </div>
        </Card>

        <Card
          title="Checklist de Entregables"
          description="Puntos concretos que el profesional debe cumplir antes de aprobar la entrega y liberar tu pago."
        >
          <div className="space-y-3">
            <div className="space-y-2">
              {requirementsList.map((req, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                >
                  <span className="font-medium text-slate-800">
                    {idx + 1}. {req}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveRequirement(idx)}
                    className="text-xs text-rose-600 font-semibold px-2 cursor-pointer"
                  >
                    Eliminar
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={newReqInput}
                onChange={(e) => setNewReqInput(e.target.value)}
                placeholder="Añadir entregable..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddRequirement}
                disabled={!newReqInput.trim()}
              >
                + Agregar
              </Button>
            </div>
          </div>
        </Card>

        <div className="flex justify-end gap-3">
          <Link to={`/services/${service.id}`}>
            <Button type="button" variant="ghost">
              Cancelar
            </Button>
          </Link>
          <Button type="submit" variant="emerald" size="lg" loading={submitting}>
            Crear Pedido y Continuar
          </Button>
        </div>
      </form>
    </div>
  );
}
