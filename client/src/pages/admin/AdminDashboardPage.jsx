import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, Users, UsersRound, Calendar, ShieldAlert,
  Server, RefreshCw, CheckCircle2, Clock, AlertTriangle, ArrowRight
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import api from '@/lib/api';

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/summary');
      setSummary(res.data);
    } catch (err) {
      console.error('Failed to load admin summary', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Platform Command Center</h1>
            <Badge className="bg-rose-600 text-white text-xs">ROOT ACCESS</Badge>
          </div>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">
            Real-time multi-tenant monitoring, tenant governance, and system telemetry (PRD Section 11.11).
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={fetchSummary} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh Stats
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Businesses */}
        <Card className="rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-[hsl(var(--muted-foreground))]">Total Businesses</CardTitle>
            <Building2 className="w-4 h-4 text-[hsl(var(--primary))]" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">{summary?.tenants?.total || 0}</div>
                <div className="flex items-center gap-2 mt-1 text-xs text-[hsl(var(--muted-foreground))]">
                  <span className="text-emerald-500 font-semibold">{summary?.tenants?.active || 0} active</span>
                  <span>•</span>
                  <span className="text-amber-500 font-semibold">{summary?.tenants?.pending || 0} pending</span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Users Count */}
        <Card className="rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-[hsl(var(--muted-foreground))]">Platform Users</CardTitle>
            <Users className="w-4 h-4 text-[hsl(var(--primary))]" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">{summary?.users?.total || 0}</div>
                <div className="flex items-center gap-2 mt-1 text-xs text-[hsl(var(--muted-foreground))]">
                  <span>{summary?.users?.customers || 0} customers</span>
                  <span>•</span>
                  <span>{summary?.users?.businessOwners || 0} owners</span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Entries Today */}
        <Card className="rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-[hsl(var(--muted-foreground))]">Queue Tickets Today</CardTitle>
            <UsersRound className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold">{summary?.operations?.entriesToday || 0}</div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  Across {summary?.operations?.totalQueues || 0} live virtual queues
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Flagged Content */}
        <Card className="rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-[hsl(var(--muted-foreground))]">Flagged Content</CardTitle>
            <ShieldAlert className="w-4 h-4 text-rose-500" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <>
                <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                  {summary?.moderation?.flaggedReviewsCount || 0}
                </div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  Reviews awaiting moderation
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link to="/admin/businesses" className="group">
          <Card className="h-full rounded-2xl hover:border-[hsl(var(--primary))] transition-all">
            <CardHeader>
              <CardTitle className="text-base flex items-center justify-between">
                <span>Manage Businesses</span>
                <ArrowRight size={16} className="text-[hsl(var(--muted-foreground))] group-hover:translate-x-1 transition-transform" />
              </CardTitle>
              <CardDescription>
                Review onboarding applications, activate, suspend, or audit multi-tenant businesses.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link to="/admin/users" className="group">
          <Card className="h-full rounded-2xl hover:border-[hsl(var(--primary))] transition-all">
            <CardHeader>
              <CardTitle className="text-base flex items-center justify-between">
                <span>User Directory</span>
                <ArrowRight size={16} className="text-[hsl(var(--muted-foreground))] group-hover:translate-x-1 transition-transform" />
              </CardTitle>
              <CardDescription>
                Manage user accounts, assign roles, inspect security states, or deactivate users.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link to="/admin/moderation" className="group">
          <Card className="h-full rounded-2xl hover:border-[hsl(var(--primary))] transition-all">
            <CardHeader>
              <CardTitle className="text-base flex items-center justify-between">
                <span>Content Moderation</span>
                <ArrowRight size={16} className="text-[hsl(var(--muted-foreground))] group-hover:translate-x-1 transition-transform" />
              </CardTitle>
              <CardDescription>
                Audit flagged reviews, hide abusive language, and protect platform reputation.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
      </div>

      {/* System Health Telemetry */}
      <Card className="rounded-2xl border-[hsl(var(--border))]">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Server className="w-4 h-4 text-blue-500" />
            Infrastructure & System Telemetry
          </CardTitle>
          <CardDescription>
            Current runtime environment and database connection state
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-20 w-full" />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="p-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]">
                <span className="text-[hsl(var(--muted-foreground))] block">MongoDB Connection:</span>
                <span className="font-bold text-emerald-500 flex items-center gap-1.5 mt-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {summary?.system?.databaseConnected ? 'Connected & Healthy' : 'Disconnected'}
                </span>
              </div>

              <div className="p-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]">
                <span className="text-[hsl(var(--muted-foreground))] block">Node Heap Memory:</span>
                <span className="font-bold font-mono text-[hsl(var(--foreground))] block mt-1">
                  {summary?.system?.memoryUsageMb || 0} MB
                </span>
              </div>

              <div className="p-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]">
                <span className="text-[hsl(var(--muted-foreground))] block">Process Uptime:</span>
                <span className="font-bold font-mono text-[hsl(var(--foreground))] block mt-1">
                  {summary?.system?.uptimeSeconds ? `${Math.round(summary.system.uptimeSeconds / 60)} mins` : 'N/A'}
                </span>
              </div>

              <div className="p-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]">
                <span className="text-[hsl(var(--muted-foreground))] block">Node Engine:</span>
                <span className="font-bold font-mono text-[hsl(var(--foreground))] block mt-1">
                  {summary?.system?.nodeVersion || process.version}
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
