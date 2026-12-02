import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../shared/context/AuthContext";
import { useLocale } from "../../shared/context/LocaleContext";
import { Card, Input, Button, Badge } from "@freelance/ui";
import { SkillsTags } from "../profile/SkillsTags";

export default function FreelancerRegisterForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("Santa Cruz");
  const [headline, setHeadline] = useState("");
  const [education, setEducation] = useState("");
  const [languages, setLanguages] = useState<string[]>(["es"]);
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState<string[]>([]);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, loginWithGoogle, updateProfileData } = useAuth();
  const { locale } = useLocale();
  const navigate = useNavigate();

  const toggleLanguage = (lang: string) => {
    setLanguages((prev) =>
      prev.includes(lang)
        ? prev.length > 1
          ? prev.filter((l) => l !== lang)
          : prev
        : [...prev, lang]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const { error } = await register(email, password, fullName, "freelancer");
      if (error) {
        setErrorMsg(error);
        setSubmitting(false);
        return;
      }

      await updateProfileData({
        country: "BO",
        city: city.trim() || "Bolivia",
        headline: headline.trim() || undefined,
        education: education.trim() || undefined,
        languages,
        bio: bio.trim() || undefined,
        skills: skills.length > 0 ? skills : undefined,
      });

      // Redirigir directo a completar su KYC obligatorio
      navigate("/profile?tab=kyc");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error al registrar la cuenta");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 bg-[#F8FAFC]">
      <Card className="w-full max-w-2xl my-6" padding="lg">
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-100">
          <Link to="/register" className="text-xs font-semibold text-slate-500 hover:text-slate-900">
            ← {locale === "en" ? "Change role" : "Cambiar de rol"}
          </Link>
          <Badge variant="emerald" size="sm" dot>
            {locale === "en" ? "Freelancer · Bolivia" : "Freelancer · Bolivia"}
          </Badge>
        </div>

        <div className="mb-5">
          <h1 className="text-xl font-bold text-slate-900">
            {locale === "en" ? "Create your Freelancer Profile" : "Crear cuenta de Freelancer"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {locale === "en"
              ? "After signing up, you will complete a quick identity verification so clients can hire you with full confidence."
              : "Al finalizar tu registro completarás tu verificación de identidad (CI o credencial) para publicar servicios y postular."}
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          onClick={() => loginWithGoogle()}
          className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 transition-all mb-5 cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          <span>{locale === "en" ? "Continue with Google" : "Continuar con Google"}</span>
        </button>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Nombre completo"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ej: Mateo Vargas"
              required
            />
            <Input
              label="Correo electrónico"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@email.com"
              required
            />
            <Input
              label="Contraseña"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              minLength={6}
              required
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Ciudad (Bolivia)</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                <option value="Santa Cruz">Santa Cruz</option>
                <option value="La Paz">La Paz</option>
                <option value="Cochabamba">Cochabamba</option>
                <option value="Sucre">Sucre</option>
                <option value="Tarija">Tarija</option>
                <option value="Oruro">Oruro</option>
                <option value="Potosí">Potosí</option>
                <option value="Beni">Beni</option>
                <option value="Pando">Pando</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Especialidad profesional"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Ej: Desarrollador Full-Stack React & Node"
                required
              />
              <Input
                label="Universidad / Formación (opcional)"
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                placeholder="Ej: UAGRM / UMSA / UPB"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Idiomas que hablas (clave para clientes extranjeros)
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { code: "es", label: "Español" },
                  { code: "en", label: "English" },
                  { code: "pt", label: "Português" },
                ].map((item) => {
                  const active = languages.includes(item.code);
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => toggleLanguage(item.code)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        active
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {active ? "✓ " : ""}{item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Biografía</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe tu experiencia y los servicios digitales que ofreces..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Habilidades</label>
              <SkillsTags skills={skills} onChange={setSkills} />
            </div>
          </div>

          <Button type="submit" variant="emerald" size="lg" className="w-full" loading={submitting}>
            Continuar a verificación de identidad →
          </Button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
          ¿Ya tienes cuenta?{" "}
          <Link to="/login" className="font-semibold text-slate-900 hover:text-emerald-600">
            Inicia sesión aquí
          </Link>
        </div>
      </Card>
    </div>
  );
}
