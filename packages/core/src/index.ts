// Lógica de negocio pura de WorkIn v3 (sin UI, sin llamadas directas a Supabase).
// Reglas financieras 5%+5%, multimoneda BOB/USD, Escrow, Hitos, Disputas, Anti-Evasión, KYC y RBAC.

import type {
  CurrencyCode,
  AppLocale,
  DisputeRefundDestination,
  KycStatus,
  ReviewerRole,
  OpenProjectStatus,
  WithdrawalStatus,
  WithdrawalMethod,
} from "@freelance/types";

// ============================================================
// Constantes Financieras y Operativas (WorkIn v3)
// ============================================================

export const CLIENT_PROTECTION_FEE_RATE = 0.05; // 5% Protección Escrow asumida por el cliente
export const CLIENT_PROTECTION_FEE_PERCENT = 5;
export const FREELANCER_SERVICE_FEE_RATE = 0.05; // 5% Comisión de servicio asumida por el freelancer
export const FREELANCER_SERVICE_FEE_PERCENT = 5;
export const TOTAL_PLATFORM_FEE_RATE = 0.1; // 10% ingreso total plataforma
export const TOTAL_PLATFORM_FEE_PERCENT = 10;

// Alias de compatibilidad hacia atrás
export const DEFAULT_PLATFORM_FEE_PERCENT = TOTAL_PLATFORM_FEE_PERCENT;
export const DEFAULT_PLATFORM_FEE_RATE = TOTAL_PLATFORM_FEE_RATE;
export const MIN_ORDER_SUBTOTAL_BOB = 20;
export const MIN_ORDER_SUBTOTAL_USD = 5;
export const MIN_FREELANCER_PRICE = MIN_ORDER_SUBTOTAL_BOB;
export const DEFAULT_USD_TO_BOB_RATE = 6.96;
export const DEFAULT_AUTO_APPROVE_DAYS = 5;
export const DEFAULT_REVIEW_REVEAL_DAYS = 7;

export function roundMoney(value: number): number {
  return Number((Number(value) || 0).toFixed(2));
}

export function getMinOrderSubtotal(currency: CurrencyCode = "BOB"): number {
  return currency === "USD" ? MIN_ORDER_SUBTOTAL_USD : MIN_ORDER_SUBTOTAL_BOB;
}

// ============================================================
// Cálculo Financiero v3: Comisión Dividida 5% Cliente + 5% Freelancer
// ============================================================

export interface SplitFeeBreakdown {
  subtotal: number;
  clientFee: number;
  freelancerFee: number;
  totalPlatformFee: number;
  clientTotal: number;
  freelancerNet: number;
  clientFeePercent: number;
  freelancerFeePercent: number;
  totalFeePercent: number;
}

export function calculateSplitFees(
  subtotal: number,
  clientFeeRate = CLIENT_PROTECTION_FEE_RATE,
  freelancerFeeRate = FREELANCER_SERVICE_FEE_RATE
): SplitFeeBreakdown {
  const safeSubtotal = Math.max(0, roundMoney(subtotal));
  const clientFee = roundMoney(safeSubtotal * clientFeeRate);
  const freelancerFee = roundMoney(safeSubtotal * freelancerFeeRate);
  const totalPlatformFee = roundMoney(clientFee + freelancerFee);
  const clientTotal = roundMoney(safeSubtotal + clientFee);
  const freelancerNet = roundMoney(safeSubtotal - freelancerFee);

  return {
    subtotal: safeSubtotal,
    clientFee,
    freelancerFee,
    totalPlatformFee,
    clientTotal,
    freelancerNet,
    clientFeePercent: roundMoney(clientFeeRate * 100),
    freelancerFeePercent: roundMoney(freelancerFeeRate * 100),
    totalFeePercent: roundMoney((clientFeeRate + freelancerFeeRate) * 100),
  };
}

/**
 * Calculadora inversa: dado lo que el freelancer quiere recibir neto,
 * devuelve qué precio (subtotal) debe publicar o cotizar.
 */
