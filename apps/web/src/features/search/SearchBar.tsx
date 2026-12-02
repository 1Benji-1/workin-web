import React, { useState, useEffect } from "react";
import { Button } from "@freelance/ui";

interface SearchBarProps {
  initialValue?: string;
  placeholder?: string;
  onSearch: (query: string, shouldScroll?: boolean) => void;
  className?: string;
  buttonLabel?: string;
}

export function SearchBar({
  initialValue = "",
  placeholder = "¿Qué servicio profesional estás buscando? (ej: diseño web, logo, app móvil...)",
  onSearch,
  className = "",
  buttonLabel = "Buscar",
}: SearchBarProps) {
  const [val, setVal] = useState(initialValue);

  useEffect(() => {
    setVal(initialValue);
  }, [initialValue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(val.trim(), true);
  };

  const handleClear = () => {
    setVal("");
    onSearch("", false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`w-full flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 ${className}`}
      role="search"
    >
      <div className="relative flex-1">
        <svg
          className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        <input
          type="text"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          placeholder={placeholder}
          aria-label="Buscar servicios en WorkIn"
          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition-all"
        />
        {val && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Borrar búsqueda"
            title="Borrar búsqueda"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 rounded-md cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
      <Button type="submit" variant="primary" size="md" className="shrink-0">
        {buttonLabel}
      </Button>
    </form>
  );
}
