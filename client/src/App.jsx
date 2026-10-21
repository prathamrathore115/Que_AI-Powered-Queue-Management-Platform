import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/hooks/useTheme';
import { useAuthStore } from '@/stores/authStore';

// Public & Landing
import LandingPage from '@/pages/landing/LandingPage';
import NotFoundPage from '@/pages/NotFoundPage';
import TicketTrackerPage from '@/pages/tracker/TicketTrackerPage';
import QueueDisplayPage from '@/pages/display/QueueDisplayPage';
import SearchPage from '@/pages/discovery/SearchPage';
import BusinessPublicPage from '@/pages/public/BusinessPublicPage';

// Auth Pages
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage';
import VerifyEmailPage from '@/pages/auth/VerifyEmailPage';
import AcceptInvitationPage from '@/pages/auth/AcceptInvitationPage';

// Dev Pages
import DevMailboxPage from '@/pages/dev/DevMailboxPage';
import ComponentGallery from '@/pages/gallery/ComponentGallery';

// Layout Shells & Guards
import CustomerShell from '@/components/layout/CustomerShell';
import BusinessShell from '@/components/layout/BusinessShell';
import AdminShell from '@/components/layout/AdminShell';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';

// Customer Pages
import CustomerHomePage from '@/pages/customer/CustomerHomePage';
import ProfilePage from '@/pages/customer/ProfilePage';
import CustomerTicketsPage from '@/pages/customer/CustomerTicketsPage';
import CustomerNotificationsPage from '@/pages/customer/CustomerNotificationsPage';
import CustomerBookingsPage from '@/pages/customer/CustomerBookingsPage';
import CustomerFavoritesPage from '@/pages/customer/CustomerFavoritesPage';
import AppointmentBookingPage from '@/pages/booking/AppointmentBookingPage';

// Business Pages
import BusinessSelectorPage from '@/pages/business/BusinessSelectorPage';
import BusinessOnboardingPage from '@/pages/business/BusinessOnboardingPage';
import BusinessOverviewPage from '@/pages/business/BusinessOverviewPage';
import BusinessServicesPage from '@/pages/business/BusinessServicesPage';
import BusinessStaffPage from '@/pages/business/BusinessStaffPage';
import BusinessSettingsPage from '@/pages/business/BusinessSettingsPage';
import BusinessAuditPage from '@/pages/business/BusinessAuditPage';
import BusinessQueueConsolePage from '@/pages/business/BusinessQueueConsolePage';
import BusinessAppointmentsPage from '@/pages/business/BusinessAppointmentsPage';
import BusinessAnalyticsPage from '@/pages/business/BusinessAnalyticsPage';
import BusinessReviewsPage from '@/pages/business/BusinessReviewsPage';

// Admin Pages
import AdminDashboardPage from '@/pages/admin/AdminDashboardPage';
import AdminBusinessesPage from '@/pages/admin/AdminBusinessesPage';
import AdminUsersPage from '@/pages/admin/AdminUsersPage';
import AdminModerationPage from '@/pages/admin/AdminModerationPage';
import AdminAuditPage from '@/pages/admin/AdminAuditPage';

import ErrorBoundary from '@/components/common/ErrorBoundary';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  const initAuth = useAuthStore((state) => state.init);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="system">
        <ErrorBoundary>
          <BrowserRouter>
            <Routes>
            {/* ── Public Routes ── */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
            <Route path="/invite/:token" element={<AcceptInvitationPage />} />
            <Route path="/tracker/:trackerToken" element={<TicketTrackerPage />} />
            <Route path="/display/:queueId" element={<QueueDisplayPage />} />
            <Route path="/book/:businessId" element={<AppointmentBookingPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/b/:slug" element={<BusinessPublicPage />} />

            {/* ── Development Routes ── */}
            <Route path="/dev/mailbox" element={<DevMailboxPage />} />
            <Route path="/dev/gallery" element={<ComponentGallery />} />

            {/* ── Authenticated Customer Area ── */}
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <CustomerShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<CustomerHomePage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="tickets" element={<CustomerTicketsPage />} />
              <Route path="bookings" element={<CustomerBookingsPage />} />
              <Route path="favorites" element={<CustomerFavoritesPage />} />
              <Route path="notifications" element={<CustomerNotificationsPage />} />
            </Route>

            {/* ── Business Portal Selector & Onboarding ── */}
            <Route
              path="/biz"
              element={
                <ProtectedRoute>
                  <BusinessSelectorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/biz/onboarding"
              element={
                <ProtectedRoute>
                  <BusinessOnboardingPage />
                </ProtectedRoute>
              }
            />

            {/* Fallback redirects for legacy links without businessId */}
            <Route path="/biz/services" element={<Navigate to="/biz" replace />} />
            <Route path="/biz/staff" element={<Navigate to="/biz" replace />} />
            <Route path="/biz/settings" element={<Navigate to="/biz" replace />} />
            <Route path="/biz/audit" element={<Navigate to="/biz" replace />} />
            <Route path="/biz/queues" element={<Navigate to="/biz" replace />} />
            <Route path="/biz/appointments" element={<Navigate to="/biz" replace />} />

            {/* ── Business Workspace Shell ── */}
            <Route
              path="/biz/:businessId"
              element={
                <ProtectedRoute>
                  <BusinessShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<BusinessOverviewPage />} />
              <Route path="queues" element={<BusinessQueueConsolePage />} />
              <Route path="services" element={<BusinessServicesPage />} />
              <Route path="staff" element={<BusinessStaffPage />} />
              <Route path="settings" element={<BusinessSettingsPage />} />
              <Route path="audit" element={<BusinessAuditPage />} />
              <Route path="appointments" element={<BusinessAppointmentsPage />} />
              <Route path="analytics" element={<BusinessAnalyticsPage />} />
              <Route path="reviews" element={<BusinessReviewsPage />} />
            </Route>

            {/* ── Admin Control Center (Milestone 9) ── */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="businesses" element={<AdminBusinessesPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="moderation" element={<AdminModerationPage />} />
              <Route path="audit" element={<AdminAuditPage />} />
            </Route>

            {/* ── Catch-All 404 ── */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
        </ErrorBoundary>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
