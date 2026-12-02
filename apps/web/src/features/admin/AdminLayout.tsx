import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../shared/context/AuthContext";
import { useLocale } from "../../shared/context/LocaleContext";
import { BrandLogo } from "../../shared/components/BrandLogo";
import { LocaleCurrencySwitcher } from "../../shared/components/LocaleCurrencySwitcher";
import { NotificationBell } from "../notifications/NotificationBell";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const location = useLocation();
  const { roles, profile } = useAuth();
  const { t } = useLocale();
  const isAdmin = roles.includes("admin");

  const navItems = [
    { path: "/admin", label: t.admin.metrics, exact: true },
    { path: "/admin/kyc", label: "Verificación de identidad", exact: false },
    { path: "/admin/disputes", label: t.admin.disputes, exact: false },
    { path: "/admin/moderation", label: "Moderación", exact: false },
    { path: "/admin/payments", label: "Pagos Protegidos y Retiros", exact: false },
    ...(isAdmin
      ? [
          { path: "/admin/users", label: t.admin.users, exact: false },
          { path: "/admin/settings", label: "Configuración", exact: false },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="sticky top-0 z-30 bg-slate-950 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link to="/admin" className="flex-shrink-0">
              <BrandLogo inverted size="sm" />
            </Link>
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              {isAdmin ? "SuperAdmin" : "Soporte"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:block">
              <LocaleCurrencySwitcher compact />
            </div>
            <NotificationBell />
            <Link
              to="/"
              className="text-xs font-semibold text-slate-300 hover:text-white px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 transition-colors"
            >
              {t.admin.backToApp}
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                {t.admin.badge}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-0.5">
                {t.admin.title}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {isAdmin
                  ? "Control total: verificación de identidad, disputas, retiros, usuarios, roles y configuración global."
                  : "Panel de Soporte: verificación de identidad, mediación de disputas, moderación y auditoría de lectura."}
              </p>
            </div>

            <div className="flex items-center gap-3 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/80 self-start sm:self-center">
              <div className="w-8 h-8 rounded-lg bg-slate-900 text-emerald-400 flex items-center justify-center font-bold text-xs">
                {profile?.fullName?.[0]?.toUpperCase() || "A"}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 leading-none">
                  {profile?.fullName || "Operador"}
                </p>
                <div className="flex items-center gap-1 mt-1">
                  {isAdmin && (
                    <span className="text-[10px] bg-slate-900 text-white font-semibold px-1.5 py-0.5 rounded">
                      SuperAdmin
                    </span>
                  )}
                  {roles.includes("soporte") && (
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold px-1.5 py-0.5 rounded">
                      Soporte
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <nav className="flex items-center gap-1.5 mt-5 pt-4 border-t border-slate-100 overflow-x-auto">
            {navItems.map((item) => {
              const isActive = item.exact
                ? location.pathname === item.path
                : location.pathname.startsWith(item.path);

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                    isActive
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div>{children}</div>
      </div>
    </div>
  );
}
