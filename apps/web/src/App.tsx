import React from "react";
import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "./shared/context/AuthContext";
import { LocaleProvider } from "./shared/context/LocaleContext";
import { CurrencyProvider } from "./shared/context/CurrencyContext";
import { Navbar } from "./shared/components/Navbar";
import { CategorySubnav } from "./shared/components/CategorySubnav";
import { Footer } from "./shared/components/Footer";
import { MobileBottomNav } from "./shared/components/MobileBottomNav";
import { RoleGuard } from "./shared/guards/RoleGuard";
import { ErrorBoundary } from "./shared/components/ErrorBoundary";
import { NotFoundPage } from "./features/errors/NotFoundPage";

import HomePage from "./features/home/HomePage";
import LoginPage from "./features/auth/LoginPage";
import RoleSelectionPage from "./features/auth/RoleSelectionPage";
import ClientRegisterForm from "./features/auth/ClientRegisterForm";
import FreelancerRegisterForm from "./features/auth/FreelancerRegisterForm";
import ForgotPasswordPage from "./features/auth/ForgotPasswordPage";
import ProfilePage from "./features/profile/ProfilePage";
import PublicFreelancerProfilePage from "./features/profile/PublicFreelancerProfilePage";
import OpenProjectsPage from "./features/projects/OpenProjectsPage";
import CreateProjectPage from "./features/projects/CreateProjectPage";
import ProjectDetailPage from "./features/projects/ProjectDetailPage";
import FavoritesPage from "./features/favorites/FavoritesPage";
import WalletPage from "./features/wallet/WalletPage";
import CategoryPage from "./features/categories/CategoryPage";
import ServiceDetail from "./features/services/ServiceDetail";
import ServiceForm from "./features/services/ServiceForm";
import FreelancerDashboard from "./features/freelancer-panel/FreelancerDashboard";
import { ClientDashboard } from "./features/client-panel";
import OrderRequestPage from "./features/orders/OrderRequestPage";
import OrderDetailPage from "./features/orders/OrderDetailPage";
import OrdersListPage from "./features/orders/OrdersListPage";
import DisputesQueuePage from "./features/disputes/DisputesQueuePage";
import MessagesPage from "./features/messaging/MessagesPage";
import { NotificationsPage } from "./features/notifications";
import { SupportGuard } from "./shared/guards/SupportGuard";
import { SuperAdminGuard } from "./shared/guards/SuperAdminGuard";
import {
  AdminDashboard,
  DisputesQueue,
  UserManagement,
  PaymentsOverview,
  KycApprovalQueue,
  ContentModerationPage,
  PlatformSettingsPage,
} from "./features/admin";

