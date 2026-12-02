import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import type { PublicFreelancerProfile, ServiceWithFreelancer } from "@freelance/types";
import {
  getUserFavorites,
  toggleFavoriteService,
  toggleFavoriteFreelancer,
  getPublicFreelancerProfile,
  getServices,
} from "@freelance/api";
import { Card, Button, Badge, EmptyState } from "@freelance/ui";
import { DashboardLayout } from "../../shared/components/DashboardLayout";
import { ServiceCard } from "../services/ServiceCard";
import { supabase } from "../../shared/lib/supabaseClient";
import { useAuth } from "../../shared/context/AuthContext";

export default function FavoritesPage() {
  const { user } = useAuth();
  const [favoriteServices, setFavoriteServices] = useState<ServiceWithFreelancer[]>([]);
  const [favoriteFreelancers, setFavoriteFreelancers] = useState<PublicFreelancerProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const loadFavorites = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data: favs } = await getUserFavorites(supabase, user.id);

    const srvIds = new Set(favs.filter((f) => f.serviceId).map((f) => f.serviceId!));
    const flIds = favs.filter((f) => f.freelancerId).map((f) => f.freelancerId!);

    const [srvsRes, flResults] = await Promise.all([
      srvIds.size > 0 ? getServices(supabase, {}) : Promise.resolve({ data: [] }),
      Promise.all(flIds.map((fid) => getPublicFreelancerProfile(supabase, fid))),
    ]);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const matchedServices: ServiceWithFreelancer[] = ((srvsRes.data || []) as any[])
      .filter((item) => srvIds.has(item.id))
      .map((item) => ({
        id: item.id,
        freelancerId: item.freelancer_id,
        categoryId: item.category_id,
        title: item.title,
        description: item.description,
        price: Number(item.price),
        currency: item.currency || "BOB",
        deliveryDays: item.delivery_days,
        coverImage: item.cover_image,
        status: item.status,
        rating: Number(item.rating),
        reviewsCount: item.reviews_count,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
        freelancer: {
          id: item.freelancer?.id || item.freelancer_id,
          fullName: item.freelancer?.full_name || "Freelancer",
          avatarUrl: item.freelancer?.avatar_url || null,
          headline: item.freelancer?.headline || null,
          skills: item.freelancer?.skills || [],
          country: item.freelancer?.country || "BO",
          city: item.freelancer?.city || null,
          isVerified: Boolean(item.freelancer?.is_verified),
        },
        category: {
          id: item.category?.id || item.category_id,
          name: item.category?.name || "General",
          slug: item.category?.slug || "",
          icon: item.category?.icon || "💼",
        },
      }));

    const matchedFreelancers = flResults
      .map((r) => r.data)
      .filter((p): p is PublicFreelancerProfile => Boolean(p));

    setFavoriteServices(matchedServices);
    setFavoriteFreelancers(matchedFreelancers);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  const handleRemoveService = async (serviceId: string) => {
    if (!user) return;
    await toggleFavoriteService(supabase, user.id, serviceId);
    setFavoriteServices((prev) => prev.filter((s) => s.id !== serviceId));
  };

  const handleRemoveFreelancer = async (freelancerId: string) => {
    if (!user) return;
    await toggleFavoriteFreelancer(supabase, user.id, freelancerId);
    setFavoriteFreelancers((prev) => prev.filter((f) => f.id !== freelancerId));
  };

  return (
    <DashboardLayout
      title="Mis Favoritos"
      subtitle="Servicios y freelancers verificados que guardaste para contratar o consultar después."
    >
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 rounded-2xl bg-slate-200/60 animate-pulse" />
          ))}
        </div>
      ) : favoriteServices.length === 0 && favoriteFreelancers.length === 0 ? (
        <EmptyState
          icon="❤️"
          title="Todavía no guardaste favoritos"
          description="Usa el botón de corazón en cualquier servicio o perfil público de freelancer para tenerlos siempre a mano."
          action={
            <Link to="/categories">
              <Button variant="primary">Explorar Marketplace</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-8">
          {favoriteServices.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                Servicios Guardados ({favoriteServices.length})
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {favoriteServices.map((srv) => (
                  <ServiceCard
                    key={srv.id}
                    service={srv}
                    isFavorite
                    onToggleFavorite={handleRemoveService}
                  />
                ))}
              </div>
            </div>
          )}

          {favoriteFreelancers.length > 0 && (
            <Card title={`Freelancers Guardados (${favoriteFreelancers.length})`}>
              <div className="divide-y divide-slate-100">
                {favoriteFreelancers.map((fl) => (
                  <div
                    key={fl.id}
                    className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <Link to={`/freelancers/${fl.id}`} className="flex items-center gap-3 min-w-0">
                      {fl.avatarUrl ? (
                        <img
                          src={fl.avatarUrl}
                          alt={fl.fullName || "Freelancer"}
                          className="w-11 h-11 rounded-xl object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-slate-900 text-white font-bold flex items-center justify-center">
                          {(fl.fullName || "F")[0].toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 truncate">
                            {fl.fullName}
                          </span>
                          {fl.isVerified && (
                            <Badge variant="emerald" size="sm">
                              ✓ Verificado
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate">
                          {fl.headline || "Freelancer digital"} · {fl.city || fl.country}
                        </p>
                      </div>
                    </Link>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link to={`/freelancers/${fl.id}`}>
                        <Button variant="outline" size="sm">
                          Ver Perfil
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveFreelancer(fl.id)}
                      >
                        Quitar
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