export function calculateTargetSubtotalForNet(
  desiredNet: number,
  freelancerFeeRate = FREELANCER_SERVICE_FEE_RATE
): number {
  const safeNet = Math.max(0, Number(desiredNet) || 0);
  if (freelancerFeeRate >= 1) return 0;
  return roundMoney(safeNet / (1 - freelancerFeeRate));
}

export function calculatePlatformFee(
  amount: number,
  feePercentage = TOTAL_PLATFORM_FEE_RATE
): number {
  return roundMoney(amount * feePercentage);
}

export interface EscrowBreakdown {
  total: number;
  platformFee: number;
  netAmount: number;
  feePercentage: number;
}

export function calculateEscrowBreakdown(
  amount: number,
  feePercentage = FREELANCER_SERVICE_FEE_RATE
): EscrowBreakdown {
  const numericAmount = roundMoney(amount);
  const platformFee = roundMoney(numericAmount * feePercentage);
  const netAmount = roundMoney(numericAmount - platformFee);
  return {
    total: numericAmount,
    platformFee,
    netAmount,
    feePercentage: roundMoney(feePercentage * 100),
  };
}

export interface ClientTotalCalculation {
  freelancerPrice: number;
  freelancerNet: number;
  freelancerFee: number;
  commission: number;
  total: number;
  feePercentage: number;
}

export function calculateClientTotal(
  subtotal: number,
  clientFeeRate = CLIENT_PROTECTION_FEE_RATE,
  freelancerFeeRate = FREELANCER_SERVICE_FEE_RATE
): ClientTotalCalculation {
  const split = calculateSplitFees(subtotal, clientFeeRate, freelancerFeeRate);
  return {
    freelancerPrice: split.subtotal,
    freelancerNet: split.freelancerNet,
    freelancerFee: split.freelancerFee,
    commission: split.clientFee,
    total: split.clientTotal,
    feePercentage: split.clientFeePercent,
  };
}

// ============================================================
// Multimoneda (BOB ↔ USD)
// ============================================================

export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  usdToBobRate = DEFAULT_USD_TO_BOB_RATE
): number {
  const num = Number(amount) || 0;
  if (from === to) return roundMoney(num);
  const rate = usdToBobRate > 0 ? usdToBobRate : DEFAULT_USD_TO_BOB_RATE;
  if (from === "USD" && to === "BOB") {
    return roundMoney(num * rate);
  }
  return roundMoney(num / rate);
}

