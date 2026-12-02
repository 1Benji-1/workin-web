import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import type { CurrencyCode, MessageAttachment } from "@freelance/types";
import { createOpenProject } from "@freelance/api";
import { Card, Input, Button } from "@freelance/ui";
import { supabase } from "../../shared/lib/supabaseClient";
import { uploadMediaFile } from "../../shared/lib/storage";
import { useAuth } from "../../shared/context/AuthContext";
import { useCategories } from "../../hooks/useCategories";

export default function CreateProjectPage() {
  const { user } = useAuth();
  const { categories, loading: loadingCats } = useCategories();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>("BOB");
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("7");
  const [preferredLanguage, setPreferredLanguage] = useState("es");
  const [attachments, setAttachments] = useState<MessageAttachment[]>([]);
  const [uploading, setUploading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const res = await uploadMediaFile(file, "attachments");
    setUploading(false);
    if (res.url) {
      setAttachments((prev) => [
        ...prev,
        { url: res.url, name: res.name, size: res.size, type: file.type },
      ]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);

    if (!categoryId) {
      setErrorMsg("Selecciona una categoría para tu proyecto.");
      return;
    }

    const minVal = budgetMin ? parseFloat(budgetMin) : null;
    const maxVal = budgetMax ? parseFloat(budgetMax) : null;
    if (minVal !== null && maxVal !== null && maxVal < minVal) {
      setErrorMsg("El presupuesto máximo debe ser mayor o igual al mínimo.");
      return;
    }

    setSubmitting(true);
    const { data, error } = await createOpenProject(supabase, {
      clientId: user.id,
      categoryId,
      title,
      description,
      budgetMin: minVal,
      budgetMax: maxVal,
      currency,
      deliveryDays: Math.max(1, parseInt(deliveryDays, 10) || 7),
      preferredLanguage,
      attachments,
    });
    setSubmitting(false);

    if (error || !data) {
      setErrorMsg(error?.message || "No se pudo publicar el proyecto.");
      return;
    }

    navigate(`/projects/${data.id}`);
  };

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Publicar Proyecto Abierto
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Recibe propuestas claras de profesionales con identidad verificada y paga de forma protegida.
          </p>
        </div>
        <Link to="/projects">
          <Button variant="outline" size="sm">
            ← Volver al Tablero
          </Button>
        </Link>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card title="Detalles del Requerimiento">
          <div className="space-y-4">
            <Input
              label="Título del Proyecto"
              placeholder="Ej: Desarrollo de e-commerce con pagos en línea y panel de inventario"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Categoría
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                  disabled={loadingCats}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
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
                  Idioma Preferido
                </label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  <option value="es">Español</option>
                  <option value="en">English</option>
                  <option value="pt">Português</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Descripción Detallada del Proyecto
              </label>
              <textarea
                rows={6}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                placeholder="Describe el objetivo, entregables esperados, referencias visuales o tecnológicas, y cualquier criterio de aceptación..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Archivos de Referencia / Brief (Opcional)
              </label>
              <input
                type="file"
                onChange={handleFileChange}
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
              />
              {uploading && (
                <p className="text-xs text-indigo-600 mt-1">Subiendo adjunto...</p>
              )}
              {attachments.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {attachments.map((a, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-emerald-700 flex items-center justify-between bg-emerald-50 rounded-lg px-3 py-1.5"
                    >
                      <span>📎 {a.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-rose-600 font-semibold hover:underline cursor-pointer"
                      >
                        Quitar
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>

        <Card title="Presupuesto Estimado y Plazo">
          <div className="grid sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Moneda</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                <option value="BOB">🇧🇴 BOB</option>
                <option value="USD">🇺🇸 USD</option>
              </select>
            </div>

            <Input
              label={`Mínimo (${currency})`}
              type="number"
              min="0"
              placeholder="Ej: 500"
              value={budgetMin}
              onChange={(e) => setBudgetMin(e.target.value)}
            />

            <Input
              label={`Máximo (${currency})`}
              type="number"
              min="0"
              placeholder="Ej: 1500"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
            />

            <Input
              label="Plazo (Días)"
              type="number"
              min="1"
              max="180"
              value={deliveryDays}
              onChange={(e) => setDeliveryDays(e.target.value)}
              required
            />
          </div>
        </Card>

        <div className="flex justify-end gap-3">
          <Link to="/projects">
            <Button type="button" variant="ghost">
              Cancelar
            </Button>
          </Link>
          <Button type="submit" variant="emerald" size="lg" loading={submitting} disabled={submitting || uploading}>
            Publicar Proyecto Abierto
          </Button>
        </div>
      </form>
    </div>
  );
}
