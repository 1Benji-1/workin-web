// Se regenera con: supabase gen types typescript --local > src/database.types.ts
export type { Database, Json, Tables, TablesInsert, TablesUpdate } from "./database.types";

export type Role = "cliente" | "freelancer" | "admin" | "soporte";
export type CurrencyCode = "BOB" | "USD";
export type AppLocale = "es" | "en";
export type AvailabilityStatus = "available" | "busy" | "unavailable";
export type KycStatus = "not_submitted" | "pending" | "approved" | "rejected";
export type KycDocumentType = "ci" | "pasaporte" | "credencial_universitaria";
export type PaymentProviderType = "qr_bolivia" | "stripe_card" | "solana_usdc" | "wallet_balance";
export type PaymentMode = "single" | "milestones";
export type DisputeRefundDestination = "wallet" | "external";
export type WithdrawalMethod = "banco_bolivia" | "qr_simple" | "solana_usdc";
export type WithdrawalStatus = "pending" | "approved" | "completed" | "rejected";

export interface PlatformSettings {
  id: string;
  usdToBobRate: number;
  clientFeeRate: number;
  freelancerFeeRate: number;
  autoApproveDays: number;
  reviewRevealDays: number;
  minOrderBob: number;
  minOrderUsd: number;
  updatedBy?: string | null;
  updatedAt: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  description: string;
  projectUrl?: string;
  imageUrl?: string;
}

export interface UserProfile {
  id: string;
  fullName: string | null;
  avatarUrl: string | null;
  phone: string | null;
  phoneVerified: boolean;
  headline: string | null;
  bio: string | null;
  hourlyRate: number | null;
  skills: string[];
  portfolio: PortfolioItem[];
  roles: Role[];
  ratingAvg?: number;
  reviewsCount?: number;
  // Campos v3
  country?: string;
  city?: string | null;
  languages?: string[];
  education?: string | null;
  availability?: AvailabilityStatus;
  responseTimeHours?: number;
  kycStatus?: KycStatus;
  isVerified?: boolean;
  isSuspended?: boolean;
  clientRatingAvg?: number;
  clientReviewsCount?: number;
  preferredLanguage?: AppLocale;
  preferredCurrency?: CurrencyCode;
  solanaWalletAddress?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicFreelancerProfile {
  id: string;
  fullName: string | null;
  avatarUrl: string | null;
  headline: string | null;
  bio: string | null;
  hourlyRate: number | null;
  skills: string[];
  portfolio: PortfolioItem[];
  country: string;
  city: string | null;
  languages: string[];
  education: string | null;
  availability: AvailabilityStatus;
  responseTimeHours: number;
  kycStatus: KycStatus;
  isVerified: boolean;
  ratingAvg: number;
  reviewsCount: number;
  clientRatingAvg: number;
  clientReviewsCount: number;
  createdAt: string;
}

export interface FreelancerVerification {
  id: string;
  userId: string;
  documentType: KycDocumentType;
  documentNumber: string;
  country: string;
  city: string;
  universityOrInstitution: string | null;
  documentFrontUrl: string;
  documentBackUrl: string | null;
  selfieUrl: string | null;
  status: "pending" | "approved" | "rejected";
  reviewerId: string | null;
  rejectionReason: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
    headline: string | null;
    languages?: string[];
  } | null;
}

export interface SubmitKycPayload {
  documentType: KycDocumentType;
  documentNumber: string;
  country: string;
  city: string;
  documentFrontUrl: string;
  documentBackUrl?: string | null;
  selfieUrl?: string | null;
  universityOrInstitution?: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  createdAt: string;
}

export interface ServicePackage {
  id: string;
  serviceId: string;
  tier: "basico" | "estandar" | "premium";
  title: string;
  description: string;
  price: number;
  deliveryDays: number;
  revisions: number;
}

