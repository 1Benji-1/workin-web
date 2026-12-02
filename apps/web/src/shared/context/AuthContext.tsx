import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { User, Session } from "@supabase/supabase-js";
import type {
  Role,
  UserProfile,
  PortfolioItem,
  AvailabilityStatus,
  KycStatus,
  AppLocale,
  CurrencyCode,
} from "@freelance/types";
import {
  signInWithPassword,
  signInWithGoogle,
  signUpWithPassword,
  signOutUser,
  resetPasswordForEmail,
  getProfileById,
  updateProfile,
  getUserRoles,
  addUserRole,
  setUserRoleActive,
} from "@freelance/api";
import { supabase } from "../lib/supabaseClient";

export type ActiveMode = "cliente" | "freelancer";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  roles: Role[];
  primaryRole: Role | null;
  activeMode: ActiveMode;
  isKycApproved: boolean;
  isLoading: boolean;
  hasRole: (role: Role) => boolean;
  switchActiveMode: (mode: ActiveMode) => Promise<{ error: string | null }>;
  login: (email: string, password: string) => Promise<{ error: string | null; roles?: Role[] }>;
  loginWithGoogle: () => Promise<{ error: string | null }>;
  register: (
    email: string,
    password: string,
    fullName: string,
    role?: Role
  ) => Promise<{ error: string | null }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  updateProfileData: (
    updates: Partial<Omit<UserProfile, "id" | "roles" | "createdAt" | "updatedAt">>
  ) => Promise<{ error: string | null }>;
  toggleRole: (role: Role, activate: boolean) => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
}

