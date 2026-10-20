import { useState } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  ShieldCheck, LayoutDashboard, Building2, Users, ShieldAlert,
  FileText, LogOut, Menu, X, ArrowLeft, Activity, Server
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/stores/authStore';

export default function AdminShell() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Overview', path: '/admin', icon: LayoutDashboard },
    { label: 'Tenants & Businesses', path: '/admin/businesses', icon: Building2 },
    { label: 'User Directory', path: '/admin/users', icon: Users },
    { label: 'Content Moderation', path: '/admin/moderation', icon: ShieldAlert },
    { label: 'Platform Audit Log', path: '/admin/audit', icon: FileText },
  ];

  return (
    <div className="min-h-screen flex bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      {/* ── Sidebar (Desktop) ── */}
      <aside className="hidden lg:flex w-64 flex-col border-r border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <div className="h-16 flex items-center justify-between px-6 border-b border-[hsl(var(--border))]">
          <Link to="/admin" className="flex items-center gap-2 font-black text-lg tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-600 text-white font-black text-sm">
              <ShieldCheck size={18} />
            </span>
            <span>Que Admin</span>
          </Link>
          <Badge variant="outline" className="text-[10px] bg-rose-500/10 text-rose-500 border-rose-500/30">
            ROOT
          </Badge>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 font-semibold shadow-sm'
                    : 'text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--accent))] hover:text-[hsl(var(--foreground))]'
                }`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer info & Logout */}
        <div className="p-4 border-t border-[hsl(var(--border))] space-y-3">
          <div className="flex items-center justify-between text-xs text-[hsl(var(--muted-foreground))]">
            <span className="flex items-center gap-1.5 font-mono text-[10px]">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              SYSTEM ACTIVE
            </span>
            <ThemeToggle />
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="text-xs bg-rose-600 text-white">
                  {user?.name?.slice(0, 2).toUpperCase() || 'AD'}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold truncate">{user?.name || 'Admin'}</p>
                <p className="text-[10px] text-[hsl(var(--muted-foreground))] truncate">Platform Superuser</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-[hsl(var(--muted-foreground))] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
              title="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main Layout Column ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Header */}
        <header className="lg:hidden h-16 border-b border-[hsl(var(--border))] flex items-center justify-between px-4 bg-[hsl(var(--card))]">
          <Link to="/admin" className="flex items-center gap-2 font-bold text-base">
            <ShieldCheck size={20} className="text-rose-600" />
            <span>Que Admin</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={() => setSidebarOpen(!sidebarOpen)}>
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </Button>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {sidebarOpen && (
          <div className="lg:hidden p-4 border-b border-[hsl(var(--border))] bg-[hsl(var(--card))] space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-[hsl(var(--foreground))]"
              >
                <item.icon size={18} />
                <span>{item.label}</span>
              </Link>
            ))}
            <div className="pt-2 border-t border-[hsl(var(--border))]">
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 text-xs text-rose-500 py-1"
              >
                <LogOut size={14} /> Sign out
              </button>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
