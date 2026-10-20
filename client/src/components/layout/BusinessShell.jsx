import { useState, useEffect, useCallback } from 'react';
import { Link, Outlet, useNavigate, useLocation, useParams } from 'react-router-dom';
import {
  LayoutDashboard, Users, Calendar, Scissors, UserCheck,
  Settings, ShieldAlert, LogOut, Menu, X, ArrowLeft,
  ChevronDown, Building2, Plus, BarChart3, Star
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Badge } from '@/components/ui/Badge';
import { StatusPill } from '@/components/ui/StatusPill';
import { useAuthStore } from '@/stores/authStore';
import api from '@/lib/api';

export default function BusinessShell() {
  const { businessId } = useParams();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [business, setBusiness] = useState(null);
  const [loadingBusiness, setLoadingBusiness] = useState(true);

  const fetchBusiness = useCallback(async () => {
    if (!businessId) {
      setLoadingBusiness(false);
      return;
    }
    try {
      const res = await api.get(`/businesses/${businessId}`);
      setBusiness(res.data);
    } catch (err) {
      console.error('Failed to load business', err);
    } finally {
      setLoadingBusiness(false);
    }
  }, [businessId]);

  useEffect(() => {
    fetchBusiness();
  }, [fetchBusiness]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const basePath = businessId ? `/biz/${businessId}` : '/biz';

  const navItems = [
    { label: 'Overview', path: basePath, icon: LayoutDashboard },
    { label: 'Queues & Console', path: `${basePath}/queues`, icon: Users },
    { label: 'Appointments', path: `${basePath}/appointments`, icon: Calendar },
    { label: 'Services', path: `${basePath}/services`, icon: Scissors },
    { label: 'Staff & Team', path: `${basePath}/staff`, icon: UserCheck },
    { label: 'Analytics', path: `${basePath}/analytics`, icon: BarChart3 },
    { label: 'Reviews', path: `${basePath}/reviews`, icon: Star },
    { label: 'Settings', path: `${basePath}/settings`, icon: Settings },
    { label: 'Audit Log', path: `${basePath}/audit`, icon: ShieldAlert },
  ];

  return (
    <div className="min-h-screen flex bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      {/* ── Sidebar (Desktop) ── */}
      <aside className="hidden lg:flex w-64 flex-col border-r border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <div className="h-16 flex items-center justify-between px-6 border-b border-[hsl(var(--border))]">
          <Link to="/biz" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-[hsl(var(--primary))] flex items-center justify-center font-bold text-white shadow-sm">
              Q
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight leading-none block">Que Business</span>
              <span className="text-[10px] text-[hsl(var(--muted-foreground))]">Management Portal</span>
            </div>
          </Link>
        </div>

        {/* Business Selector / Current Location Header */}
        <div className="p-4 border-b border-[hsl(var(--border))]">
          <div className="p-3 rounded-xl bg-[hsl(var(--muted)/0.6)] border border-[hsl(var(--border))] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold truncate">
                {business?.name || (loadingBusiness ? 'Loading...' : 'Select Business')}
              </span>
              {business?.status ? (
                <StatusPill status={business.status} />
              ) : (
                <Badge variant="outline" className="text-[10px]">
                  Portal
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-[hsl(var(--muted-foreground))] truncate">
              {business?.category ? `${business.category} • ` : ''}
              {business?.address?.city || 'No location set'}
            </p>

            <div className="pt-1.5 border-t border-[hsl(var(--border)/0.7)] flex items-center justify-between text-[11px]">
              <Link
                to="/biz"
                className="text-[hsl(var(--primary))] hover:underline flex items-center gap-1 font-medium"
              >
                Switch <ChevronDown size={12} />
              </Link>
              <Link
                to="/biz/onboarding"
                className="text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] flex items-center gap-0.5"
                title="Add Another Location"
              >
                <Plus size={11} /> New
              </Link>
            </div>
          </div>
        </div>

        {/* Nav Items */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.path}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-[var(--radius-lg)] text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))] font-semibold'
                    : 'text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]'
                }`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-[hsl(var(--border))] space-y-2">
          <Link
            to="/app"
            className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] transition-colors px-2 py-1.5"
          >
            <ArrowLeft size={14} /> Back to Customer View
          </Link>
          <div className="flex items-center justify-between pt-2 border-t border-[hsl(var(--border))]">
            <div className="flex items-center gap-2.5">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))] text-xs font-bold">
                  {user?.name?.charAt(0) || 'B'}
                </AvatarFallback>
              </Avatar>
              <div className="truncate max-w-[100px]">
                <p className="text-xs font-semibold truncate leading-none">{user?.name}</p>
                <p className="text-[10px] text-[hsl(var(--muted-foreground))] uppercase font-mono mt-0.5">
                  {user?.role || 'Staff'}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-[hsl(var(--foreground-subtle))] hover:text-[hsl(var(--destructive))] transition-colors"
              title="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Mobile Sidebar Drawer ── */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 bg-[hsl(var(--card))] flex flex-col z-10">
            <div className="h-16 flex items-center justify-between px-6 border-b border-[hsl(var(--border))]">
              <span className="font-bold">Que Business</span>
              <button onClick={() => setSidebarOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm hover:bg-[hsl(var(--muted))]"
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* ── Main Content Area ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 border-b border-[hsl(var(--border))] bg-[hsl(var(--card)/0.8)] backdrop-blur-xl px-4 sm:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-[hsl(var(--muted-foreground))]"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <Building2 size={16} className="text-[hsl(var(--primary))] hidden sm:inline" />
              <h2 className="text-sm font-bold truncate">
                {business?.name || 'Business Workspace'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8">
          <Outlet context={{ business, reloadBusiness: fetchBusiness, user }} />
        </main>
      </div>
    </div>
  );
}