export interface Service {
  id: string;
  freelancerId: string;
  categoryId: string;
  title: string;
  description: string;
  price: number;
  currency?: CurrencyCode;
  deliveryDays: number;
  coverImage: string | null;
  status: "active" | "paused" | "draft";
  isModeratedHidden?: boolean;
  moderationReason?: string | null;
  allowCustomProposals?: boolean;
  rating: number;
  reviewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceWithFreelancer extends Service {
  freelancer: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
    headline: string | null;
    skills: string[];
    country?: string;
    city?: string | null;
    languages?: string[];
    isVerified?: boolean;
  };
  category: {
    id: string;
    name: string;
    slug: string;
    icon: string | null;
  };
  packages?: ServicePackage[];
}

export interface ServiceFilterParams {
  searchQuery?: string;
  categorySlug?: string;
  minPrice?: number;
  maxPrice?: number;
  currency?: CurrencyCode;
  maxDeliveryDays?: number;
  minRating?: number;
  language?: string;
  sortBy?: "recent" | "rating" | "price_asc" | "price_desc";
  freelancerId?: string;
  page?: number;
  pageSize?: number;
  excludeServiceId?: string;
}

// ============================================================
// Proyectos Abiertos (Marketplace Híbrido v3) y Favoritos
// ============================================================

export type OpenProjectStatus =
  | "open"
  | "in_progress"
  | "closed"
  | "cancelled"
  | "moderated_hidden";

export type ProposalStatus = "pending" | "accepted" | "rejected" | "withdrawn";

export interface MilestonePlanInput {
  title: string;
  description?: string;
  subtotal: number;
  deliveryDays: number;
}

export interface OpenProject {
  id: string;
  clientId: string;
  categoryId: string;
  title: string;
  description: string;
  budgetMin: number | null;
  budgetMax: number | null;
  currency: CurrencyCode;
  deliveryDays: number;
  preferredLanguage: string;
  attachments: MessageAttachment[];
  status: OpenProjectStatus;
  moderationReason?: string | null;
  acceptedProposalId?: string | null;
  createdAt: string;
  updatedAt: string;
  client?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
    country?: string;
    clientRatingAvg?: number;
    clientReviewsCount?: number;
  } | null;
  category?: {
    id: string;
    name: string;
    slug: string;
    icon: string | null;
  } | null;
  proposalsCount?: number;
}

export interface ProjectProposal {
  id: string;
  projectId: string;
  freelancerId: string;
  coverLetter: string;
  proposedPrice: number;
  currency: CurrencyCode;
  deliveryDays: number;
  revisionsIncluded: number;
  paymentMode: PaymentMode;
  milestonesPlan: MilestonePlanInput[];
  status: ProposalStatus;
  createdAt: string;
  updatedAt: string;
  freelancer?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
    headline: string | null;
    ratingAvg?: number;
    reviewsCount?: number;
    isVerified?: boolean;
    country?: string;
    city?: string | null;
  } | null;
}

export interface FavoriteItem {
  id: string;
  userId: string;
  serviceId: string | null;
  freelancerId: string | null;
  createdAt: string;
}

// ============================================================
// Órdenes, Hitos, Entregas y Propuestas Formales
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

export type MilestoneStatus =
  | "pendiente"
  | "esperando_pago"
  | "en_progreso"
  | "entregado"
  | "aprobado"
  | "en_disputa"
  | "reembolsado"
  | "cancelado";

export interface OrderRequirement {
  id: string;
  orderId: string;
  description: string;
  isCompleted: boolean;
  createdAt: string;
}

