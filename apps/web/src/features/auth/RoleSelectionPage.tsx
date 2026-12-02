import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLocale } from "../../shared/context/LocaleContext";
import { Badge } from "@freelance/ui";

export default function RoleSelectionPage() {
  const navigate = useNavigate();
  const { locale } = useLocale();

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 sm:p-6 bg-[#F8FAFC]">
      <div className="w-full max-w-3xl">
        <div className="text-center mb-8 space-y-2">
          <Badge variant="emerald" dot>
            {locale === "en" ? "One account, both modes" : "Una sola cuenta · Ambos modos disponibles"}
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {locale === "en" ? "How do you want to start on WorkIn?" : "¿Cómo quieres comenzar en WorkIn?"}
          </h1>
          <p className="text-sm text-slate-500 max-w-lg mx-auto">
            {locale === "en"
              ? "Choose your starting profile. You can switch between Client and Freelancer mode anytime in one click."
              : "Elige tu punto de partida. Siempre podrás alternar entre Modo Cliente y Modo Freelancer en un clic."}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-5 mb-8">
          {/* Cliente */}
          <button
            type="button"
            onClick={() => navigate("/register/cliente")}
            className="group text-left rounded-2xl bg-white border border-slate-200 p-6 shadow-fintech-xs hover:border-slate-900 hover:shadow-fintech-md transition-all duration-150 flex flex-col justify-between cursor-pointer"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-900 flex items-center justify-center mb-4 group-hover:bg-slate-900 group-hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {locale === "en" ? "Client · Global & Bolivia" : "Cliente · Bolivia y Extranjero"}
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                {locale === "en" ? "I want to hire verified talent" : "Quiero contratar talento digital"}
              </h2>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                {locale === "en"
                  ? "Hire identity-verified professionals with protected payments in USDT and milestone deliveries."
                  : "Contrata profesionales con identidad verificada, pago protegido en USDT y entregas por etapas."}
              </p>

              <ul className="mt-4 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>
                    {locale === "en"
                      ? "Your money is protected until you approve delivery"
                      : "Tu dinero está seguro hasta que apruebes la entrega"}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>
                    {locale === "en"
                      ? "Protected payments in USDT"
                      : "Pagos protegidos en USDT"}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>
                    {locale === "en"
                      ? "Post open projects or hire fixed-price services"
                      : "Contrata servicios directos o publica encargos abiertos"}
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-900">
              <span>{locale === "en" ? "Continue as Client" : "Continuar como Cliente"}</span>
              <span className="group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </button>

          {/* Freelancer */}
          <button
            type="button"
            onClick={() => navigate("/register/freelancer")}
            className="group text-left rounded-2xl bg-white border border-slate-200 p-6 shadow-fintech-xs hover:border-emerald-600 hover:shadow-fintech-md transition-all duration-150 flex flex-col justify-between cursor-pointer"
          >
            <div>
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                {locale === "en" ? "Freelancer · Identity Verified" : "Freelancer · Identidad Verificada"}
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                {locale === "en" ? "I want to offer digital services" : "Quiero ofrecer servicios digitales"}
              </h2>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                {locale === "en"
                  ? "Verify your identity once, publish services, apply to projects and receive guaranteed payments in your WorkIn Wallet."
                  : "Verifica tu identidad (CI o credencial), publica servicios y cobra seguro en tu Billetera WorkIn."}
              </p>

              <ul className="mt-4 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>
                    {locale === "en"
                      ? "Protected payment confirmed before you start working"
                      : "Pago protegido y confirmado antes de empezar"}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>{locale === "en" ? "Low 5% service fee + 5-day auto-approval" : "Solo 5% de comisión + auto-aprobación en 5 días"}</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>
                    {locale === "en"
                      ? "Direct withdrawals to your USDT wallet"
                      : "Retiros directos a tu billetera USDT"}
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-700">
              <span>{locale === "en" ? "Continue as Freelancer" : "Continuar como Freelancer"}</span>
              <span className="group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </button>
        </div>

        <div className="text-center text-xs text-slate-500">
          {locale === "en" ? "Already have an account?" : "¿Ya tienes una cuenta registrada?"}{" "}
          <Link to="/login" className="font-semibold text-slate-900 hover:text-emerald-600 transition-colors">
            {locale === "en" ? "Sign in" : "Inicia sesión aquí"}
          </Link>
        </div>
      </div>
    </div>
  );
}
