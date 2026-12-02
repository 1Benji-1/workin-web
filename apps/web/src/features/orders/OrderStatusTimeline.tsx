import React from "react";
import type { OrderStatus } from "@freelance/types";
import { getOrderStatusMeta } from "@freelance/core";
import { Badge } from "@freelance/ui";

interface OrderStatusTimelineProps {
  status: OrderStatus;
  className?: string;
}

const STEPS = [
  { label: "1. Acuerdo", description: "Alcance y precio" },
  { label: "2. Pago protegido", description: "Dinero resguardado" },
  { label: "3. En desarrollo", description: "Trabajo en curso" },
  { label: "4. Revisión", description: "Entrega recibida" },
  { label: "5. Finalizado", description: "Pago liberado" },
];

export function OrderStatusTimeline({ status, className = "" }: OrderStatusTimelineProps) {
  const meta = getOrderStatusMeta(status);
  const currentStep = meta.stepIndex;
  const isDispute = status === "en_disputa";

  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Seguimiento del Pedido
          </span>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <h3 className="text-base font-bold text-slate-900">
              {meta.label}
            </h3>
            <Badge variant={meta.badgeVariant} size="sm" dot>
              {meta.label}
            </Badge>
          </div>
        </div>

        <p className="text-xs text-slate-500 max-w-sm sm:text-right">
          {meta.description}
        </p>
      </div>

      {isDispute ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <span className="text-lg">⚖️</span>
          <span>
            <strong>Pedido en mediación:</strong> Tu pago permanece resguardado mientras el equipo de Soporte WorkIn revisa el caso.
          </span>
        </div>
      ) : (
        <div className="pt-2 pb-1">
          <div className="grid grid-cols-5 gap-2 relative">
            {STEPS.map((step, idx) => {
              const isPast = idx < currentStep;
              const isCurrent = idx === currentStep;

              return (
                <div key={step.label} className="flex flex-col items-center text-center group">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      isPast
                        ? "bg-emerald-600 text-white shadow-sm"
                        : isCurrent
                        ? "bg-slate-900 text-white ring-4 ring-slate-900/15 shadow-md"
                        : "bg-slate-100 text-slate-400 border border-slate-200"
                    }`}
                  >
                    {isPast ? "✓" : idx + 1}
                  </div>

                  <span
                    className={`text-xs font-semibold mt-2 ${
                      isCurrent
                        ? "text-slate-900"
                        : isPast
                        ? "text-slate-800"
                        : "text-slate-400"
                    }`}
                  >
                    {step.label}
                  </span>

                  <span className="text-[10px] text-slate-400 hidden sm:block mt-0.5">
                    {step.description}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="relative mt-3 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-slate-900 transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.max(10, ((currentStep + 1) / STEPS.length) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
