import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useCategories } from "../../hooks/useCategories";
import { useLocale } from "../context/LocaleContext";

function shouldShowCategorySubnav(pathname: string): boolean {
  if (pathname === "/") return true;
  if (pathname === "/categories" || pathname.startsWith("/categories/")) return true;
  if (pathname.startsWith("/freelancers/")) return true;
  if (pathname === "/projects") return true;
  if (pathname.startsWith("/projects/") && pathname !== "/projects/new") return true;
  if (
    pathname.startsWith("/services/") &&
    pathname !== "/services/new" &&
    !pathname.endsWith("/edit") &&
    !pathname.endsWith("/order")
  ) {
    return true;
  }
  return false;
}

export function CategorySubnav() {
  const location = useLocation();
  const { categories, loading } = useCategories();
  const { t } = useLocale();

  if (!shouldShowCategorySubnav(location.pathname)) {
    return null;
  }

  const isAllActive = location.pathname === "/categories";
  const isProjectsActive = location.pathname.startsWith("/projects");

  return (
    <div className="bg-white border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Categorías del marketplace"
          className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-2"
        >
          <Link
            to="/categories"
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex-shrink-0 ${
              isAllActive
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            {t.nav.allCategories}
          </Link>

          {loading
            ? [1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-7 w-24 rounded-lg bg-slate-100 animate-pulse flex-shrink-0"
                />
              ))
            : categories.map((cat) => {
                const isActive = location.pathname === `/categories/${cat.slug}`;
                return (
                  <Link
                    key={cat.id}
                    to={`/categories/${cat.slug}`}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0 ${
                      isActive
                        ? "bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200/80"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    {cat.icon && <span aria-hidden="true">{cat.icon}</span>}
                    <span>{cat.name}</span>
                  </Link>
                );
              })}

          <div className="ml-auto pl-2 flex-shrink-0">
            <Link
              to="/projects"
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                isProjectsActive
                  ? "bg-emerald-600 text-white"
                  : "text-emerald-700 bg-emerald-50/80 hover:bg-emerald-100/80 border border-emerald-200/70"
              }`}
            >
              <span>Encargos a medida</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </nav>
      </div>
    </div>
  );
}