export function formatCurrency(
  amount: number | string | null | undefined,
  currency: CurrencyCode = "BOB",
  locale: AppLocale = "es"
): string {
  const num = Number(amount) || 0;
  if (currency === "USD") {
    return new Intl.NumberFormat(locale === "en" ? "en-US" : "es-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  }
  return new Intl.NumberFormat("es-BO", {
    style: "currency",
    currency: "BOB",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

// ============================================================
// Máquina de Estados de Órdenes, Hitos y Auto-Aprobación
// ============================================================

export type OrderStatus =
  | "pendiente_acuerdo"
  | "acordado"
  | "esperando_pago"
  | "en_progreso"
  | "entregado"
  | "aprobado"
  | "en_disputa"
  | "cerrado";

export const ORDER_STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  pendiente_acuerdo: ["acordado", "esperando_pago", "cerrado"],
  acordado: ["esperando_pago", "cerrado"],
  esperando_pago: ["en_progreso", "cerrado"],
  en_progreso: ["entregado", "en_disputa", "cerrado"],
  entregado: ["aprobado", "en_progreso", "en_disputa"],
  aprobado: ["cerrado"],
  en_disputa: ["aprobado", "cerrado"],
  cerrado: [],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_STATUS_FLOW[from]?.includes(to) ?? false;
}

export function canFreelancerActivatePayment(
  orderStatus: OrderStatus,
  orderFreelancerId: string,
  userId: string
): boolean {
  return (
    userId === orderFreelancerId &&
    (orderStatus === "pendiente_acuerdo" || orderStatus === "acordado")
  );
}

export function canFreelancerDeliver(
  orderStatus: OrderStatus,
  orderFreelancerId: string,
  userId: string
): boolean {
  return userId === orderFreelancerId && orderStatus === "en_progreso";
}

export function canClientPayEscrow(
  orderStatus: OrderStatus,
  orderClientId: string,
  userId: string
): boolean {
  return userId === orderClientId && orderStatus === "esperando_pago";
}

export function canClientReleaseEscrow(
  orderStatus: OrderStatus,
  orderClientId: string,
  userId: string
): boolean {
  return userId === orderClientId && orderStatus === "entregado";
}

export function canClientApprove(
  orderStatus: OrderStatus,
  orderClientId: string,
  userId: string
): boolean {
  return canClientReleaseEscrow(orderStatus, orderClientId, userId);
}

export function canClientRequestRevision(
  orderStatus: OrderStatus,
  orderClientId: string,
  userId: string,
  revisionsUsed: number,
  revisionsIncluded: number
): boolean {
  return (
    userId === orderClientId &&
    orderStatus === "entregado" &&
    revisionsUsed < revisionsIncluded
  );
}

export interface AutoApproveCountdown {
  isExpired: boolean;
  daysLeft: number;
  hoursLeft: number;
  minutesLeft: number;
  label: string;
}

export function getAutoApproveCountdown(
  autoApproveAt: string | null | undefined
): AutoApproveCountdown | null {
  if (!autoApproveAt) return null;
  const targetMs = new Date(autoApproveAt).getTime();
  if (Number.isNaN(targetMs)) return null;
  const diffMs = targetMs - Date.now();
  if (diffMs <= 0) {
    return {
      isExpired: true,
      daysLeft: 0,
      hoursLeft: 0,
      minutesLeft: 0,
      label: "Plazo cumplido — listo para auto-aprobación",
    };
  }
  const totalMinutes = Math.floor(diffMs / 60000);
  const daysLeft = Math.floor(totalMinutes / (60 * 24));
  const hoursLeft = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutesLeft = totalMinutes % 60;
  const label =
    daysLeft > 0
      ? `${daysLeft}d ${hoursLeft}h restantes`
      : hoursLeft > 0
      ? `${hoursLeft}h ${minutesLeft}m restantes`
      : `${minutesLeft}m restantes`;

  return { isExpired: false, daysLeft, hoursLeft, minutesLeft, label };
}

export interface OrderStatusMeta {
  label: string;
  description: string;
  badgeVariant: "primary" | "accent" | "neutral" | "warning" | "danger";
  stepIndex: number;
}

export function getOrderStatusMeta(status: OrderStatus): OrderStatusMeta {
  switch (status) {
    case "pendiente_acuerdo":
      return {
        label: "En acuerdo",
        description: "El cliente envió su solicitud. Ambas partes están definiendo alcance y precio.",
        badgeVariant: "neutral",
        stepIndex: 0,
      };
    case "acordado":
      return {
        label: "Acordado",
        description: "Alcance confirmado. Listo para habilitar el pago protegido.",
        badgeVariant: "primary",
        stepIndex: 0,
      };
    case "esperando_pago":
      return {
        label: "Pendiente de pago",
        description: "Propuesta aceptada. Esperando el pago del cliente para iniciar el trabajo.",
        badgeVariant: "warning",
        stepIndex: 1,
      };
    case "en_progreso":
      return {
        label: "En desarrollo",
        description: "Pago asegurado por WorkIn. El profesional está trabajando en tu pedido.",
        badgeVariant: "accent",
        stepIndex: 2,
      };
    case "entregado":
      return {
        label: "Entregado",
        description: "El profesional envió la entrega. Revísala para aprobar o pedir ajustes (se aprueba automáticamente en 5 días).",
        badgeVariant: "primary",
        stepIndex: 3,
      };
    case "aprobado":
      return {
        label: "Aprobado",
        description: "Entrega aprobada y pago acreditado en la billetera del profesional.",
        badgeVariant: "accent",
        stepIndex: 4,
      };
    case "en_disputa":
      return {
        label: "En mediación",
        description: "El pago está en pausa mientras el equipo de Soporte WorkIn revisa el caso.",
        badgeVariant: "danger",
        stepIndex: 3,
      };
    case "cerrado":
      return {
        label: "Finalizado",
        description: "Pedido completado y archivado.",
        badgeVariant: "neutral",
        stepIndex: 4,
      };
  }
}

// ============================================================
// Disputas y Mediación — Doble Regla Financiera (5% + 5%)
// ============================================================

export type DisputeStatus = "open" | "under_review" | "resolved" | "cancelled";
export type DisputeDecision = "no_liberar" | "liberar_completo" | "liberar_parcial";
export type DisputeReason =
  | "cliente_no_responde"
  | "cliente_rechaza_sin_motivo"
  | "entregables_incompletos"
  | "calidad_deficiente"
  | "desacuerdo_alcance"
  | "otro";

export function canOpenDispute(
  orderStatus: OrderStatus,
  orderClientId: string,
  orderFreelancerId: string,
  userId: string
): boolean {
  const isParticipant = userId === orderClientId || userId === orderFreelancerId;
  const isEligibleStatus = orderStatus === "en_progreso" || orderStatus === "entregado";
  return isParticipant && isEligibleStatus;
}

export function canSendMessageInDispute(
  disputeStatus: DisputeStatus,
  initiatorId: string,
  respondentId: string,
  userId: string,
  isSupport = false
): boolean {
  if (disputeStatus === "resolved" || disputeStatus === "cancelled") return false;
  return isSupport || userId === initiatorId || userId === respondentId;
}

export function canResolveDispute(
  disputeStatus: DisputeStatus,
  userRoles: string[]
): boolean {
  if (disputeStatus === "resolved" || disputeStatus === "cancelled") return false;
  return userRoles.includes("soporte") || userRoles.includes("admin");
}

export function getDisputeReasonLabel(reason: DisputeReason | string): string {
  switch (reason) {
    case "cliente_no_responde":
      return "El cliente no responde tras la entrega";
    case "cliente_rechaza_sin_motivo":
      return "El cliente objeta o rechaza sin motivo justificado";
    case "entregables_incompletos":
      return "Los entregables recibidos están incompletos";
    case "calidad_deficiente":
      return "La calidad no cumple con lo acordado";
    case "desacuerdo_alcance":
      return "Desacuerdo sobre el alcance original del proyecto";
    default:
      return "Otro motivo de discrepancia";
  }
}

export function getDisputeDecisionLabel(decision: DisputeDecision | string): string {
  switch (decision) {
    case "no_liberar":
      return "No Liberar Fondos (Reembolso al Cliente)";
    case "liberar_completo":
      return "Liberar Pago Completo (100% al Freelancer)";
    case "liberar_parcial":
      return "Liberación Parcial de Fondos (División Proporcional)";
    default:
      return decision;
  }
}

export interface DisputeStatusMeta {
  label: string;
  description: string;
  badgeVariant: "primary" | "accent" | "neutral" | "warning" | "danger";
}

export function getDisputeStatusMeta(status: DisputeStatus): DisputeStatusMeta {
  switch (status) {
    case "open":
      return {
        label: "Disputa Abierta",
        description: "La disputa fue iniciada y está pendiente de revisión por Soporte.",
        badgeVariant: "danger",
      };
    case "under_review":
      return {
        label: "En Mediación",
        description: "Un mediador de soporte está analizando los argumentos y evidencias.",
        badgeVariant: "warning",
      };
    case "resolved":
      return {
        label: "Disputa Resuelta",
        description: "El veredicto final ha sido emitido y los fondos fueron liquidados.",
        badgeVariant: "accent",
      };
    case "cancelled":
      return {
        label: "Disputa Cancelada",
        description: "La disputa fue cancelada por acuerdo mutuo.",
        badgeVariant: "neutral",
      };
  }
}

export interface DisputeSplitCalculation {
  grossAmount: number;
  clientPaidTotal: number;
  freelancerPercentage: number;
  clientPercentage: number;
  freelancerGross: number;
  freelancerNet: number;
  clientRefund: number;
  platformFee: number;
  refundDestination: DisputeRefundDestination;
}

/**
 * Doble regla financiera de WorkIn v3 (5% Protección Cliente + 5% Freelancer):
 * - Reembolso total (0% freelancer) a Billetera WorkIn: devuelve 100% total (subtotal + 5% cliente), fee = 0.
 * - Reembolso total (0% freelancer) externo: devuelve 100% subtotal, WorkIn conserva 5% Protección Escrow.
 * - Liberación total (100% freelancer): freelancer recibe subtotal - 5%, WorkIn conserva 10%.
 * - División parcial (X% freelancer sobre subtotal): freelancer recibe X% menos su 5%,
 *   cliente recupera (100-X)% del subtotal, WorkIn conserva 5% protección + 5% sobre la parte del freelancer.
 */
export function calculateDisputeSplitV3(
  subtotal: number,
  clientProtectionFee: number,
  freelancerPercentage: number,
  refundDestination: DisputeRefundDestination = "wallet",
  freelancerFeeRate = FREELANCER_SERVICE_FEE_RATE
): DisputeSplitCalculation {
  const safeSub = Math.max(0, roundMoney(subtotal));
  const safeClientFee = Math.max(0, roundMoney(clientProtectionFee));
  const clientPaidTotal = roundMoney(safeSub + safeClientFee);
  const safePct = Math.max(0, Math.min(100, Number(freelancerPercentage) || 0));
  const clientPct = roundMoney(100 - safePct);

  if (safePct === 0) {
    if (refundDestination === "wallet") {
      return {
        grossAmount: safeSub,
        clientPaidTotal,
        freelancerPercentage: 0,
        clientPercentage: 100,
        freelancerGross: 0,
        freelancerNet: 0,
        clientRefund: clientPaidTotal,
        platformFee: 0,
        refundDestination,
      };
    }
    return {
      grossAmount: safeSub,
      clientPaidTotal,
      freelancerPercentage: 0,
      clientPercentage: 100,
      freelancerGross: 0,
      freelancerNet: 0,
      clientRefund: safeSub,
      platformFee: safeClientFee,
      refundDestination,
    };
  }

  const freelancerGross = roundMoney((safeSub * safePct) / 100);
  const freelancerFeePart = roundMoney(freelancerGross * freelancerFeeRate);
  const freelancerNet = roundMoney(freelancerGross - freelancerFeePart);
  const clientRefund = roundMoney(safeSub - freelancerGross);
  const platformFee = roundMoney(safeClientFee + freelancerFeePart);

  return {
    grossAmount: safeSub,
    clientPaidTotal,
    freelancerPercentage: safePct,
    clientPercentage: clientPct,
    freelancerGross,
    freelancerNet,
    clientRefund,
    platformFee,
    refundDestination,
  };
}

/**
 * Wrapper compatible para llamadas existentes con (subtotal, pct)
 */
export function calculateDisputeSplit(
  subtotal: number,
  freelancerPercentage: number,
  refundDestination: DisputeRefundDestination = "wallet"
): DisputeSplitCalculation {
  const clientFee = roundMoney(Math.max(0, subtotal) * CLIENT_PROTECTION_FEE_RATE);
  return calculateDisputeSplitV3(subtotal, clientFee, freelancerPercentage, refundDestination);
}

// ============================================================
// Reputación y Reseñas Bilaterales
// ============================================================

export function canLeaveReview(
  orderStatus: OrderStatus,
  orderClientId: string,
  userId: string,
  hasExistingReview = false
): boolean {
  if (hasExistingReview) return false;
  const isClient = userId === orderClientId;
  const isOrderCompleted = orderStatus === "aprobado" || orderStatus === "cerrado";
  return isClient && isOrderCompleted;
}

export function canLeaveBilateralReview(
  orderStatus: OrderStatus,
  orderClientId: string,
  orderFreelancerId: string,
  userId: string,
  existingReviewerRoles: ReviewerRole[] = []
): { canReview: boolean; role: ReviewerRole | null } {
  const isCompleted = orderStatus === "aprobado" || orderStatus === "cerrado";
  if (!isCompleted) return { canReview: false, role: null };

  if (userId === orderClientId && !existingReviewerRoles.includes("client")) {
    return { canReview: true, role: "client" };
  }
  if (userId === orderFreelancerId && !existingReviewerRoles.includes("freelancer")) {
    return { canReview: true, role: "freelancer" };
  }
  return { canReview: false, role: null };
}

export function canReplyToReview(
  freelancerId: string,
  userId: string,
  hasReply = false
): boolean {
  return userId === freelancerId && !hasReply;
}

export function validateReviewInput(
  rating: number,
  comment: string
): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!rating || rating < 1 || rating > 5 || !Number.isInteger(rating)) {
    errors.push("La calificación debe ser un número entero entre 1 y 5 estrellas.");
  }
  const trimmedComment = (comment || "").trim();
  if (trimmedComment.length < 5) {
    errors.push("El comentario de la reseña debe contener al menos 5 caracteres.");
  }
  if (trimmedComment.length > 2000) {
    errors.push("El comentario no debe exceder los 2000 caracteres.");
  }
  return { isValid: errors.length === 0, errors };
}

export function getRatingLabel(rating: number): string {
  switch (Math.round(rating)) {
    case 5:
      return "Excelente";
    case 4:
      return "Muy bueno";
    case 3:
      return "Bueno";
    case 2:
      return "Regular";
    case 1:
      return "Deficiente";
    default:
      return "Sin calificar";
  }
}

export interface RatingBreakdown {
  average: number;
  count: number;
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
  percentages: Record<1 | 2 | 3 | 4 | 5, number>;
}

export function calculateAverageRating(ratings: number[]): RatingBreakdown {
  const breakdown: Record<1 | 2 | 3 | 4 | 5, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  if (!ratings || ratings.length === 0) {
    return {
      average: 0,
      count: 0,
      breakdown,
      percentages: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    };
  }

  let sum = 0;
  for (const r of ratings) {
    const rounded = Math.min(5, Math.max(1, Math.round(r))) as 1 | 2 | 3 | 4 | 5;
    breakdown[rounded] = (breakdown[rounded] || 0) + 1;
    sum += r;
  }

  const count = ratings.length;
  const average = roundMoney(sum / count);
  const percentages: Record<1 | 2 | 3 | 4 | 5, number> = {
    5: Math.round((breakdown[5] / count) * 100),
    4: Math.round((breakdown[4] / count) * 100),
    3: Math.round((breakdown[3] / count) * 100),
    2: Math.round((breakdown[2] / count) * 100),
    1: Math.round((breakdown[1] / count) * 100),
  };

  return { average, count, breakdown, percentages };
}

// ============================================================
// Mensajería, Chat y Filtro Anti-Evasión Pre-Escrow
// ============================================================

export function canSendMessage(
  userId: string,
  clientId: string,
  freelancerId: string,
  isSupportOrAdmin = false
): boolean {
  if (isSupportOrAdmin) return true;
  return userId === clientId || userId === freelancerId;
}

export function validateMessageInput(content: string): { isValid: boolean; error?: string } {
  const trimmed = (content || "").trim();
  if (!trimmed || trimmed.length === 0) {
    return { isValid: false, error: "El mensaje no puede estar vacío." };
  }
  if (trimmed.length > 4000) {
    return { isValid: false, error: "El mensaje no puede exceder los 4000 caracteres." };
  }
  return { isValid: true };
}

export interface EvasionDetectionResult {
  hasViolation: boolean;
  reasons: Array<"email" | "phone" | "messaging_app" | "bank_or_payment">;
  sanitizedText: string;
}

const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{4}\b|\b[67]\d{7}\b/g;
const MESSAGING_APP_REGEX =
  /\b(?:whatsapp|wsp|wasap|wa\.me|telegram|t\.me|signal|instagram\.com|ig:|fb\.com|facebook\.com|skype|zoom\.us)\b/gi;
const EXTERNAL_PAYMENT_REGEX =
  /\b(?:cuenta\s+bancaria|nro\.?\s*de\s*cuenta|número\s+de\s+cuenta|tigo\s*money|binance\s*pay|paypal\.me|te\s+paso\s+(?:mi\s+)?qr|pagame\s+por\s+fuera|p[aá]game\s+directo)\b/gi;

/**
 * Analiza un mensaje enviado ANTES de que exista un Escrow activo y enmascara
 * intentos de compartir datos de contacto o cobro por fuera de WorkIn.
 */
export function detectAndSanitizeEvasion(content: string): EvasionDetectionResult {
  const reasons: EvasionDetectionResult["reasons"] = [];
  let sanitized = content;

  if (EMAIL_REGEX.test(content)) {
    reasons.push("email");
    sanitized = sanitized.replace(EMAIL_REGEX, "[correo oculto hasta confirmar el pedido]");
  }
  if (MESSAGING_APP_REGEX.test(content)) {
    reasons.push("messaging_app");
    sanitized = sanitized.replace(MESSAGING_APP_REGEX, "[contacto externo oculto por seguridad]");
  }
  if (EXTERNAL_PAYMENT_REGEX.test(content)) {
    reasons.push("bank_or_payment");
    sanitized = sanitized.replace(EXTERNAL_PAYMENT_REGEX, "[pago externo no permitido — usa Pago Protegido]");
  }
  if (PHONE_REGEX.test(sanitized)) {
    reasons.push("phone");
    sanitized = sanitized.replace(PHONE_REGEX, "[teléfono oculto hasta confirmar el pedido]");
  }

  return {
    hasViolation: reasons.length > 0,
    reasons,
    sanitizedText: sanitized,
  };
}

export function formatMessageDate(isoDate: string): string {
  try {
    const date = new Date(isoDate);
    const now = new Date();

    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday =
      date.getDate() === yesterday.getDate() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getFullYear() === yesterday.getFullYear();

    const timeStr = date.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    });

    if (isToday) return timeStr;
    if (isYesterday) return `Ayer, ${timeStr}`;

    return `${date.toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "short",
    })} ${timeStr}`;
  } catch {
    return isoDate;
  }
}

