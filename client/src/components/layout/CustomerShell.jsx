import { useState } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Bell, User, LogOut, Ticket, Calendar, Heart, Settings,
  AlertTriangle, Menu, X, Search
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuthStore } from '@/stores/authStore';
import api from '@/lib/api';

export default function CustomerShell() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendSent, setResendSent] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleResendVerification = async () => {
    setResending(true);
    try {
      await api.post('/auth/resend-verification');
      setResendSent(true);
      setTimeout(() => setResendSent(false), 5000);
    } catch {
      // Ignore
    } finally {
      setResending(false);
    }
  };

  const navLinks = [
    { label: 'Home', path: '/app', icon: User },
    { label: 'Find Services', path: '/search', icon: Search },
    { label: 'Tickets', path: '/app/tickets', icon: Ticket },
    { label: 'Bookings', path: '/app/bookings', icon: Calendar },
    { label: 'Favorites', path: '/app/favorites', icon: Heart },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      {/* ── Soft Banner for Unverified Email (PRD Section 10.2) ── */}
      {user && !user.isEmailVerified && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2.5 text-xs text-amber-600 dark:text-amber-400 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle size={15} className="shrink-0" />
            <span>
              Please verify your email address (<strong>{user.email}</strong>) to unlock all features.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleResendVerification}
              disabled={resending || resendSent}
              className="font-semibold underline hover:text-amber-700 dark:hover:text-amber-300 disabled:opacity-50"
            >
              {resendSent ? '✓ Email Sent!' : resending ? 'Sending...' : 'Resend Email'}
            </button>
            <Link to="/dev/mailbox" className="font-semibold underline">
              Open Dev Mailbox
            </Link>
          </div>
        </div>
      )}

      {/* ── Top Navbar ── */}
      <header className="sticky top-0 z-40 border-b border-[hsl(var(--border))] bg-[hsl(var(--card)/0.8)] backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link to="/app" className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-[hsl(var(--primary))] flex items-center justify-center font-bold text-white shadow-sm">
                Q
              </div>
              <span className="font-extrabold text-lg tracking-tight">Que</span>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`px-3 py-1.5 rounded-[var(--radius-md)] text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[hsl(var(--muted))] text-[hsl(var(--foreground))]'
                        : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Header Utilities */}
          <div className="flex items-center gap-3">
            {/* Notification Bell Stub */}
            <Link
              to="/app/notifications"
              className="relative p-2 rounded-full hover:bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] transition-colors"
              title="Notifications"
            >
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[hsl(var(--primary))] ring-2 ring-[hsl(var(--background))]" />
            </Link>

            <ThemeToggle />

            {/* User Dropdown Menu */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-1 rounded-full hover:ring-2 hover:ring-[hsl(var(--ring))] transition-all focus:outline-none"
              >
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))] font-bold text-xs">
                    {user?.name?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
              </button>

              {userMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-[var(--radius-xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-2 shadow-[var(--shadow-xl)] z-50 text-sm space-y-1"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <div className="p-2 border-b border-[hsl(var(--border))]">
                    <p className="font-semibold truncate">{user?.name}</p>
                    <p className="text-xs text-[hsl(var(--muted-foreground))] truncate">{user?.email}</p>
                    <Badge variant="outline" className="text-[10px] uppercase font-mono mt-1">
                      {user?.globalRole}
                    </Badge>
                  </div>

                  <Link
                    to="/app/profile"
                    className="flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-md)] hover:bg-[hsl(var(--muted))] transition-colors"
                  >
                    <Settings size={15} />
                    <span>Profile & Settings</span>
                  </Link>

                  {user?.globalRole === 'business_owner' && (
                    <Link
                      to="/biz"
                      className="flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-md)] hover:bg-[hsl(var(--muted))] transition-colors text-[hsl(var(--primary))]"
                    >
                      <User size={15} />
                      <span>Business Portal</span>
                    </Link>
                  )}

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-md)] hover:bg-[hsl(var(--destructive)/0.1)] text-[hsl(var(--destructive))] transition-colors"
                  >
                    <LogOut size={15} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-[hsl(var(--muted-foreground))]"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[hsl(var(--border))] p-4 bg-[hsl(var(--card))] space-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium hover:bg-[hsl(var(--muted))]"
              >
                <link.icon size={16} />
                <span>{link.label}</span>
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* ── Main Screen Outlet ── */}
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>
    </div>
  );
}