export interface OrderMilestone {
  id: string;
  orderId: string;
  position: number;
  title: string;
  description: string | null;
  subtotal: number;
  clientFee: number;
  freelancerFee: number;
  totalCharged: number;
  freelancerNet: number;
  currency: CurrencyCode;
  deliveryDays: number;
  status: MilestoneStatus;
  deliveredAt: string | null;
  autoApproveAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderDelivery {
  id: string;
  orderId: string;
  milestoneId: string | null;
  senderId: string;
  notes: string;
  attachments: MessageAttachment[];
  externalLinks: string[];
  status: "submitted" | "approved" | "changes_requested";
  revisionFeedback: string | null;
  createdAt: string;
}

export interface ChatProposal {
  id: string;
  conversationId: string;
  messageId: string | null;
  senderId: string;
  clientId: string;
  freelancerId: string;
  serviceId: string | null;
  title: string;
  description: string;
  currency: CurrencyCode;
  subtotal: number;
  deliveryDays: number;
  revisionsIncluded: number;
  paymentMode: PaymentMode;
  deliverables: string[];
  milestones: MilestonePlanInput[];
  status: "pending" | "accepted" | "rejected" | "expired" | "withdrawn";
  resultingOrderId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderStatusHistory {
  id: string;
  orderId: string;
  previousStatus: string | null;
  newStatus: string;
  changedBy: string;
  comment: string | null;
  createdAt: string;
  changer?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
  } | null;
}

export interface Order {
  id: string;
  clientId: string;
  freelancerId: string;
  serviceId: string | null;
  packageId: string | null;
  projectId?: string | null;
  proposalId?: string | null;
  title: string;
  description: string;
  currency?: CurrencyCode;
  subtotal?: number | null;
  clientFee?: number | null;
  freelancerFee?: number | null;
  price: number | null;
  freelancerPrice?: number | null;
  commissionAmount?: number | null;
  exchangeRateSnapshot?: number;
  paymentMode?: PaymentMode;
  revisionsIncluded?: number;
  revisionsUsed?: number;
  autoApproveAt?: string | null;
  cancelRequestedBy?: string | null;
  cancelReason?: string | null;
  deliveryDays: number;
  status: OrderStatus;
  agreedAt: string | null;
  paymentActivatedAt: string | null;
  deliveryDueDate: string | null;
  deliveredAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderWithDetails extends Order {
  client: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
  };
  freelancer: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
    headline: string | null;
  };
  service?: {
    id: string;
    title: string;
    coverImage: string | null;
    category?: {
      name: string;
      icon: string | null;
    } | null;
  } | null;
  requirements: OrderRequirement[];
  milestones?: OrderMilestone[];
  deliveries?: OrderDelivery[];
  statusHistory: OrderStatusHistory[];
  escrowHold?: EscrowHold | null;
  payment?: Payment | null;
  dispute?: Dispute | null;
}

export interface CreateOrderPayload {
  clientId: string;
  freelancerId: string;
  serviceId?: string;
  packageId?: string;
  title: string;
  description: string;
  currency?: CurrencyCode;
  subtotal?: number | null;
  price?: number | null;
  deliveryDays: number;
  revisionsIncluded?: number;
  requirements?: string[];
  directCheckout?: boolean;
}

// ============================================================
// Pagos, Escrow y Billetera Interna (v3)
// ============================================================

export type PaymentStatus =
  | "pending"
  | "held_in_escrow"
  | "released"
  | "partially_refunded"
  | "refunded"
  | "failed";

export type EscrowStatus =
  | "held"
  | "released"
  | "partially_released"
  | "refunded";

export type PayoutStatus = "pending" | "completed" | "failed";