export function sortConversationsByRecent<
  T extends { lastMessageAt?: string | null; createdAt?: string }
>(conversations: T[]): T[] {
  return [...conversations].sort((a, b) => {
    const dateA = new Date(a.lastMessageAt || a.createdAt || 0).getTime();
    const dateB = new Date(b.lastMessageAt || b.createdAt || 0).getTime();
    return dateB - dateA;
  });
}

// ============================================================
// Notificaciones
// ============================================================

export function formatNotificationTime(isoDate: string): string {
  try {
    const date = new Date(isoDate);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSec < 60) return "Hace un momento";
    if (diffMin < 60) return `Hace ${diffMin} min`;
    if (diffHours < 24) return `Hace ${diffHours} h`;
    if (diffDays === 1) {
      const timeStr = date.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
      return `Ayer, ${timeStr}`;
    }
    if (diffDays < 7) return `Hace ${diffDays} días`;

    return date.toLocaleDateString("es-ES", { day: "2-digit", month: "short" });
  } catch {
    return isoDate;
  }
}

export function getNotificationActionUrl(
  _type: string,
  data?: Record<string, unknown>
): string {
  if (data?.order_id || data?.orderId) {
    return `/orders/${String(data.order_id || data.orderId)}`;
  }
  if (data?.conversation_id || data?.conversationId) {
    return `/messages/${String(data.conversation_id || data.conversationId)}`;
  }
  if (data?.url && typeof data.url === "string") {
    // Evitar rutas /disputes/:id huérfanas
    if (data.url.startsWith("/disputes/")) return "/disputes";
    return data.url;
  }
  if (data?.dispute_id || data?.disputeId) {
    return "/disputes";
  }
  return "/notifications";
}

