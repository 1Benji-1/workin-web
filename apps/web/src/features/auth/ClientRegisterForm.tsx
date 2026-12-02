import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../shared/context/AuthContext";
import { useLocale } from "../../shared/context/LocaleContext";
import { Card, Input, Button, Badge } from "@freelance/ui";

export default function ClientRegisterForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [country, setCountry] = useState("BO");
  const [city, setCity] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, loginWithGoogle, updateProfileData } = useAuth();
  const { locale } = useLocale();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const { error } = await register(email, password, fullName, "cliente");
      if (error) {
        setErrorMsg(error);
        setSubmitting(false);
        return;
      }

      await updateProfileData({
        country,
        city: city.trim() || null,
        preferredLanguage: locale,
      });

      navigate("/client/dashboard");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error al registrar la cuenta");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 bg-[#F8FAFC]">
      <Card className="w-full max-w-lg my-6" padding="lg">
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-100">
          <Link to="/register" className="text-xs font-semibold text-slate-500 hover:text-slate-900">
            ← {locale === "en" ? "Change role" : "Cambiar de rol"}
          </Link>
          <Badge variant="primary" size="sm">
            {locale === "en" ? "Client Account" : "Cuenta Cliente"}
          </Badge>
        </div>

        <div className="mb-6">
          <h1 className="text-xl font-bold text-slate-900">
            {locale === "en" ? "Create Client Account" : "Crear cuenta de Cliente"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {locale === "en"
              ? "Hire verified professionals with protected payments in USDT."
              : "Contrata profesionales verificados con pago protegido en USDT."}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label={locale === "en" ? "Full name" : "Nombre completo"}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ej: Laura Martínez"
            required
          />

          <Input
            label={locale === "en" ? "Email address" : "Correo electrónico"}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@empresa.com"
            required
          />

          <Input
            label={locale === "en" ? "Password" : "Contraseña"}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 6 caracteres"
            minLength={6}
            required
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                {locale === "en" ? "Country" : "País"}
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                <option value="BO">Bolivia (BO)</option>
                <option value="US">United States (US)</option>
                <option value="MX">México (MX)</option>
                <option value="AR">Argentina (AR)</option>
                <option value="CO">Colombia (CO)</option>
                <option value="CL">Chile (CL)</option>
                <option value="PE">Perú (PE)</option>
                <option value="ES">España (ES)</option>
                <option value="OTHER">Otro / International</option>
              </select>
            </div>

            <Input
              label={locale === "en" ? "City (optional)" : "Ciudad (opcional)"}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ej: Santa Cruz / Miami"
            />
          </div>

          <Button type="submit" size="lg" className="w-full mt-2" loading={submitting}>
            {locale === "en" ? "Create Client Account" : "Registrarme como Cliente"}
          </Button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
          {locale === "en" ? "Already have an account?" : "¿Ya tienes cuenta?"}{" "}
          <Link to="/login" className="font-semibold text-slate-900 hover:text-emerald-600">
            {locale === "en" ? "Sign in" : "Inicia sesión aquí"}
          </Link>
        </div>
      </Card>
    </div>
  );
}
