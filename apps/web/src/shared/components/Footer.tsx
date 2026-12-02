import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useCategories } from "../../hooks/useCategories";
import { useAuth } from "../context/AuthContext";
import { useLocale } from "../context/LocaleContext";
import { BrandLogo } from "./BrandLogo";
import { LocaleCurrencySwitcher } from "./LocaleCurrencySwitcher";

export function Footer() {
  const location = useLocation();
  const { categories } = useCategories();
  const { user, roles } = useAuth();
  const { t } = useLocale();

  const isDashboardOrAuthRoute =
    location.pathname.startsWith("/client/dashboard") ||
    location.pathname.startsWith("/freelancer/dashboard") ||
    location.pathname.startsWith("/orders") ||
    location.pathname.startsWith("/messages") ||
    location.pathname.startsWith("/notifications") ||
    location.pathname.startsWith("/profile") ||
    location.pathname.startsWith("/wallet") ||
    location.pathname.startsWith("/favorites") ||
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/login") ||
    location.pathname.startsWith("/register") ||
    location.pathname.startsWith("/forgot-password");

  if (isDashboardOrAuthRoute) return null;

  const isFreelancer = roles.includes("freelancer");

  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Columna 1: Marca */}
          <div className="space-y-3">
            <Link to="/" className="inline-block">
              <BrandLogo size="md" />
            </Link>
            <p className="text-sm text-slate-500 leading-relaxed">
              Marketplace digital para Bolivia y LATAM. Contrata profesionales con identidad
              verificada y pago 100% protegido hasta que apruebes el trabajo.
            </p>
          </div>

          {/* Columna 2: Categorías */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {t.nav.categories}
            </h3>
            <ul className="space-y-2 text-sm text-slate-600">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/categories/${cat.slug}`}
                    className="hover:text-emerald-700 transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/categories"
                  className="font-semibold text-slate-900 hover:text-emerald-700 transition-colors"
                >
                  Ver catálogo completo →
                </Link>
              </li>
            </ul>
          </div>

          {/* Columna 3: Clientes y Freelancers */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Clientes y Freelancers
            </h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/projects" className="hover:text-emerald-700 transition-colors">
                  {t.nav.projects}
                </Link>
              </li>
              <li>
                <Link to="/projects/new" className="hover:text-emerald-700 transition-colors">
                  Publicar un encargo
                </Link>
              </li>
              <li>
                <Link
                  to={user && isFreelancer ? "/services/new" : "/register/freelancer"}
                  className="hover:text-emerald-700 transition-colors"
                >
                  Ofrecer mis servicios
                </Link>
              </li>
              <li>
                <Link
                  to={user ? "/profile?tab=kyc" : "/login"}
                  className="hover:text-emerald-700 transition-colors"
                >
                  Verificación de identidad
                </Link>
              </li>
              <li>
                <Link
                  to={user ? "/wallet" : "/login"}
                  className="hover:text-emerald-700 transition-colors"
                >
                  Mi Billetera
                </Link>
              </li>
            </ul>
          </div>

          {/* Columna 4: Confianza y Pagos */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Confianza y Pagos
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                <span>Pago protegido hasta tu aprobación</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                <span>Profesionales con identidad verificada</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                <span>Soporte humano ante desacuerdos</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                <span>Pagos y cobros protegidos en USDT</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Barra inferior */}
        <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} WorkIn. Todos los derechos reservados.
          </p>
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <LocaleCurrencySwitcher compact />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Pagos Protegidos · USDT
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