export interface NotificationVisualConfig {
  icon: string;
  bgClass: string;
  textClass: string;
  label: string;
}

export function getNotificationVisualConfig(type: string): NotificationVisualConfig {
  switch (type) {
    case "order_escrow_funded":
      return {
        icon: "💰",
        bgClass: "bg-emerald-50 border-emerald-200",
        textClass: "text-emerald-700",
        label: "Pago confirmado",
      };
    case "order_delivered":
      return {
        icon: "📦",
        bgClass: "bg-blue-50 border-blue-200",
        textClass: "text-blue-700",
        label: "Entrega de Trabajo",
      };
    case "order_approved":
      return {
        icon: "🎉",
        bgClass: "bg-amber-50 border-amber-200",
        textClass: "text-amber-700",
        label: "Orden Aprobada",
      };
    case "order_status":
      return {
        icon: "📋",
        bgClass: "bg-purple-50 border-purple-200",
        textClass: "text-purple-700",
        label: "Estado de Orden",
      };
    case "dispute_opened":
    case "dispute_resolved":
    case "dispute_update":
      return {
        icon: "⚠️",
        bgClass: "bg-rose-50 border-rose-200",
        textClass: "text-rose-700",
        label: "Disputa / Mediación",
      };
    case "new_message":
      return {
        icon: "💬",
        bgClass: "bg-indigo-50 border-indigo-200",
        textClass: "text-indigo-700",
        label: "Mensaje",
      };
    default:
      return {
        icon: "🔔",
        bgClass: "bg-slate-50 border-slate-200",
        textClass: "text-slate-700",
        label: "Notificación",
      };
  }
}

