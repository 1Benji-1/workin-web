import type { Config } from "tailwindcss";

export default {
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Obsidian & Emerald Trust — Fintech Minimalist System
        primary: "#0F172A",       // Obsidian / Slate 900
        secondary: "#334155",     // Slate 700
        accent: "#059669",        // Emerald 600 (Escrow & KYC Trust)
        surface: "#F8FAFC",       // Slate 50
        brand: {
          obsidian: "#0F172A",
          "obsidian-hover": "#1E293B",
          emerald: "#059669",
          "emerald-hover": "#047857",
          "emerald-soft": "#ECFDF5",
          indigo: "#4F46E5",
          surface: "#F8FAFC",
          card: "#FFFFFF",
          border: "#E2E8F0",
          // Alias de compatibilidad hacia atrás
          dark: "#0F172A",
          primary: "#0F172A",
          teal: "#059669",
          sage: "#10B981",
          light: "#ECFDF5",
        },
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
        futura: ["Plus Jakarta Sans", "Inter", "sans-serif"],
      },
      boxShadow: {
        "fintech-xs": "0 1px 2px 0 rgba(15, 23, 42, 0.04)",
        "fintech-sm": "0 1px 3px 0 rgba(15, 23, 42, 0.06), 0 1px 2px -1px rgba(15, 23, 42, 0.04)",
        "fintech-md": "0 4px 12px -2px rgba(15, 23, 42, 0.08), 0 2px 6px -2px rgba(15, 23, 42, 0.04)",
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.25rem",
      },
    },
  },
  plugins: [],
} satisfies Config;
