import React from "react";
import type { PortfolioItem, AvailabilityStatus } from "@freelance/types";
import { Card, Input, Button } from "@freelance/ui";
import { SkillsTags } from "./SkillsTags";
import { PortfolioSection } from "./PortfolioSection";
import { ImageUpload } from "../../shared/components/ImageUpload";

export interface ProfileFormData {
  fullName: string;
  phone: string;
  avatarUrl: string;
  country: string;
  city: string;
  headline: string;
  bio: string;
  hourlyRate: string;
  education: string;
  languages: string[];
  availability: AvailabilityStatus;
  responseTimeHours: string;
  solanaWalletAddress: string;
  skills: string[];
  portfolio: PortfolioItem[];
}

interface ProfileFormProps {
  data: ProfileFormData;
  email?: string;
  isFreelancer: boolean;
  saving: boolean;
  onChange: (updates: Partial<ProfileFormData>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

const LANGUAGE_OPTIONS = [
  { code: "es", label: "Español" },
  { code: "en", label: "English" },
  { code: "pt", label: "Português" },
  { code: "qu", label: "Quechua" },
  { code: "ay", label: "Aymara" },
];

export function ProfileForm({
  data,
  email,
  isFreelancer,
  saving,
  onChange,
  onSubmit,
}: ProfileFormProps) {
  const toggleLanguage = (code: string) => {
    const exists = data.languages.includes(code);
    if (exists && data.languages.length === 1) return;
    const next = exists
      ? data.languages.filter((l) => l !== code)
      : [...data.languages, code];
    onChange({ languages: next });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {/* 1. Datos Personales */}
      <Card
        title="Datos de la Cuenta"
        description="Información personal y ubicación visible en tu perfil y órdenes."
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label="Nombre completo"
            value={data.fullName}
            onChange={(e) => onChange({ fullName: e.target.value })}
            placeholder="Tu nombre y apellido"
            required
          />

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Correo electrónico
            </label>
            <input
              type="email"
              value={email || ""}
              disabled
              className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
            />
            <span className="text-xs text-emerald-700 font-medium inline-block mt-1">
              ✓ Correo verificado
            </span>
          </div>

          <Input
            label="Teléfono de contacto (privado)"
            type="tel"
            value={data.phone}
            onChange={(e) => onChange({ phone: e.target.value })}
            placeholder="+591 7XXXXXXX"
            helperText="No se muestra públicamente antes de confirmar un pedido."
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">País</label>
              <select
                value={data.country}
                onChange={(e) => onChange({ country: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              >
                <option value="BO">🇧🇴 Bolivia</option>
                <option value="PE">🇵🇪 Perú</option>
                <option value="CL">🇨🇱 Chile</option>
                <option value="AR">🇦🇷 Argentina</option>
                <option value="CO">🇨🇴 Colombia</option>
                <option value="MX">🇲🇽 México</option>
                <option value="US">🇺🇸 USA</option>
                <option value="ES">🇪🇸 España</option>
                <option value="OTRO">🌎 Otro</option>
              </select>
            </div>
            <Input
              label="Ciudad"
              value={data.city}
              onChange={(e) => onChange({ city: e.target.value })}
              placeholder="La Paz, Santa Cruz..."
            />
          </div>

          <div className="sm:col-span-2 pt-3 border-t border-slate-100">
            <ImageUpload
              label="Foto de Perfil (Avatar)"
              mode="avatar"
              folder="avatars"
              value={data.avatarUrl}
              onChange={(url) => onChange({ avatarUrl: url })}
              helperText="PNG, JPG o WebP. Una foto real aumenta la confianza de tus clientes."
            />
          </div>
        </div>
      </Card>

      {/* 2. Sección Profesional de Freelancer */}
      {isFreelancer && (
        <div className="space-y-6">
          <Card
            title="Perfil Profesional de Freelancer"
            description="Esta información alimenta tu perfil público en /freelancers/:id y los filtros del marketplace."
          >
            <div className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <Input
                    label="Titular profesional"
                    value={data.headline}
                    onChange={(e) => onChange({ headline: e.target.value })}
                    placeholder="Ej: Desarrollador Full-Stack React, Node & PostgreSQL"
                  />
                </div>
                <Input
                  label="Tarifa ref. / hora (BOB)"
                  type="number"
                  step="1"
                  min="0"
                  value={data.hourlyRate}
                  onChange={(e) => onChange({ hourlyRate: e.target.value })}
                  placeholder="Ej: 150"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Disponibilidad actual
                  </label>
                  <select
                    value={data.availability}
                    onChange={(e) =>
                      onChange({ availability: e.target.value as AvailabilityStatus })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  >
                    <option value="available">🟢 Disponible para proyectos</option>
                    <option value="busy">🟡 Disponibilidad limitada</option>
                    <option value="unavailable">⚫ No disponible</option>
                  </select>
                </div>

                <Input
                  label="Tiempo promedio de respuesta (horas)"
                  type="number"
                  min="1"
                  max="72"
                  value={data.responseTimeHours}
                  onChange={(e) => onChange({ responseTimeHours: e.target.value })}
                />

                <Input
                  label="Formación / Universidad"
                  value={data.education}
                  onChange={(e) => onChange({ education: e.target.value })}
                  placeholder="Ej: Ing. Sistemas — UMSA"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Idiomas que hablas
                </label>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGE_OPTIONS.map((lang) => {
                    const selected = data.languages.includes(lang.code);
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => toggleLanguage(lang.code)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                          selected
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {selected ? "✓ " : ""}
                        {lang.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Biografía / Presentación Profesional
                </label>
                <textarea
                  rows={4}
                  value={data.bio}
                  onChange={(e) => onChange({ bio: e.target.value })}
                  placeholder="Describe tu experiencia, especialidades, proceso de trabajo y cómo ayudas a clientes de Bolivia y el exterior..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
              </div>

              <Input
                label="Dirección de billetera para recibir USDT (Red Solana)"
                value={data.solanaWalletAddress}
                onChange={(e) => onChange({ solanaWalletAddress: e.target.value })}
                placeholder="Ej: 7xKXt... (Billetera Solana para recibir retiros en USDT)"
                helperText="Se usará por defecto al solicitar retiros desde tu Billetera WorkIn."
              />
            </div>
          </Card>

          <Card
            title="Habilidades y Competencias"
            description="Etiquetas técnicas para que los clientes te encuentren rápido."
          >
            <SkillsTags
              skills={data.skills}
              onChange={(skills) => onChange({ skills })}
            />
          </Card>

          <Card
            title="Portafolio Visual"
            description="Casos de éxito, capturas y enlaces a trabajos previos."
          >
            <PortfolioSection
              portfolio={data.portfolio}
              onChange={(portfolio) => onChange({ portfolio })}
            />
          </Card>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <Button type="submit" variant="primary" size="lg" loading={saving} disabled={saving}>
          Guardar Cambios del Perfil
        </Button>
      </div>
    </form>
  );
}