export interface Payment {
  id: string;
  orderId: string;
  milestoneId?: string | null;
  clientId: string;
  amount: number;
  currency: CurrencyCode | string;
  status: PaymentStatus;
  paymentProvider: string;
  providerTransactionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EscrowHold {
  id: string;
  orderId: string;
  milestoneId?: string | null;
  paymentId: string;
  currency?: CurrencyCode;
  subtotal?: number | null;
  clientFee?: number;
  freelancerFee?: number;
  amount: number;
  platformFee: number;
  netAmount: number;
  status: EscrowStatus;
  releasedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Payout {
  id: string;
  orderId: string;
  milestoneId?: string | null;
  freelancerId: string;
  amount: number;
  currency?: CurrencyCode;
  status: PayoutStatus;
  payoutProvider: string;
  providerPayoutId: string | null;
  processedAt: string | null;
  createdAt: string;
}

export interface PlatformFee {
  id: string;
  orderId: string;
  milestoneId?: string | null;
  escrowId: string;
  currency?: CurrencyCode;
  feePercentage: number;
  clientFeeAmount?: number;
  freelancerFeeAmount?: number;
  feeAmount: number;
  createdAt: string;
}

export interface Wallet {
  id: string;
  userId: string;
  currency: CurrencyCode;
  availableBalance: number;
  escrowBalance: number;
  totalEarned: number;
  totalWithdrawn: number;
  createdAt: string;
  updatedAt: string;
}

export type WalletTransactionType =
  | "escrow_hold"
  | "escrow_release"
  | "escrow_refund_wallet"
  | "escrow_refund_external"
  | "withdrawal_request"
  | "withdrawal_completed"
  | "withdrawal_rejected"
  | "platform_fee"
  | "wallet_payment";

export interface WalletTransaction {
  id: string;
  walletId: string;
  userId: string;
  orderId: string | null;
  milestoneId: string | null;
  type: WalletTransactionType;
  amount: number;
  currency: CurrencyCode;
  description: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface WithdrawalRequest {
  id: string;
  walletId: string;
  userId: string;
  amount: number;
  currency: CurrencyCode;
  method: WithdrawalMethod;
  destinationDetails: Record<string, string>;
  status: WithdrawalStatus;
  processedBy: string | null;
  adminNotes: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
  } | null;
}

// ============================================================
// Disputas y Mediación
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

export interface Dispute {
  id: string;
  orderId: string;
  milestoneId?: string | null;
  initiatorId: string;
  respondentId: string;
  reason: string;
  description: string;
  evidenceAttachments?: MessageAttachment[];
  status: DisputeStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DisputeMessage {
  id: string;
  disputeId: string;
  senderId: string;
  message: string;
  attachments?: unknown[];
  isSupport: boolean;
  createdAt: string;
  sender?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
  } | null;
}

export interface DisputeResolution {
  id: string;
  disputeId: string;
  resolverId: string;
  decision: DisputeDecision;
  freelancerPercentage: number;
  resolutionNotes: string;
  refundDestination?: DisputeRefundDestination;
  clientRefundAmount?: number;
  freelancerPayoutAmount?: number;
  platformRetainedFee?: number;
  createdAt: string;
  resolver?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
  } | null;
}

export interface DisputeWithDetails extends Dispute {
  order?: {
    id: string;
    title: string;
    price: number;
    subtotal?: number | null;
    clientFee?: number | null;
    currency?: CurrencyCode;
    status: string;
    clientId?: string;
    freelancerId?: string;
  } | null;
  initiator?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
  } | null;
  respondent?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
  } | null;
  messages?: DisputeMessage[];
  resolution?: DisputeResolution | null;
}

export interface OpenDisputePayload {
  orderId: string;
  milestoneId?: string | null;
  reason: string;
  description: string;
  initialMessage?: string;
  evidenceAttachments?: MessageAttachment[];
}

// ============================================================
// Reputación y Reseñas Bilaterales
// ============================================================

export type ReviewerRole = "client" | "freelancer";

export interface Review {
  id: string;
  orderId: string;
  clientId: string;
  freelancerId: string;
  reviewerId?: string;
  revieweeId?: string;
  reviewerRole?: ReviewerRole;
  serviceId?: string | null;
  rating: number; // 1 - 5
  comment: string;
  freelancerReply?: string | null;
  freelancerRepliedAt?: string | null;
  isPublished?: boolean;
  publishAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewWithDetails extends Review {
  client?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
  } | null;
  freelancer?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
    headline?: string | null;
  } | null;
  service?: {
    id: string;
    title: string;
  } | null;
  order?: {
    id: string;
    title: string;
    price: number | null;
    currency?: CurrencyCode;
    completedAt?: string | null;
  } | null;
}

export interface CreateReviewPayload {
  orderId: string;
  clientId: string;
  freelancerId: string;
  reviewerRole?: ReviewerRole;
  serviceId?: string | null;
  rating: number;
  comment: string;
}

export interface ReplyReviewPayload {
  reviewId: string;
  reply: string;
}

export interface RatingSummary {
  average: number;
  count: number;
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
  percentages: Record<1 | 2 | 3 | 4 | 5, number>;
}

