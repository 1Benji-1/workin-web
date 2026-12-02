import React from "react";
import { Badge, Button } from "@freelance/ui";
import { calculateSplitFees, formatCurrency } from "@freelance/core";
import type { OrderStatus, EscrowHold, CurrencyCode } from "@freelance/types";

interface EscrowStatusBadgeProps {
  orderStatus: OrderStatus;
  currency?: CurrencyCode;
  subtotal?: number | null;
  orderPrice: number | null;
  freelancerPrice?: number | null;
  commissionAmount?: number | null;
  escrowHold?: EscrowHold | null;
  isClient: boolean;
  onOpenPaymentModal?: () => void;
}

export const EscrowStatusBadge: React.FC<EscrowStatusBadgeProps> = ({
  orderStatus,
  currency = "BOB",
  subtotal,
  orderPrice,
  freelancerPrice,
  escrowHold,
  isClient,
  onOpenPaymentModal,
}) => {
  const baseSubtotal =
    subtotal ?? freelancerPrice ?? (orderPrice ? orderPrice / 1.05 : 0);
  const split = calculateSplitFees(baseSubtotal);
  const safeTotal = orderPrice ?? split.clientTotal;
  const freelancerNet = escrowHold?.netAmount ?? split.freelancerNet;
  const totalFee = escrowHold?.platformFee ?? split.totalPlatformFee;

  if (orderStatus === "esperando_pago") {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge variant="warning" size="sm" dot>
              Pendiente de pago
            </Badge>
          </div>
          <h3 className="font-bold text-slate-900 text-sm sm:text-base">
            Confirma tu pago para iniciar ({formatCurrency(safeTotal, currency)})
          </h3>
          <p className="text-xs text-amber-950/80 leading-relaxed max-w-xl">
            {isClient
              ? `Precio del servicio ${formatCurrency(split.subtotal, currency)} + 5% Garantía de Pago Seguro (${formatCurrency(split.clientFee, currency)}). Tu pago queda resguardado en USDT hasta que apruebes la entrega.`
              : "El pedido está listo para pago. El trabajo iniciará en cuanto el cliente confirme su pago protegido."}
          </p>
        </div>

        {isClient && onOpenPaymentModal && (
          <Button variant="emerald" size="md" onClick={onOpenPaymentModal} className="shrink-0">
            🔒 Pagar de forma segura {formatCurrency(safeTotal, currency)}
          </Button>
        )}
      </div>
    );
  }

  if (orderStatus === "en_progreso") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Badge variant="emerald" size="sm" dot>
            Tu pago está seguro
          </Badge>
          <h3 className="font-bold text-slate-900 text-sm sm:text-base">
            {formatCurrency(safeTotal, currency)} resguardados por WorkIn
          </h3>
          <p className="text-xs text-emerald-950/80 leading-relaxed max-w-xl">
            {isClient
              ? `Tu dinero permanece protegido por WorkIn. Solo se acreditarán ${formatCurrency(freelancerNet, currency)} netos al profesional cuando apruebes la entrega.`
              : `El pago del cliente está confirmado y protegido. Al aprobarse tu entrega se acreditarán ${formatCurrency(freelancerNet, currency)} netos en tu Billetera WorkIn.`}
          </p>
        </div>

        <div className="bg-white border border-emerald-200 rounded-xl px-4 py-2.5 text-right shrink-0">
          <span className="text-[10px] text-slate-400 font-semibold uppercase block">
            Pago protegido
          </span>
          <span className="text-base font-extrabold text-emerald-700 tabular-money">
            {formatCurrency(safeTotal, currency)}
          </span>
        </div>
      </div>
    );
  }

  if (orderStatus === "entregado") {
    return (
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Badge variant="indigo" size="sm" dot>
            Entrega recibida — Pendiente de revisión
          </Badge>
          <h3 className="font-bold text-slate-900 text-sm sm:text-base">
            Revisa el trabajo antes de liberar el pago
          </h3>
          <p className="text-xs text-slate-700 leading-relaxed max-w-xl">
            {isClient
              ? `Revisa los archivos entregados abajo. Puedes aprobar para liberar ${formatCurrency(freelancerNet, currency)} netos al profesional o solicitar ajustes.`
              : `Entrega enviada. Al aprobarse (o tras cumplirse los 5 días), se liberarán ${formatCurrency(freelancerNet, currency)} netos a tu Billetera WorkIn.`}
          </p>
        </div>

        <div className="bg-white border border-indigo-200 rounded-xl px-4 py-2 text-right shrink-0">
          <span className="text-[10px] text-slate-400 uppercase font-semibold block">
            Neto Profesional
          </span>
          <span className="text-base font-extrabold text-indigo-700 tabular-money">
            {formatCurrency(freelancerNet, currency)}
          </span>
        </div>
      </div>
    );
  }

  if (orderStatus === "aprobado" || orderStatus === "cerrado") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Badge variant="emerald" size="sm" dot>
            Pago completado
          </Badge>
          <h3 className="font-bold text-slate-900 text-sm sm:text-base">
            Pedido finalizado
          </h3>
          <p className="text-xs text-slate-600 max-w-xl">
            El pago fue acreditado en la billetera del profesional tras tu aprobación.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-center">
            <span className="text-[10px] text-slate-400 block">Tarifa WorkIn</span>
            <span className="text-xs font-bold text-slate-700 tabular-money">
              {formatCurrency(totalFee, currency)}
            </span>
          </div>
          <div className="bg-emerald-100 border border-emerald-200 rounded-xl px-4 py-1.5 text-center">
            <span className="text-[10px] text-emerald-800 font-semibold block">
              Neto Profesional
            </span>
            <span className="text-sm font-extrabold text-emerald-800 tabular-money">
              {formatCurrency(freelancerNet, currency)}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (orderStatus === "en_disputa") {
    return (
      <div className="rounded-2xl border border-rose-300 bg-rose-50/80 p-5 space-y-1">
        <Badge variant="danger" size="sm" dot>
          Pago pausado — En mediación
        </Badge>
        <h3 className="font-bold text-rose-950 text-sm sm:text-base">
          Pago en resguardo mientras Soporte revisa el caso
        </h3>
        <p className="text-xs text-rose-900 leading-relaxed max-w-2xl">
          El equipo de Soporte WorkIn revisará la evidencia compartida por ambas partes para llegar a una resolución justa.
        </p>
      </div>
    );
  }

  return null;
};
