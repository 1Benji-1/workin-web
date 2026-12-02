import React from "react";
import { RoleGuard } from "./RoleGuard";

interface SuperAdminGuardProps {
  children: React.ReactNode;
}

/**
 * Restringe el acceso exclusivamente al rol SuperAdmin ('admin').
 * El rol 'soporte' es redirigido al resumen del backoffice (/admin).
 */
export function SuperAdminGuard({ children }: SuperAdminGuardProps) {
  return (
    <RoleGuard allowedRoles={["admin"]} redirectTo="/admin">
      {children}
    </RoleGuard>
  );
}