const ACTIVE_MODE_KEY = "workin_active_mode";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getStoredMode(): ActiveMode | null {
  if (typeof window === "undefined") return null;
  const v = window.localStorage.getItem(ACTIVE_MODE_KEY);
  return v === "cliente" || v === "freelancer" ? v : null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [activeMode, setActiveModeState] = useState<ActiveMode>(() => getStoredMode() || "cliente");
  const [isLoading, setIsLoading] = useState(true);

  const fetchUserData = useCallback(async (currentUserId: string) => {
    try {
      const [{ data: profileRow }, { data: roleRows }] = await Promise.all([
        getProfileById(supabase, currentUserId),
        getUserRoles(supabase, currentUserId),
      ]);

      const activeRoles = (roleRows || [])
        .filter((r) => r.active)
        .map((r) => r.role as Role);

      setRoles(activeRoles);

      // Sincronizar modo activo respetando roles habilitados
      const stored = getStoredMode();
      if (stored && activeRoles.includes(stored)) {
        setActiveModeState(stored);
      } else if (activeRoles.includes("freelancer") && !activeRoles.includes("cliente")) {
        setActiveModeState("freelancer");
      } else {
        setActiveModeState("cliente");
      }

      if (profileRow) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const raw = profileRow as any;
        setProfile({
          id: raw.id,
          fullName: raw.full_name,
          avatarUrl: raw.avatar_url,
          phone: raw.phone,
          phoneVerified: Boolean(raw.phone_verified),
          headline: raw.headline,
          bio: raw.bio,
          hourlyRate: raw.hourly_rate ? Number(raw.hourly_rate) : null,
          skills: raw.skills || [],
          portfolio: (Array.isArray(raw.portfolio) ? raw.portfolio : []) as PortfolioItem[],
          roles: activeRoles,
          ratingAvg: raw.rating_avg !== undefined ? Number(raw.rating_avg) : 0,
          reviewsCount: raw.reviews_count !== undefined ? Number(raw.reviews_count) : 0,
          country: raw.country || "BO",
          city: raw.city || null,
          languages: Array.isArray(raw.languages) && raw.languages.length > 0 ? raw.languages : ["es"],
          education: raw.education || null,
          availability: (raw.availability || "available") as AvailabilityStatus,
          responseTimeHours: raw.response_time_hours ? Number(raw.response_time_hours) : 2,
          kycStatus: (raw.kyc_status || "not_submitted") as KycStatus,
          isVerified: Boolean(raw.is_verified),
          isSuspended: Boolean(raw.is_suspended),
          clientRatingAvg: raw.client_rating_avg !== undefined ? Number(raw.client_rating_avg) : 0,
          clientReviewsCount: raw.client_reviews_count !== undefined ? Number(raw.client_reviews_count) : 0,
          preferredLanguage: (raw.preferred_language || "es") as AppLocale,
          preferredCurrency: (raw.preferred_currency || "BOB") as CurrencyCode,
          solanaWalletAddress: raw.solana_wallet_address || null,
          createdAt: raw.created_at,
          updatedAt: raw.updated_at,
        });
      }
    } catch (err) {
      console.error("Error fetching user data:", err);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      if (currentSession?.user) {
        fetchUserData(currentSession.user.id).finally(() => setIsLoading(false));
      } else {
        setIsLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        await fetchUserData(newSession.user.id);
      } else {
        setProfile(null);
        setRoles([]);
      }
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [fetchUserData]);

  const hasRole = useCallback((role: Role) => roles.includes(role), [roles]);

  // primaryRole ahora refleja el modo activo actual para mantener compatibilidad con componentes existentes
  const primaryRole: Role | null =
    roles.includes(activeMode)
      ? activeMode
      : roles.includes("freelancer")
      ? "freelancer"
      : roles.includes("cliente")
      ? "cliente"
      : null;

  const isKycApproved = Boolean(profile?.kycStatus === "approved" && profile?.isVerified);

  /**
   * Activa un rol en BD manteniendo simultáneos ambos roles (cliente + freelancer).
   */
  const ensureRoleActive = async (userId: string, targetRole: ActiveMode) => {
    const { data: existingRoles } = await getUserRoles(supabase, userId);
    const existing = existingRoles?.find((r) => r.role === targetRole);
    if (existing) {
      if (!existing.active) {
        await setUserRoleActive(supabase, userId, targetRole, true);
      }
    } else {
      await addUserRole(supabase, userId, targetRole);
    }
  };

  /**
   * Cambia en 1 clic entre Modo Cliente y Modo Freelancer sin desactivar el otro rol.
   */
  const switchActiveMode = async (mode: ActiveMode): Promise<{ error: string | null }> => {
    if (!user) return { error: "No hay sesión activa" };
    try {
      if (!roles.includes(mode)) {
        await ensureRoleActive(user.id, mode);
        await fetchUserData(user.id);
      }
      setActiveModeState(mode);
      try {
        window.localStorage.setItem(ACTIVE_MODE_KEY, mode);
      } catch {
        // ignore storage errors
      }
      return { error: null };
    } catch (err: unknown) {
      return { error: err instanceof Error ? err.message : "Error al cambiar de modo" };
    }
  };

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    const { data, error } = await signInWithPassword(supabase, { email, password });
    if (error) {
      setIsLoading(false);
      return { error: error.message, roles: [] };
    }
    let userRoles: Role[] = [];
    if (data.user) {
      await fetchUserData(data.user.id);
      const { data: roleRows } = await getUserRoles(supabase, data.user.id);
      userRoles = (roleRows || []).filter((r) => r.active).map((r) => r.role as Role);
    }
    setIsLoading(false);
    return { error: null, roles: userRoles };
  };

  const loginWithGoogle = async () => {
    const { error } = await signInWithGoogle(supabase);
    if (error) return { error: error.message };
    return { error: null };
  };

  const register = async (
    email: string,
    password: string,
    fullName: string,
    role: Role = "cliente"
  ) => {
    setIsLoading(true);
    const { data, error } = await signUpWithPassword(supabase, {
      email,
      password,
      fullName,
    });

    if (error) {
      setIsLoading(false);
      return { error: error.message };
    }

    if (data.user) {
      // El trigger ya crea 'cliente' activo. Si elige freelancer, activamos AMBOS roles simultáneos.
      if (role === "freelancer") {
        try {
          await ensureRoleActive(data.user.id, "freelancer");
          setActiveModeState("freelancer");
          window.localStorage.setItem(ACTIVE_MODE_KEY, "freelancer");
        } catch (roleErr) {
          console.error("Error asignando rol freelancer en registro:", roleErr);
        }
      } else {
        setActiveModeState("cliente");
        window.localStorage.setItem(ACTIVE_MODE_KEY, "cliente");
      }
      await fetchUserData(data.user.id);
    }

    setIsLoading(false);
    return { error: null };
  };

  const logout = async () => {
    await signOutUser(supabase);
    setUser(null);
    setSession(null);
    setProfile(null);
    setRoles([]);
  };

  const resetPassword = async (email: string) => {
    const { error } = await resetPasswordForEmail(supabase, email);
    if (error) return { error: error.message };
    return { error: null };
  };

  const updateProfileData = async (
    updates: Partial<Omit<UserProfile, "id" | "roles" | "createdAt" | "updatedAt">>
  ) => {
    if (!user) return { error: "No hay sesión activa" };

    const payload: Record<string, unknown> = {};
    if (updates.fullName !== undefined) payload.full_name = updates.fullName;
    if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl;
    if (updates.phone !== undefined) payload.phone = updates.phone;
    if (updates.phoneVerified !== undefined) payload.phone_verified = updates.phoneVerified;
    if (updates.headline !== undefined) payload.headline = updates.headline;
    if (updates.bio !== undefined) payload.bio = updates.bio;
    if (updates.hourlyRate !== undefined) payload.hourly_rate = updates.hourlyRate;
    if (updates.skills !== undefined) payload.skills = updates.skills;
    if (updates.portfolio !== undefined) payload.portfolio = updates.portfolio;
    if (updates.country !== undefined) payload.country = updates.country;
    if (updates.city !== undefined) payload.city = updates.city;
    if (updates.languages !== undefined) payload.languages = updates.languages;
    if (updates.education !== undefined) payload.education = updates.education;
    if (updates.availability !== undefined) payload.availability = updates.availability;
    if (updates.responseTimeHours !== undefined) payload.response_time_hours = updates.responseTimeHours;
    if (updates.preferredLanguage !== undefined) payload.preferred_language = updates.preferredLanguage;
    if (updates.preferredCurrency !== undefined) payload.preferred_currency = updates.preferredCurrency;
    if (updates.solanaWalletAddress !== undefined) payload.solana_wallet_address = updates.solanaWalletAddress;

    const { error } = await updateProfile(supabase, user.id, payload);
    if (error) return { error: error.message };

    await fetchUserData(user.id);
    return { error: null };
  };

  const toggleRole = async (role: Role, activate: boolean) => {
    const currentUserId = user?.id;
    if (!currentUserId) return { error: "No hay sesión activa" };
    if (role !== "cliente" && role !== "freelancer") {
      return { error: "Solo puedes gestionar los roles de Cliente o Freelancer" };
    }

    try {
      if (activate) {
        await ensureRoleActive(currentUserId, role);
        setActiveModeState(role);
        window.localStorage.setItem(ACTIVE_MODE_KEY, role);
      } else {
        await setUserRoleActive(supabase, currentUserId, role, false);
        const fallbackRole: ActiveMode = role === "freelancer" ? "cliente" : "freelancer";
        await ensureRoleActive(currentUserId, fallbackRole);
        setActiveModeState(fallbackRole);
        window.localStorage.setItem(ACTIVE_MODE_KEY, fallbackRole);
      }

      await fetchUserData(currentUserId);
      return { error: null };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al actualizar rol";
      return { error: msg };
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchUserData(user.id);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        roles,
        primaryRole,
        activeMode,
        isKycApproved,
        isLoading,
        hasRole,
        switchActiveMode,
        login,
        loginWithGoogle,
        register,
        logout,
        resetPassword,
        updateProfileData,
        toggleRole,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe usarse dentro de AuthProvider");
  }
  return context;
}