export default function App() {
  return (
    <ErrorBoundary>
      <LocaleProvider>
        <CurrencyProvider>
          <AuthProvider>
            <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans text-slate-900 pb-16 lg:pb-0">
              <Navbar />
              <CategorySubnav />
              <div className="flex-1">
          <Routes>
            {/* Rutas Públicas */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RoleSelectionPage />} />
            <Route path="/register/cliente" element={<ClientRegisterForm />} />
            <Route path="/register/freelancer" element={<FreelancerRegisterForm />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Marketplace: Categorías, Servicios, Proyectos Abiertos y Perfil Público */}
            <Route path="/categories" element={<CategoryPage />} />
            <Route path="/categories/:slug" element={<CategoryPage />} />
            <Route path="/services/:id" element={<ServiceDetail />} />
            <Route path="/freelancers/:id" element={<PublicFreelancerProfilePage />} />
            <Route path="/projects" element={<OpenProjectsPage />} />
            <Route path="/projects/:id" element={<ProjectDetailPage />} />

            {/* Publicar Proyecto Abierto y Favoritos (autenticado) */}
            <Route
              path="/projects/new"
              element={
                <RoleGuard allowedRoles={["cliente", "freelancer", "admin", "soporte"]}>
                  <CreateProjectPage />
                </RoleGuard>
              }
            />
            <Route
              path="/favorites"
              element={
                <RoleGuard allowedRoles={["cliente", "freelancer", "admin", "soporte"]}>
                  <FavoritesPage />
                </RoleGuard>
              }
            />
            <Route
              path="/wallet"
              element={
                <RoleGuard allowedRoles={["cliente", "freelancer", "admin", "soporte"]}>
                  <WalletPage />
                </RoleGuard>
              }
            />

            {/* Rutas protegidas para usuarios autenticados */}
            <Route
              path="/profile"
              element={
                <RoleGuard allowedRoles={["cliente", "freelancer", "admin", "soporte"]}>
                  <ProfilePage />
                </RoleGuard>
              }
            />

            {/* Dashboards por Rol */}
            <Route
              path="/client/dashboard"
              element={
                <RoleGuard allowedRoles={["cliente"]} redirectTo="/">
                  <ClientDashboard />
                </RoleGuard>
              }
            />
            <Route
              path="/freelancer/dashboard"
              element={
                <RoleGuard allowedRoles={["freelancer"]} redirectTo="/">
                  <FreelancerDashboard />
                </RoleGuard>
              }
            />

            {/* Rutas exclusivas para Freelancers (RoleGuard específico) */}
            <Route
              path="/services/new"
              element={
                <RoleGuard allowedRoles={["freelancer"]} redirectTo="/">
                  <ServiceForm />
                </RoleGuard>
              }
            />
            <Route
              path="/services/:id/edit"
              element={
                <RoleGuard allowedRoles={["freelancer"]} redirectTo="/">
                  <ServiceForm />
                </RoleGuard>
              }
            />

            {/* Rutas de Pedidos, Contratación y Acuerdos (Fase 3) */}
            <Route
              path="/services/:serviceId/order"
              element={
                <RoleGuard allowedRoles={["cliente", "freelancer", "admin", "soporte"]}>
                  <OrderRequestPage />
                </RoleGuard>
              }
            />
            <Route
              path="/orders"
              element={
                <RoleGuard allowedRoles={["cliente", "freelancer", "admin", "soporte"]}>
                  <OrdersListPage />
                </RoleGuard>
              }
            />
            <Route
              path="/orders/:id"
              element={
                <RoleGuard allowedRoles={["cliente", "freelancer", "admin", "soporte"]}>
                  <OrderDetailPage />
                </RoleGuard>
              }
            />
            <Route
              path="/disputes"
              element={
                <RoleGuard allowedRoles={["cliente", "freelancer", "admin", "soporte"]}>
                  <DisputesQueuePage />
                </RoleGuard>
              }
            />
            {/* Mensajería y Chat en Tiempo Real (Fase 7) */}
            <Route
              path="/messages"
              element={
                <RoleGuard allowedRoles={["cliente", "freelancer", "admin", "soporte"]}>
                  <MessagesPage />
                </RoleGuard>
              }
            />
            <Route
              path="/messages/:id"
              element={
                <RoleGuard allowedRoles={["cliente", "freelancer", "admin", "soporte"]}>
                  <MessagesPage />
                </RoleGuard>
              }
            />
            {/* Centro de Notificaciones (Fase 8) */}
            <Route
              path="/notifications"
              element={
                <RoleGuard allowedRoles={["cliente", "freelancer", "admin", "soporte"]}>
                  <NotificationsPage />
                </RoleGuard>
              }
            />

            {/* Panel de Soporte y Backoffice (Separación estricta Soporte vs SuperAdmin) */}
            <Route
              path="/admin"
              element={
                <SupportGuard>
                  <AdminDashboard />
                </SupportGuard>
              }
            />
            <Route
              path="/admin/kyc"
              element={
                <SupportGuard>
                  <KycApprovalQueue />
                </SupportGuard>
              }
            />
            <Route
              path="/admin/disputes"
              element={
                <SupportGuard>
                  <DisputesQueue />
                </SupportGuard>
              }
            />
            <Route
              path="/admin/moderation"
              element={
                <SupportGuard>
                  <ContentModerationPage />
                </SupportGuard>
              }
            />
            <Route
              path="/admin/payments"
              element={
                <SupportGuard>
                  <PaymentsOverview />
                </SupportGuard>
              }
            />
            <Route
              path="/admin/users"
              element={
                <SuperAdminGuard>
                  <UserManagement />
                </SuperAdminGuard>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <SuperAdminGuard>
                  <PlatformSettingsPage />
                </SuperAdminGuard>
              }
            />

            {/* Fallback 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
            </div>
            <Footer />
            <MobileBottomNav />
          </div>
          </AuthProvider>
        </CurrencyProvider>
      </LocaleProvider>
    </ErrorBoundary>
  );
}