export function filterUnreadNotifications<T extends { isRead: boolean }>(
  notifications: T[]
): T[] {
  return notifications.filter((n) => !n.isRead);
}

export function countUnreadNotifications<T extends { isRead: boolean }>(
  notifications: T[]
): number {
  return notifications.filter((n) => !n.isRead).length;
}

// ============================================================
// Permisos RBAC y KYC (Soporte vs SuperAdmin vs Freelancer)
// ============================================================

export function hasSupportAccess(roles?: string[] | null): boolean {
  if (!roles || !Array.isArray(roles)) return false;
  return roles.includes("admin") || roles.includes("soporte");
}

export function hasAdminAccess(roles?: string[] | null): boolean {
  if (!roles || !Array.isArray(roles)) return false;
  return roles.includes("admin");
}

export function canPublishServices(
  roles?: string[] | null,
  kycStatus?: KycStatus | null,
  isSuspended = false
): boolean {
  if (isSuspended) return false;
  return Boolean(roles?.includes("freelancer")) && kycStatus === "approved";
}

export function canSubmitProjectProposal(
  roles?: string[] | null,
  kycStatus?: KycStatus | null,
  isSuspended = false
): boolean {
  return canPublishServices(roles, kycStatus, isSuspended);
}

export function canApproveKyc(roles?: string[] | null): boolean {
  return hasSupportAccess(roles);
}

