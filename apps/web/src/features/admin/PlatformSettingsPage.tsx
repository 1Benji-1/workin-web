import React, { useEffect, useState } from "react";
import { getPlatformSettings, updatePlatformSettings } from "@freelance/api";
import { AdminLayout } from "./AdminLayout";
import { supabase } from "../../shared/lib/supabaseClient";
import { useCurrency } from "../../shared/context/CurrencyContext";
import { Card, Input, Button, Badge } from "@freelance/ui";

export function PlatformSettingsPage() {
  const { refreshSettings } = useCurrency();
  const [usdToBobRate, setUsdToBobRate] = useState("6.96");
  const [autoApproveDays, setAutoApproveDays] = useState("5");
  const [reviewRevealDays, setReviewRevealDays] = useState("7");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    getPlatformSettings(supabase).then(({ data }) => {
      if (data) {
        setUsdToBobRate(String(data.usdToBobRate));
        setAutoApproveDays(String(data.autoApproveDays));
        setReviewRevealDays(String(data.reviewRevealDays));
      }
      setLoading(false);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const { error } = await updatePlatformSettings(supabase, {
      usdToBobRate: parseFloat(usdToBobRate),
      autoApproveDays: parseInt(autoApproveDays, 10),
      reviewRevealDays: parseInt(reviewRevealDays, 10),
    });
    setSaving(false);

    if (error) {
      setFeedback({ type: "error", text: error.message });
    } else {
      await refreshSettings();
      setFeedback({
        type: "success",
        text: "¡Parámetros globales actualizados! La nueva tasa USD ↔ BOB ya se refleja en toda la plataforma.",
      });
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-2xl space-y-6">
        <div className="space-y-1">
          <Badge variant="primary" size="sm">
            Exclusivo SuperAdmin
          </Badge>
          <h2 className="text-lg font-bold text-slate-900">
            Configuración Global de WorkIn
          </h2>
          <p className="text-xs text-slate-500">
            Define la tasa de cambio referencial USD ↔ BOB (se congela automáticamente en cada orden nueva) y los plazos de auto-aprobación y publicación de reseñas.
          </p>
        </div>

        {feedback && (
          <div
            className={`p-4 rounded-xl text-xs font-medium border ${
              feedback.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <Card title="Parámetros Financieros y Operativos">
          {loading ? (
            <p className="text-xs text-slate-400 py-6">Cargando configuración...</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label="Tasa de Cambio Referencial (1 USD en BOB)"
                type="number"
                step="0.01"
                min="1"
                value={usdToBobRate}
                onChange={(e) => setUsdToBobRate(e.target.value)}
                required
                helperText="Ej: 6.96 oficial o tasa paralela vigente configurada por SuperAdmin."
              />

              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Plazo de Auto-Aprobación (Días)"
                  type="number"
                  min="1"
                  max="30"
                  value={autoApproveDays}
                  onChange={(e) => setAutoApproveDays(e.target.value)}
                  required
                  helperText="Días tras la entrega antes de liberar el pago protegido automáticamente."
                />
                <Input
                  label="Publicación de Valoraciones Mutuas (Días)"
                  type="number"
                  min="1"
                  max="30"
                  value={reviewRevealDays}
                  onChange={(e) => setReviewRevealDays(e.target.value)}
                  required
                  helperText="Días máximos antes de publicar una valoración unilateral."
                />
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600 space-y-1">
                <p className="font-bold text-slate-900">Reglas Fijas de Comisiones (Contrato SQL)</p>
                <p>• Cliente: <strong>+5%</strong> Garantía de Pago Seguro WorkIn</p>
                <p>• Freelancer: <strong>-5%</strong> Comisión de Servicio (Total plataforma: 10%)</p>
                <p>• Reembolso a Billetera WorkIn: <strong>100% total devuelto</strong> (0% retenido)</p>
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="emerald" size="lg" loading={saving}>
                  Guardar Configuración
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </AdminLayout>
  );
}
