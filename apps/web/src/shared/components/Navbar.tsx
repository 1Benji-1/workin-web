import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLocale } from "../context/LocaleContext";
import { Button } from "@freelance/ui";
import { BrandLogo } from "./BrandLogo";
import { LocaleCurrencySwitcher } from "./LocaleCurrencySwitcher";
import { NotificationBell } from "../../features/notifications/NotificationBell";

export function Navbar() {
  const { user, roles, activeMode } = useAuth();
  const { t } = useLocale();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [searchVal, setSearchVal] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isFreelancer = roles.includes("freelancer");
  const dashboardUrl =
    activeMode === "freelancer" ? "/freelancer/dashboard" : "/client/dashboard";

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (location.pathname.startsWith("/categories")) {
      setSearchVal(searchParams.get("q") || "");
    }
  }, [location.pathname, searchParams]);

  // Ocultar en rutas que utilizan DashboardLayout o AdminLayout
  const isDashboardRoute =
    location.pathname.startsWith("/client/dashboard") ||
    location.pathname.startsWith("/freelancer/dashboard") ||
    location.pathname.startsWith("/orders") ||
    location.pathname.startsWith("/messages") ||
    location.pathname.startsWith("/notifications") ||
    location.pathname.startsWith("/profile") ||
    location.pathname.startsWith("/wallet") ||
    location.pathname.startsWith("/favorites") ||
    location.pathname.startsWith("/admin");

  if (isDashboardRoute) return null;

  const scrollToHowItWorks = () => {
    setMobileMenuOpen(false);
    const scrollTarget = () => {
      const target =
        document.getElementById("como-funciona") ||
        document.getElementById("nosotros");
      target?.scrollIntoView({ behavior: "smooth" });
    };
    if (location.pathname !== "/") {
      navigate("/");
      setTimeout(scrollTarget, 250);
    } else {
      scrollTarget();
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchVal.trim();
    setMobileMenuOpen(false);
    if (!q) {
      navigate("/categories");
      return;
    }
    navigate(`/categories?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Logo + Nav Links */}
        <div className="flex items-center gap-5 lg:gap-7 min-w-0">
          <Link to="/" className="hover:opacity-90 transition-opacity flex-shrink-0">
            <BrandLogo size="md" />
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            <Link
              to="/categories"
              className="px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100/70 transition-colors whitespace-nowrap"
            >
              {t.nav.explore}
            </Link>
            <Link
              to="/projects"
              className="px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100/70 transition-colors whitespace-nowrap"
            >
              {t.nav.projects}
            </Link>
            {(!user || !isFreelancer) && (
              <Link
                to={user ? "/profile?tab=kyc" : "/register/freelancer"}
                className="px-3 py-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800 rounded-lg hover:bg-emerald-50/80 transition-colors whitespace-nowrap"
              >
                {t.nav.becomeFreelancer}
              </Link>
            )}
            <button
              type="button"
              onClick={scrollToHowItWorks}
              className="px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100/70 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.nav.howItWorks}
            </button>
          </nav>
        </div>

        {/* Search + Switchers + Auth (Desktop) */}
        <div className="hidden lg:flex items-center gap-2.5">
          <form onSubmit={handleSearchSubmit} className="flex items-center">
            <div className="relative">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <input
                type="text"
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="w-44 xl:w-56 rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition-all"
              />
            </div>
          </form>

          <LocaleCurrencySwitcher compact />

          {user ? (
            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
              <Link
                to="/favorites"
                aria-label={t.nav.favorites}
                title={t.nav.favorites}
                className="p-2 text-slate-500 hover:text-rose-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </Link>
              <Link
                to="/messages"
                aria-label={t.nav.messages}
                title={t.nav.messages}
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </Link>
              <NotificationBell />
              <Link to={dashboardUrl} className="ml-0.5">
                <Button size="sm" variant="primary">
                  {t.nav.dashboard}
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  {t.nav.login}
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  {t.nav.register}
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="flex lg:hidden items-center gap-1.5">
          {user && <NotificationBell />}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Menú"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-4 shadow-lg">
          <form onSubmit={handleSearchSubmit}>
            <div className="relative">
              <svg
                className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none"
              />
            </div>
          </form>

          <nav className="flex flex-col gap-1">
            <Link
              to="/categories"
              className="px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t.nav.explore}
            </Link>
            <Link
              to="/projects"
              className="px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t.nav.projects}
            </Link>
            {(!user || !isFreelancer) && (
              <Link
                to={user ? "/profile?tab=kyc" : "/register/freelancer"}
                className="px-3 py-2 rounded-xl text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                onClick={() => setMobileMenuOpen(false)}
              >
                {t.nav.becomeFreelancer}
              </Link>
            )}
            {user && (
              <>
                <Link
                  to="/favorites"
                  className="px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {t.nav.favorites}
                </Link>
                <Link
                  to="/messages"
                  className="px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {t.nav.messages}
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={scrollToHowItWorks}
              className="px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 text-left cursor-pointer"
            >
              {t.nav.howItWorks}
            </button>
          </nav>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Idioma / Moneda</span>
            <LocaleCurrencySwitcher />
          </div>

          <div className="pt-2 border-t border-slate-100">
            {user ? (
              <Link to={dashboardUrl} className="block" onClick={() => setMobileMenuOpen(false)}>
                <Button size="md" variant="primary" className="w-full">
                  {t.nav.dashboard}
                </Button>
              </Link>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" size="md" className="w-full">
                    {t.nav.login}
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="primary" size="md" className="w-full">
                    {t.nav.register}
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
