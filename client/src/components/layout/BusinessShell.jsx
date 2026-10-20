import { useState } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, Calendar, Scissors, UserCheck,
  BarChart3, Settings, ShieldAlert, LogOut, Menu, X, ArrowLeft
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Badge } from '@/components/ui/Badge';
import { useAuthStore } from '@/stores/authStore';

export default function BusinessShell() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Overview', path: '/biz', icon: LayoutDashboard },
    { label: 'Queues & Console', path: '/biz/queues', icon: Users },
    { label: 'Appointments', path: '/biz/appointments', icon: Calendar },
    { label: 'Services', path: '/biz/services', icon: Scissors },
    { label: 'Staff & Team', path: '/biz/staff', icon: UserCheck },
    { label: 'Analytics', path: '/biz/analytics', icon: BarChart3 },
    { label: 'Settings', path: '/biz/settings', icon: Settings },
    { label: 'Audit Log', path: '/biz/audit', icon: ShieldAlert },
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

        {/* Business Selector Header */}
        <div className="p-4 border-b border-[hsl(var(--border))]">
          <div className="p-3 rounded-xl bg-[hsl(var(--muted)/0.6)] border border-[hsl(var(--border))]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold truncate">Metro Health Clinic</span>
              <Badge variant="outline" className="text-[10px] text-emerald-500 border-emerald-500/30">Active</Badge>
            </div>
            <p className="text-[11px] text-[hsl(var(--muted-foreground))]">Express Clinic &bull; Boston, MA</p>
          </div>
        </div>

        {/* Nav Items */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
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
                <p className="text-[10px] text-[hsl(var(--muted-foreground))] uppercase font-mono mt-0.5">Owner</p>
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
                    key={item.path}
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
            <h2 className="text-base font-bold capitalize">
              {location.pathname.split('/').pop() || 'Overview'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
