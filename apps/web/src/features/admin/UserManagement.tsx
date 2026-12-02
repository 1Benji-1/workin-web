import React, { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "./AdminLayout";
import {
  getAdminUsersList,
  updateUserRoleByAdmin,
  adminToggleUserSuspension,
} from "@freelance/api";
import { supabase } from "../../shared/lib/supabaseClient";
import type { AdminUserItem, Role } from "@freelance/types";
import { Button, Badge, Modal } from "@freelance/ui";

export function UserManagement() {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [search, setSearch] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingUser, setEditingUser] = useState<AdminUserItem | null>(null);
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const { data, error: err } = await getAdminUsersList(supabase, search);
    if (err) {
      setError(err.message);
    } else {
      setUsers(data || []);
    }
    setIsLoading(false);
  }, [search]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleToggleRole = async (
    targetUser: AdminUserItem,
    role: Role,
    currentActive: boolean
  ) => {
    setIsUpdatingRole(true);
    try {
      const { success, error: err } = await updateUserRoleByAdmin(supabase, {
        userId: targetUser.id,
        role,
        active: !currentActive,
      });

      if (err || !success) {
        setError("Error al actualizar rol: " + (err?.message || "Operación fallida"));
        return;
      }

      setEditingUser((prev) => {
        if (!prev) return null;
        const newRoles = currentActive
          ? prev.roles.filter((r) => r !== role)
          : [...prev.roles, role];
        return { ...prev, roles: newRoles };
      });
      fetchUsers();
    } finally {
      setIsUpdatingRole(false);
    }
  };

  const handleToggleSuspend = async (targetUser: AdminUserItem) => {
    setIsUpdatingRole(true);
    const { error: err } = await adminToggleUserSuspension(
      supabase,
      targetUser.id,
      !targetUser.isSuspended
    );
    setIsUpdatingRole(false);
    if (err) setError(err.message);
    else fetchUsers();
  };

  const allAvailableRoles: { role: Role; label: string; desc: string }[] = [
    { role: "cliente", label: "Cliente", desc: "Contrata servicios, publica proyectos y paga de forma protegida." },
    { role: "freelancer", label: "Freelancer", desc: "Publica servicios, postula a proyectos y cobra fondos." },
    { role: "soporte", label: "Soporte / Mediador", desc: "Verifica identidades, media disputas y modera contenido." },
    { role: "admin", label: "Super Administrador", desc: "Control total, retiros, usuarios, roles y configuración." },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Badge variant="primary" size="sm" className="mb-1">
              Exclusivo SuperAdmin
            </Badge>
            <h2 className="text-lg font-bold text-slate-900">
              Administración de Usuarios, Identidad y Roles
            </h2>
            <p className="text-xs text-slate-500">
              Gestiona permisos de Soporte/SuperAdmin y suspende o reactiva cuentas.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre..."
              className="px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900 w-52 sm:w-64"
            />
            <Button variant="outline" size="sm" onClick={fetchUsers}>
              🔄
            </Button>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-2xs border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="py-3.5 px-4">Usuario</th>
                  <th className="py-3.5 px-4">Identidad / Estado</th>
                  <th className="py-3.5 px-4">Roles Activos</th>
                  <th className="py-3.5 px-4">Reputación</th>
                  <th className="py-3.5 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading && users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400">
                      Cargando usuarios...
                    </td>
                  </tr>
                ) : users.length > 0 ? (
                  users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                            {u.avatarUrl ? (
                              <img src={u.avatarUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              u.fullName?.[0]?.toUpperCase() || "U"
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">
                              {u.fullName || "Usuario"}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {u.city ? `${u.city}, ` : ""}
                              {u.country || "BO"} · #{u.id.slice(0, 8)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1">
                          {u.isVerified ? (
                            <Badge variant="emerald" size="sm">
                              ✓ Verificado
                            </Badge>
                          ) : u.kycStatus === "pending" ? (
                            <Badge variant="warning" size="sm">
                              En revisión
                            </Badge>
                          ) : (
                            <Badge variant="neutral" size="sm">
                              Sin verificar
                            </Badge>
                          )}
                          {u.isSuspended && (
                            <Badge variant="danger" size="sm">
                              Suspendido
                            </Badge>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1">
                          {u.roles.map((r) => (
                            <Badge
                              key={r}
                              variant={
                                r === "admin"
                                  ? "danger"
                                  : r === "soporte"
                                  ? "indigo"
                                  : r === "freelancer"
                                  ? "emerald"
                                  : "neutral"
                              }
                              size="sm"
                            >
                              {r}
                            </Badge>
                          ))}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-slate-800">
                        ★ {u.ratingAvg > 0 ? u.ratingAvg.toFixed(1) : "—"} ({u.reviewsCount})
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => setEditingUser(u)}>
                            Roles
                          </Button>
                          <Button
                            size="sm"
                            variant={u.isSuspended ? "emerald" : "danger"}
                            disabled={isUpdatingRole}
                            onClick={() => handleToggleSuspend(u)}
                          >
                            {u.isSuspended ? "Reactivar" : "Suspender"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400">
                      No se encontraron usuarios.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Modal
          isOpen={Boolean(editingUser)}
          onClose={() => setEditingUser(null)}
          title="Gestionar Roles"
          subtitle={`Usuario: ${editingUser?.fullName || ""}`}
          maxWidth="md"
        >
          {editingUser && (
            <div className="space-y-3">
              {allAvailableRoles.map(({ role, label, desc }) => {
                const isActive = editingUser.roles.includes(role);
                return (
                  <div
                    key={role}
                    className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                      isActive ? "bg-emerald-50/50 border-emerald-200" : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-slate-900">{label}</p>
                      <p className="text-[11px] text-slate-500">{desc}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={isActive ? "danger" : "primary"}
                      disabled={isUpdatingRole}
                      onClick={() => handleToggleRole(editingUser, role, isActive)}
                    >
                      {isActive ? "Quitar" : "Asignar"}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Modal>
      </div>
    </AdminLayout>
  );
}
