import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  CurrencyCode,
  Wallet,
  WalletTransaction,
  WithdrawalRequest,
  WithdrawalMethod,
} from "@freelance/types";

export async function getUserWallets(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<{ data: Wallet[]; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("wallets")
      .select("*")
      .eq("user_id", userId)
      .order("currency", { ascending: true });

    if (error) throw error;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const list: Wallet[] = (data || []).map((row: any) => ({
      id: row.id,
      userId: row.user_id,
      currency: row.currency,
      availableBalance: Number(row.available_balance) || 0,
      escrowBalance: Number(row.escrow_balance) || 0,
      totalEarned: Number(row.total_earned) || 0,
      totalWithdrawn: Number(row.total_withdrawn) || 0,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    return { data: list, error: null };
  } catch (err: unknown) {
    return {
      data: [],
      error: err instanceof Error ? err : new Error("Error al cargar billeteras"),
    };
  }
}

export async function getWalletTransactions(
  supabase: SupabaseClient<Database>,
  userId: string,
  limit = 50
): Promise<{ data: WalletTransaction[]; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("wallet_transactions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const list: WalletTransaction[] = (data || []).map((row: any) => ({
      id: row.id,
      walletId: row.wallet_id,
      userId: row.user_id,
      orderId: row.order_id,
      milestoneId: row.milestone_id,
      type: row.type,
      amount: Number(row.amount) || 0,
      currency: row.currency,
      description: row.description,
      metadata: (row.metadata || {}) as Record<string, unknown>,
      createdAt: row.created_at,
    }));

    return { data: list, error: null };
  } catch (err: unknown) {
    return {
      data: [],
      error: err instanceof Error ? err : new Error("Error al cargar movimientos de billetera"),
    };
  }
}

export async function getWithdrawalRequests(
  supabase: SupabaseClient<Database>,
  options?: { userId?: string; status?: string }
): Promise<{ data: WithdrawalRequest[]; error: Error | null }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any)
      .from("withdrawal_requests")
      .select(`
        *,
        user:profiles!withdrawal_requests_user_id_fkey(id, full_name, avatar_url)
      `)
      .order("created_at", { ascending: false });

    if (options?.userId) {
      query = query.eq("user_id", options.userId);
    }
    if (options?.status && options.status !== "all") {
      query = query.eq("status", options.status);
    }

    const { data, error } = await query;
    if (error) throw error;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const list: WithdrawalRequest[] = (data || []).map((row: any) => {
      const usr = Array.isArray(row.user) ? row.user[0] : row.user;
      return {
        id: row.id,
        walletId: row.wallet_id,
        userId: row.user_id,
        amount: Number(row.amount) || 0,
        currency: row.currency,
        method: row.method,
        destinationDetails: (row.destination_details || {}) as Record<string, string>,
        status: row.status,
        processedBy: row.processed_by,
        adminNotes: row.admin_notes,
        processedAt: row.processed_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        user: usr
          ? { id: usr.id, fullName: usr.full_name, avatarUrl: usr.avatar_url }
          : null,
      };
    });

    return { data: list, error: null };
  } catch (err: unknown) {
    return {
      data: [],
      error: err instanceof Error ? err : new Error("Error al listar solicitudes de retiro"),
    };
  }
}

export async function requestWalletWithdrawal(
  supabase: SupabaseClient<Database>,
  payload: {
    currency: CurrencyCode;
    amount: number;
    method: WithdrawalMethod;
    destinationDetails: Record<string, string>;
  }
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (supabase as any).rpc("request_wallet_withdrawal", {
    p_currency: payload.currency,
    p_amount: payload.amount,
    p_method: payload.method,
    p_destination_details: payload.destinationDetails,
  });
}

export async function adminProcessWithdrawal(
  supabase: SupabaseClient<Database>,
  withdrawalId: string,
  decision: "completed" | "rejected",
  adminNotes?: string
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (supabase as any).rpc("admin_process_withdrawal", {
    p_withdrawal_id: withdrawalId,
    p_decision: decision,
    p_admin_notes: adminNotes || null,
  });
}
