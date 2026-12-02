import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../shared/context/AuthContext";
import { useLocale } from "../../shared/context/LocaleContext";
import { Card, Input, Button } from "@freelance/ui";
import { BrandLogo } from "../../shared/components/BrandLogo";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const { login, loginWithGoogle } = useAuth();
  const { locale } = useLocale();
  const navigate = useNavigate();
  const location = useLocation();

  const locationStateFrom = (location.state as { from?: { pathname?: string } })?.from?.pathname;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    const { error, roles: userRoles } = await login(email, password);
    setSubmitting(false);

    if (error) {
      setErrorMsg(error);
    } else {
      if (locationStateFrom) {
        navigate(locationStateFrom, { replace: true });
      } else if (userRoles?.includes("freelancer")) {
        navigate("/freelancer/dashboard", { replace: true });
      } else {
        navigate("/client/dashboard", { replace: true });
      }
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setGoogleLoading(true);
    const { error } = await loginWithGoogle();
    if (error) {
      setErrorMsg(error);
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 bg-[#F8FAFC]">
      <Card className="w-full max-w-md" padding="lg">
        <div className="text-center mb-6 space-y-2">
          <div className="flex justify-center">
            <BrandLogo size="md" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            {locale === "en" ? "Sign in to your account" : "Inicia sesión en WorkIn"}
          </h1>
          <p className="text-xs text-slate-500">
            {locale === "en"
              ? "Manage your orders, protected payments, and wallet securely."
              : "Gestiona tus pedidos, pagos protegidos y billetera de forma segura."}
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {errorMsg}
          </div>
        )}

        {/* Google OAuth */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={googleLoading || submitting}
          className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 transition-all shadow-2xs cursor-pointer disabled:opacity-50"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          <span>
            {googleLoading
              ? locale === "en" ? "Connecting with Google..." : "Conectando con Google..."
              : locale === "en" ? "Continue with Google" : "Continuar con Google"}
          </span>
        </button>

        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase">
            <span className="bg-white px-2.5 text-slate-400 font-semibold">
              {locale === "en" ? "or with email" : "o con tu correo"}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label={locale === "en" ? "Email address" : "Correo electrónico"}
            type="email"
            placeholder="tu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />

          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="block text-xs font-semibold text-slate-700 tracking-wide">
                {locale === "en" ? "Password" : "Contraseña"}
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-slate-500 hover:text-slate-900 font-medium transition-colors"
              >
                {locale === "en" ? "Forgot password?" : "¿Olvidaste tu contraseña?"}
              </Link>
            </div>
            <Input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>

          <Button type="submit" size="lg" className="w-full mt-2" loading={submitting}>
            {locale === "en" ? "Sign in" : "Entrar a mi cuenta"}
          </Button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
          {locale === "en" ? "Don't have an account yet?" : "¿Aún no tienes cuenta?"}{" "}
          <Link to="/register" className="font-semibold text-slate-900 hover:text-emerald-600 transition-colors">
            {locale === "en" ? "Create account" : "Regístrate aquí"}
          </Link>
        </div>
      </Card>
    </div>
  );
}
