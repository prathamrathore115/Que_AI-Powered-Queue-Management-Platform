import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/hooks/useTheme';
import { useAuthStore } from '@/stores/authStore';

// Public & Landing
import LandingPage from '@/pages/landing/LandingPage';
import NotFoundPage from '@/pages/NotFoundPage';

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
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';

// Customer Pages
import CustomerHomePage from '@/pages/customer/CustomerHomePage';
import ProfilePage from '@/pages/customer/ProfilePage';

// Business Pages
import BusinessSelectorPage from '@/pages/business/BusinessSelectorPage';
import BusinessOnboardingPage from '@/pages/business/BusinessOnboardingPage';
import BusinessOverviewPage from '@/pages/business/BusinessOverviewPage';
import BusinessServicesPage from '@/pages/business/BusinessServicesPage';
import BusinessStaffPage from '@/pages/business/BusinessStaffPage';
import BusinessSettingsPage from '@/pages/business/BusinessSettingsPage';
import BusinessAuditPage from '@/pages/business/BusinessAuditPage';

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
              <Route
                path="tickets"
                element={
                  <div className="max-w-7xl mx-auto px-4 py-8">
                    <h2 className="text-2xl font-bold mb-4">My Tickets</h2>
                    <p className="text-sm text-[hsl(var(--muted-foreground))]">
                      Active tickets & history will appear here. Full queue interaction in M4.
                    </p>
                  </div>
                }
              />
              <Route
                path="bookings"
                element={
                  <div className="max-w-7xl mx-auto px-4 py-8">
                    <h2 className="text-2xl font-bold mb-4">My Bookings</h2>
                    <p className="text-sm text-[hsl(var(--muted-foreground))]">
                      Scheduled appointments will appear here. Booking engine in M6.
                    </p>
                  </div>
                }
              />
              <Route
                path="favorites"
                element={
                  <div className="max-w-7xl mx-auto px-4 py-8">
                    <h2 className="text-2xl font-bold mb-4">Favorite Businesses</h2>
                    <p className="text-sm text-[hsl(var(--muted-foreground))]">
                      Your saved places for one-tap queue joining.
                    </p>
                  </div>
                }
              />
              <Route
                path="notifications"
                element={
                  <div className="max-w-7xl mx-auto px-4 py-8">
                    <h2 className="text-2xl font-bold mb-4">Notification Center</h2>
                    <p className="text-sm text-[hsl(var(--muted-foreground))]">
                      Real-time alerts and ticket status notifications.
                    </p>
                  </div>
                }
              />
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
              <Route path="services" element={<BusinessServicesPage />} />
              <Route path="staff" element={<BusinessStaffPage />} />
              <Route path="settings" element={<BusinessSettingsPage />} />
              <Route path="audit" element={<BusinessAuditPage />} />
              <Route
                path="queues"
                element={
                  <div className="space-y-4">
                    <h1 className="text-2xl font-bold">Queues & Operating Console</h1>
                    <p className="text-sm text-[hsl(var(--muted-foreground))]">
                      Virtual queue configuration, counter routing, ticket calling, and walk-in controls. Arriving in Milestone 4.
                    </p>
                  </div>
                }
              />
              <Route
                path="appointments"
                element={
                  <div className="space-y-4">
                    <h1 className="text-2xl font-bold">Appointments Calendar</h1>
                    <p className="text-sm text-[hsl(var(--muted-foreground))]">
                      Daily and weekly calendar scheduling view. Arriving in Milestone 6.
                    </p>
                  </div>
                }
              />
              <Route
                path="analytics"
                element={
                  <div className="space-y-4">
                    <h1 className="text-2xl font-bold">Analytics & Reports</h1>
                    <p className="text-sm text-[hsl(var(--muted-foreground))]">
                      Wait times, throughput metrics, peak hours, and staff performance. Arriving in Milestone 8.
                    </p>
                  </div>
                }
              />
            </Route>

            {/* Redirect /search to landing hero search or placeholder */}
            <Route path="/search" element={<Navigate to="/" replace />} />

            {/* ── Catch-All 404 ── */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
