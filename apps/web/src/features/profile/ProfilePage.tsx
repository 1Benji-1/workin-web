import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../shared/context/AuthContext";
import { Button, Badge } from "@freelance/ui";
import { DashboardLayout } from "../../shared/components/DashboardLayout";
import { ProfileForm, type ProfileFormData } from "./ProfileForm";
import { KycVerificationCard } from "./KycVerificationCard";
import { useReviews } from "../../hooks/useReviews";
import { RatingSummaryCard, ReviewsList } from "../reviews";

type ProfileTab = "general" | "kyc" | "reputation";

export default function ProfilePage() {
  const { user, profile, roles, isKycApproved, updateProfileData, toggleRole, isLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const isFreelancer = roles.includes("freelancer");

  const initialTab = (searchParams.get("tab") as ProfileTab) || "general";
  const [activeTab, setActiveTab] = useState<ProfileTab>(
    ["general", "kyc", "reputation"].includes(initialTab) ? initialTab : "general"
  );

  useEffect(() => {
    const paramTab = searchParams.get("tab") as ProfileTab | null;
    if (paramTab && ["general", "kyc", "reputation"].includes(paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  const handleTabChange = (tab: ProfileTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const {
    reviews,
    summary,
    loading: reviewsLoading,
    handleReplyAdded,
  } = useReviews({
    freelancerId: isFreelancer && user ? user.id : undefined,
    autoFetch: isFreelancer && Boolean(user),
  });

  const [formData, setFormData] = useState<ProfileFormData>({
    fullName: "",
    phone: "",
    avatarUrl: "",
    country: "BO",
    city: "",
    headline: "",
    bio: "",
    hourlyRate: "",
    education: "",
    languages: ["es"],
    availability: "available",
    responseTimeHours: "2",
    solanaWalletAddress: "",
    skills: [],
    portfolio: [],
  });

  const [saving, setSaving] = useState(false);
  const [roleUpdating, setRoleUpdating] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (profile) {
      setFormData({
        fullName: profile.fullName || "",
        phone: profile.phone || "",
        avatarUrl: profile.avatarUrl || "",
        country: profile.country || "BO",
        city: profile.city || "",
        headline: profile.headline || "",
        bio: profile.bio || "",
        hourlyRate: profile.hourlyRate ? String(profile.hourlyRate) : "",
        education: profile.education || "",
        languages: profile.languages?.length ? profile.languages : ["es"],
        availability: profile.availability || "available",
        responseTimeHours: String(profile.responseTimeHours || 2),
        solanaWalletAddress: profile.solanaWalletAddress || "",
        skills: profile.skills || [],
        portfolio: profile.portfolio || [],
      });
    }
  }, [profile]);

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">
        Cargando perfil...
      </div>
    );
  }

  const handleFormDataChange = (updates: Partial<ProfileFormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const { error } = await updateProfileData({
      fullName: formData.fullName,
      phone: formData.phone,
      avatarUrl: formData.avatarUrl,
      country: formData.country,
      city: formData.city || null,
      headline: formData.headline,
      bio: formData.bio,
      hourlyRate: formData.hourlyRate ? parseFloat(formData.hourlyRate) : null,
      education: formData.education || null,
      languages: formData.languages,
      availability: formData.availability,
      responseTimeHours: formData.responseTimeHours
        ? Math.max(1, parseInt(formData.responseTimeHours, 10))
        : 2,
      solanaWalletAddress: formData.solanaWalletAddress || null,
      skills: formData.skills,
      portfolio: formData.portfolio,
    });

    setSaving(false);
    if (error) {
      setFeedback({ type: "error", text: error });
    } else {
      setFeedback({ type: "success", text: "¡Perfil guardado correctamente!" });
      setTimeout(() => setFeedback(null), 4000);
    }
  };

  const handleActivateFreelancer = async () => {
    setRoleUpdating(true);
    setFeedback(null);
    const { error } = await toggleRole("freelancer", true);
    setRoleUpdating(false);
    if (error) {
      setFeedback({ type: "error", text: `Error al activar modo freelancer: ${error}` });
    } else {
      setFeedback({
        type: "success",
        text: "¡Modo Freelancer habilitado! Completa tu verificación de identidad para publicar servicios.",
      });
      handleTabChange("kyc");
    }
  };

  const kycBadge = isKycApproved
    ? { variant: "emerald" as const, label: "✓ Identidad verificada" }
    : profile?.kycStatus === "pending"
    ? { variant: "warning" as const, label: "En revisión" }
    : profile?.kycStatus === "rejected"
    ? { variant: "danger" as const, label: "Con observaciones" }
    : { variant: "neutral" as const, label: "Pendiente" };

  return (
    <DashboardLayout
      title="Perfil e identidad"
      subtitle="Gestiona tus datos, tu perfil público profesional, verificación de identidad y reputación."
      actions={
        user ? (
          <Link to={`/freelancers/${user.id}`}>
            <Button variant="outline" size="sm">
              Ver Perfil Público →
            </Button>
          </Link>
        ) : undefined
      }
    >
      <div className="space-y-6">
        {feedback && (
          <div
            className={`p-4 rounded-xl text-sm font-medium border ${
              feedback.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Dual Account Status Card */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary" size="sm">
                {isFreelancer ? "Cliente + Freelancer" : "Modo Cliente"}
              </Badge>
              {isFreelancer && (
                <Badge variant={kycBadge.variant} size="sm" dot>
                  {kycBadge.label}
                </Badge>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {isFreelancer
                ? "Cuenta dual activa: contrata y ofrece servicios con una sola cuenta"
                : "Usa el selector lateral para cambiar de modo o activa tu perfil Freelancer"}
            </h2>
            <p className="text-xs text-slate-500 max-w-2xl">
              {isFreelancer
                ? isKycApproved
                  ? "Tu identidad está verificada. Puedes publicar servicios, postular a encargos abiertos y cobrar con pago protegido."
                  : "Completa la pestaña Verificación de identidad para desbloquear la publicación de servicios y postulaciones a encargos."
                : "Puedes contratar con pago protegido o habilitar tu perfil Freelancer en un clic para ofrecer tus propios servicios digitales."}
            </p>
          </div>

          {!isFreelancer && (
            <Button
              variant="emerald"
              size="sm"
              onClick={handleActivateFreelancer}
              loading={roleUpdating}
              className="shrink-0"
            >
              Activar Perfil Freelancer
            </Button>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto">
          <button
            type="button"
            onClick={() => handleTabChange("general")}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === "general"
                ? "border-slate-900 text-slate-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Perfil General & Profesional
          </button>

          <button
            type="button"
            onClick={() => handleTabChange("kyc")}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === "kyc"
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <span>Verificación de identidad</span>
            <span
              className={`h-2 w-2 rounded-full ${
                isKycApproved
                  ? "bg-emerald-500"
                  : profile?.kycStatus === "pending"
                  ? "bg-amber-500"
                  : "bg-slate-300"
              }`}
            />
          </button>

          {isFreelancer && (
            <button
              type="button"
              onClick={() => handleTabChange("reputation")}
              className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === "reputation"
                  ? "border-slate-900 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              Reputación ({summary.count})
            </button>
          )}
        </div>

        {/* Tab Content */}
        {activeTab === "general" && (
          <ProfileForm
            data={formData}
            email={user?.email}
            isFreelancer={isFreelancer}
            saving={saving}
            onChange={handleFormDataChange}
            onSubmit={handleSaveProfile}
          />
        )}

        {activeTab === "kyc" && <KycVerificationCard />}

        {activeTab === "reputation" && isFreelancer && (
          <div className="space-y-6">
            <RatingSummaryCard
              summary={summary}
              title="Resumen de tu Reputación Profesional"
            />
            <ReviewsList
              reviews={reviews}
              loading={reviewsLoading}
              currentUserId={user?.id}
              onReplySuccess={handleReplyAdded}
              emptyMessage="Aún no has recibido reseñas. Completa pedidos en WorkIn para construir tu reputación verificada."
            />
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
