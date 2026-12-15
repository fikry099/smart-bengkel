import React from 'react';
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Layouts
import { MainLayout } from '../components/layout/MainLayout';
import { CustomerLayout } from '../components/layout/CustomerLayout';

// Customer Pages (PWA)
import { LandingPage } from '../pages/customer/landing/page';
import { CustomerAuthPage } from '../pages/customer/auth/page';
import { CustomerHomePage } from '../pages/customer/home/page';
import { CustomerServicePage } from '../pages/customer/service/page';
import { CustomerHistoryPage } from '../pages/customer/history/page';
import { CustomerAccountPage } from '../pages/customer/account/page';

// Admin POS Pages
import { LoginPage as AdminLoginPage } from '../pages/admin/auth/page';
import { DashboardPage as AdminDashboardPage } from '../pages/admin/dashboard/page';
import { ReceptionPage as AdminReceptionPage } from '../pages/admin/reception/page';
import { WorkshopPage as AdminWorkshopPage } from '../pages/admin/workshop/page';
import { WorkshopDetailPage } from '../pages/admin/workshop/DetailPage';
import { ServiceApprovalPage } from '../pages/admin/workshop/ServiceApprovalPage';
import { PaymentPage } from '../pages/admin/workshop/PaymentPage';
import { HistoryPage } from '../pages/admin/history/page';
import { InventoryPage as AdminInventoryPage } from '../pages/admin/inventory/page';
import { SalesPage as AdminSalesPage } from '../pages/admin/sales/page';
import { SalesHistoryPage as AdminSalesHistoryPage } from '../pages/admin/sales/history/page';
import { FinancePage as AdminFinancePage } from '../pages/admin/finance/page';

const LegacyWorkshopHistoryRedirect: React.FC = () => {
  const location = useLocation();
  return <Navigate to={`/auth-admin/history${location.search}`} replace />;
};

const AdminArea: React.FC = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <MainLayout /> : <Outlet />;
};

const AdminIndexRoute: React.FC = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated
    ? <Navigate to="dashboard" replace />
    : <AdminLoginPage />;
};

const RequireAdmin: React.FC = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated
    ? <Outlet />
    : <Navigate to="/auth-admin" replace />;
};

const LegacyAdminRedirect: React.FC = () => {
  const location = useLocation();
  const path = location.pathname.replace(/^\/admin(?=\/|$)/, '/auth-admin');
  return <Navigate to={`${path}${location.search}${location.hash}`} replace />;
};

export const AppRoutes: React.FC = () => {
  const { isCustomerAuthenticated } = useAuth();

  return (
    <Routes>
      {/* 1. PUBLIC LANDING PAGE */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/layanan" element={<LandingPage />} />
      <Route path="/keunggulan" element={<LandingPage />} />
      <Route path="/alur-servis" element={<LandingPage />} />
      <Route path="/pantau-servis" element={<LandingPage />} />
      <Route path="/lokasi" element={<LandingPage />} />

      {/* 2. CUSTOMER PWA ROUTES */}
      <Route
        path="/auth"
        element={!isCustomerAuthenticated ? <CustomerAuthPage /> : <Navigate to="/customer/dashboard" replace />}
      />

      <Route
        path="/customer"
        element={isCustomerAuthenticated ? <CustomerLayout /> : <Navigate to="/auth" replace />}
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<CustomerHomePage />} />
        <Route path="service" element={<CustomerServicePage />} />
        <Route path="history" element={<CustomerHistoryPage />} />
        <Route path="account" element={<CustomerAccountPage />} />
      </Route>

      {/* 3. INTERNAL POS ADMIN ROUTES */}
      <Route path="/auth-admin" element={<AdminArea />}>
        <Route index element={<AdminIndexRoute />} />
        <Route element={<RequireAdmin />}>
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="reception" element={<AdminReceptionPage />} />
          <Route path="workshop" element={<AdminWorkshopPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="workshop/history" element={<LegacyWorkshopHistoryRedirect />} />
          <Route path="workshop/:id/approval" element={<ServiceApprovalPage />} />
          <Route path="workshop/:id/payment" element={<PaymentPage />} />
          <Route path="workshop/:id" element={<WorkshopDetailPage />} />
          <Route path="inventory" element={<AdminInventoryPage />} />
          <Route path="sales/history" element={<AdminSalesHistoryPage />} />
          <Route path="sales" element={<AdminSalesPage />} />
          <Route path="finance" element={<AdminFinancePage />} />
        </Route>
      </Route>

      <Route path="/login-admin" element={<Navigate to="/auth-admin" replace />} />
      <Route path="/admin/*" element={<LegacyAdminRedirect />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};