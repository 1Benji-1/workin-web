import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLocale } from "../context/LocaleContext";
import { BrandLogo } from "./BrandLogo";
import { LocaleCurrencySwitcher } from "./LocaleCurrencySwitcher";
import { NotificationBell } from "../../features/notifications/NotificationBell";

interface DashboardLayoutProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}

export function DashboardLayout({
  title = "Dashboard",
  subtitle,
  children,
  actions,
}: DashboardLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, roles, activeMode, isKycApproved, switchActiveMode, logout } = useAuth();
  const { t } = useLocale();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [switchingMode, setSwitchingMode] = useState(false);

  const isFreelancer = activeMode === "freelancer";
  const isAdminOrSupport = roles.includes("admin") || roles.includes("soporte");

  const handleModeSwitch = async (target: "cliente" | "freelancer") => {
    if (target === activeMode || switchingMode) return;
    setSwitchingMode(true);
    const { error } = await switchActiveMode(target);
    setSwitchingMode(false);
    setMobileSidebarOpen(false);
    if (!error) {
      navigate(target === "freelancer" ? "/freelancer/dashboard" : "/client/dashboard");
    }
  };

  const navigationItems = [
    {
      label: t.sidebar.overview,
      path: isFreelancer ? "/freelancer/dashboard" : "/client/dashboard",
      icon: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
        </svg>
      ),
      exact: true,
    },
    {
      label: t.sidebar.orders,
      path: "/orders",
      icon: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      ),
      exact: false,
    },
    {
      label: t.sidebar.projects,
      path: "/projects",
      icon: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
      exact: false,
    },
    {
      label: t.sidebar.favorites,
      path: "/favorites",
      icon: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      ),
      exact: false,
    },
    {
      label: t.sidebar.wallet,
      path: "/wallet",
      icon: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
        </svg>
      ),
      exact: false,
    },
    {
      label: t.sidebar.messages,
      path: "/messages",
      icon: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      ),
      exact: false,
    },
    {
      label: t.sidebar.notifications,
      path: "/notifications",
      icon: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
      ),
      exact: false,
    },
    {
      label: t.sidebar.profile,
      path: "/profile",
      icon: (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      ),
      exact: false,
    },
    ...(isAdminOrSupport
      ? [
          {
            label: t.sidebar.admin,
            path: "/admin",
            icon: (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            ),
            exact: false,
          },
        ]
      : []),
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex w-full relative">
      {/* Sidebar Obsidian Fintech */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-950 text-slate-200 flex flex-col justify-between border-r border-slate-800/80 transition-transform duration-200 lg:translate-x-0 ${
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col min-h-0 overflow-y-auto">
          {/* Header Sidebar */}
          <div className="h-16 flex items-center justify-between px-5 border-b border-slate-800/80">
            <Link to="/" onClick={() => setMobileSidebarOpen(false)}>
              <BrandLogo inverted size="sm" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 lg:hidden cursor-pointer"
              aria-label="Cerrar menú"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Switcher de Modo en 1 clic: Cliente ↔ Freelancer */}
          <div className="px-4 pt-4 space-y-2">
            <div className="grid grid-cols-2 rounded-xl bg-slate-900 border border-slate-800 p-1 gap-1">
              <button
                type="button"
                disabled={switchingMode}
                onClick={() => handleModeSwitch("cliente")}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  !isFreelancer
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {t.sidebar.clientMode.replace("Modo ", "").replace(" Mode", "")}
              </button>
              <button
                type="button"
                disabled={switchingMode}
                onClick={() => handleModeSwitch("freelancer")}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  isFreelancer
                    ? "bg-emerald-500 text-slate-950 shadow-xs"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {t.sidebar.freelancerMode.replace("Modo ", "").replace(" Mode", "")}
              </button>
            </div>

            {isFreelancer && (
              <Link
                to="/profile?tab=kyc"
                onClick={() => setMobileSidebarOpen(false)}
                className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                  isKycApproved
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                    : "bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/15"
                }`}
              >
                <span>{isKycApproved ? `✓ ${t.common.verified}` : profile?.kycStatus === "pending" ? `⏳ ${t.common.kycPending}` : `⚠️ ${t.common.kycRequired}`}</span>
                {!isKycApproved && <span>→</span>}
              </Link>
            )}
          </div>

          {/* Menú Principal */}
          <nav className="p-3 space-y-1 mt-1">
            {navigationItems.map((item) => {
              const isActive = item.exact
                ? location.pathname === item.path
                : location.pathname.startsWith(item.path);

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-white/10 text-white shadow-2xs"
                      : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
                  }`}
                >
                  <span className={isActive ? "text-emerald-400" : "text-slate-500"}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}

            <div className="pt-3 mt-3 border-t border-slate-800/80">
              <Link
                to="/"
                onClick={() => setMobileSidebarOpen(false)}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:bg-white/5 hover:text-slate-100 transition-all"
              >
                <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <span>{t.sidebar.marketplace}</span>
              </Link>
            </div>
          </nav>
        </div>

        {/* Footer Sidebar */}
        <div className="p-3 border-t border-slate-800/80 space-y-2">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 transition-all text-left cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span>{t.sidebar.logout}</span>
          </button>
        </div>
      </aside>

      {/* Backdrop móvil */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Área Principal */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0 w-full">
        {/* Header Blanco Limpio */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 border-b border-slate-200/80">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="p-2 -ml-1.5 text-slate-600 hover:text-slate-900 lg:hidden rounded-lg hover:bg-slate-100 flex-shrink-0 cursor-pointer"
              aria-label="Abrir menú"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-500 hidden md:block truncate max-w-md xl:max-w-xl">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <div className="hidden sm:block">
              <LocaleCurrencySwitcher compact />
            </div>

            <NotificationBell />

            <Link
              to="/profile"
              className="flex items-center gap-2 p-1 pr-2.5 rounded-full bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition-colors"
            >
              {profile?.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.fullName || "User"}
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                  {(profile?.fullName || user?.email || "U")[0].toUpperCase()}
                </div>
              )}
              <div className="hidden sm:block text-left">
                <span className="text-xs font-semibold text-slate-900 block leading-tight max-w-[110px] truncate">
                  {profile?.fullName || "Mi Cuenta"}
                </span>
                <span className="text-[10px] text-emerald-600 font-semibold block leading-tight capitalize">
                  {activeMode}
                </span>
              </div>
            </Link>
          </div>
        </header>

        {/* Contenido */}
        <main className="flex-1 p-4 pb-20 sm:p-6 sm:pb-20 lg:p-8 max-w-7xl w-full mx-auto space-y-6 min-w-0">
          {actions && (
            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 w-full">
              {actions}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