// ============================================================
// Mensajería y Chat en Tiempo Real
// ============================================================

export interface MessageAttachment {
  name: string;
  url: string;
  size?: number;
  type?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  messageType?: "text" | "proposal" | "system";
  proposalId?: string | null;
  proposal?: ChatProposal | null;
  flaggedEvasion?: boolean;
  attachments: MessageAttachment[];
  isRead: boolean;
  createdAt: string;
  sender?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
  } | null;
}

export interface Conversation {
  id: string;
  clientId: string;
  freelancerId: string;
  orderId?: string | null;
  lastMessage?: string | null;
  lastMessageAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationWithDetails extends Conversation {
  client?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
  } | null;
  freelancer?: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
    headline?: string | null;
  } | null;
  order?: {
    id: string;
    title: string;
    status: string;
    price: number | null;
    currency?: CurrencyCode;
  } | null;
  unreadCount?: number;
}

export interface SendMessagePayload {
  conversationId: string;
  senderId: string;
  content: string;
  messageType?: "text" | "proposal" | "system";
  proposalId?: string | null;
  flaggedEvasion?: boolean;
  attachments?: MessageAttachment[];
}

export interface CreateConversationPayload {
  clientId: string;
  freelancerId: string;
  orderId?: string | null;
}

// ============================================================
// Notificaciones
// ============================================================

export type NotificationType =
  | "order_status"
  | "order_escrow_funded"
  | "order_delivered"
  | "order_approved"
  | "dispute_opened"
  | "dispute_resolved"
  | "dispute_update"
  | "new_message"
  | "system";

export interface NotificationMetadata {
  order_id?: string;
  orderId?: string;
  status?: string;
  dispute_id?: string;
  disputeId?: string;
  conversation_id?: string;
  conversationId?: string;
  sender_id?: string;
  url?: string;
  [key: string]: unknown;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType | string;
  data: NotificationMetadata;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface CreateNotificationPayload {
  userId: string;
  title: string;
  message: string;
  type: NotificationType | string;
  data?: NotificationMetadata;
}

export interface SendEmailPayload {
  recipientEmail: string;
  recipientName?: string;
  title: string;
  message: string;
  actionUrl?: string;
  actionText?: string;
  type?: string;
}

// ============================================================
// Backoffice (Soporte y SuperAdmin)
// ============================================================

export interface AdminDashboardMetrics {
  users: {
    total: number;
    clients: number;
    freelancers: number;
    support: number;
    admins: number;
    kyc_pending?: number;
    kyc_approved?: number;
  };
  orders: {
    total: number;
    active: number;
    completed: number;
    disputed: number;
    open_projects?: number;
  };
  disputes: {
    open: number;
    resolved: number;
  };
  financials: {
    escrow_held: number;
    escrow_released: number;
    platform_fees: number;
    escrow_held_bob?: number;
    escrow_held_usd?: number;
    platform_fees_bob?: number;
    platform_fees_usd?: number;
    withdrawals_pending?: number;
  };
}

export interface AdminUserItem {
  id: string;
  fullName: string | null;
  avatarUrl: string | null;
  headline: string | null;
  phone: string | null;
  phoneVerified: boolean;
  hourlyRate: number | null;
  ratingAvg: number;
  reviewsCount: number;
  kycStatus?: KycStatus;
  isVerified?: boolean;
  isSuspended?: boolean;
  country?: string;
  city?: string | null;
  createdAt: string;
  roles: Role[];
}

export interface AdminPaymentRecord {
  id: string;
  orderId: string;
  orderTitle?: string;
  clientName?: string;
  freelancerName?: string;
  currency?: CurrencyCode;
  subtotal?: number;
  clientFee?: number;
  freelancerFee?: number;
  grossAmount: number;
  platformFee: number;
  netAmount: number;
  status: string; // 'held' | 'released' | 'refunded' | 'partially_released'
  heldAt: string;
  releasedAt?: string | null;
}

export interface UpdateUserRolePayload {
  userId: string;
  role: Role;
  active: boolean;
}