export function canModerateContent(roles?: string[] | null): boolean {
  return hasSupportAccess(roles);
}

export function canProcessWithdrawals(roles?: string[] | null): boolean {
  return hasAdminAccess(roles);
}

export function canManagePlatformSettings(roles?: string[] | null): boolean {
  return hasAdminAccess(roles);
}

// ============================================================
// Etiquetas Legibles de Estados (Cero Enums Crudos en UI)
// ============================================================

export function getOpenProjectStatusLabel(status: OpenProjectStatus | string): string {
  switch (status) {
    case "open":
      return "Abierto";
    case "in_progress":
      return "En curso";
    case "closed":
      return "Cerrado";
    case "cancelled":
      return "Cancelado";
    case "moderated_hidden":
      return "Oculto por moderación";
    default:
      return status;
  }
}

export function getWithdrawalStatusLabel(status: WithdrawalStatus | string): string {
  switch (status) {
    case "pending":
      return "En proceso";
    case "approved":
      return "Aprobado";
    case "completed":
      return "Completado";
    case "rejected":
      return "Rechazado";
    default:
      return status;
  }
}

export function getWithdrawalMethodLabel(method: WithdrawalMethod | string): string {
  switch (method) {
    case "solana_usdc":
      return "Billetera USDT (Red Solana)";
    case "banco_bolivia":
      return "Transferencia bancaria (histórico)";
    case "qr_simple":
      return "QR Simple (histórico)";
    default:
      return method;
  }
}

export function getServiceTierLabel(tier: "basico" | "estandar" | "premium" | string): string {
  switch (tier) {
    case "basico":
      return "Básico";
    case "estandar":
      return "Estándar";
    case "premium":
      return "Premium";
    default:
      return tier;
  }
}
