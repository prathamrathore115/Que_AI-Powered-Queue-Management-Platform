import { useState, useEffect } from 'react';
import { Link, useParams, useOutletContext } from 'react-router-dom';
import {
  Users, Scissors, Clock, ArrowRight, ShieldCheck,
  Plus, Sparkles, ExternalLink, Calendar,
  CheckCircle2, AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { StatusPill } from '@/components/ui/StatusPill';
import api from '@/lib/api';

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export default function BusinessOverviewPage() {
  const { businessId } = useParams();
  const context = useOutletContext() || {};
  const business = context.business;

  const [services, setServices] = useState([]);
  const [members, setMembers] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      if (!businessId) return;
      try {
        const [servicesRes, membersRes, auditRes] = await Promise.allSettled([
          api.get(`/businesses/${businessId}/services`),
          api.get(`/businesses/${businessId}/members`),
          api.get(`/businesses/${businessId}/audit`),
        ]);

        if (servicesRes.status === 'fulfilled') {
          setServices(servicesRes.value.data || []);
        }
        if (membersRes.status === 'fulfilled') {
          setMembers(membersRes.value.data || []);
        }
        if (auditRes.status === 'fulfilled') {
          setRecentLogs((auditRes.value.data || []).slice(0, 5));
        }
      } catch (err) {
        console.error('Failed to load business overview data', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, [businessId]);

  // Determine current day opening status
  const currentDayName = DAYS[new Date().getDay()];
  const todaySchedule = business?.openingHours?.[currentDayName];
  const isOpenToday = todaySchedule?.isOpen ?? false;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[hsl(var(--border))]">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {business?.name || 'Business Dashboard'}
            </h1>
            {business?.status && <StatusPill status={business.status} />}
            {business?.category && (
              <Badge variant="secondary" className="capitalize text-xs">
                {business.category}
              </Badge>
            )}
          </div>
          <p className="text-sm text-[hsl(var(--muted-foreground))] flex items-center gap-2 flex-wrap">
            <span>
              {business?.address?.street
                ? `${business.address.street}, ${business.address.city || ''}`
                : 'No street address listed'}
            </span>
            {business?.slug && (
              <>
                <span>&bull;</span>
                <span className="font-mono text-xs text-[hsl(var(--primary))] flex items-center gap-1">
                  que.app/b/{business.slug}
                  <ExternalLink size={12} />
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link to={`/biz/${businessId}/services`}>
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              <Plus size={14} /> Add Service
            </Button>
          </Link>
          <Link to={`/biz/${businessId}/staff`}>
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              <Users size={14} /> Invite Staff
            </Button>
          </Link>
          <Link to={`/biz/${businessId}/settings`}>
            <Button size="sm" className="gap-1.5 text-xs">
              Settings & Hours
            </Button>
          </Link>
        </div>
      </div>

      {/* ── Status Banner (Operating Hours) ── */}
      <div
        className={`rounded-2xl p-4 border flex items-center justify-between gap-4 ${
          isOpenToday
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-900 dark:text-emerald-200'
            : 'bg-amber-500/10 border-amber-500/20 text-amber-900 dark:text-amber-200'
        }`}
      >
        <div className="flex items-center gap-3">
          {isOpenToday ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 text-amber-500 shrink-0" />
          )}
          <div>
            <p className="text-sm font-semibold">
              {isOpenToday
                ? `Open Today (${currentDayName.toUpperCase()}): ${todaySchedule?.openTime} – ${todaySchedule?.closeTime}`
                : `Closed Today (${currentDayName.toUpperCase()})`}
            </p>
            <p className="text-xs opacity-80">
              {isOpenToday
                ? 'Queue and walk-in arrivals can be accepted during operating hours.'
                : 'Configure special operating hours or holiday exceptions in Settings.'}
            </p>
          </div>
        </div>
        <Link to={`/biz/${businessId}/settings`}>
          <Button variant="ghost" size="sm" className="text-xs underline-offset-4 hover:underline">
            Edit Hours
          </Button>
        </Link>
      </div>

      {/* ── Key Metrics Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Active Queues */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider">
                Virtual Queues
              </CardDescription>
              <div className="p-2 rounded-xl bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))]">
                <Users size={16} />
              </div>
            </div>
            <CardTitle className="text-2xl font-black mt-2">
              Ready
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-xs text-[hsl(var(--muted-foreground))]">
              <span className="flex items-center gap-1">
                <Sparkles size={12} className="text-[hsl(var(--primary))]" /> M4 Queue Engine
              </span>
              <Link
                to={`/biz/${businessId}/queues`}
                className="font-medium text-[hsl(var(--primary))] hover:underline flex items-center gap-0.5"
              >
                View <ArrowRight size={12} />
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Metric 2: Services Configured */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider">
                Active Services
              </CardDescription>
              <div className="p-2 rounded-xl bg-[hsl(var(--palette-rose)/0.15)] text-[hsl(var(--palette-rose))]">
                <Scissors size={16} />
              </div>
            </div>
            <CardTitle className="text-2xl font-black mt-2">
              {loading ? '...' : services.filter((s) => s.isActive).length}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-xs text-[hsl(var(--muted-foreground))]">
              <span>{services.length} Total Services</span>
              <Link
                to={`/biz/${businessId}/services`}
                className="font-medium text-[hsl(var(--primary))] hover:underline flex items-center gap-0.5"
              >
                Manage <ArrowRight size={12} />
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Metric 3: Team Members */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider">
                Staff Members
              </CardDescription>
              <div className="p-2 rounded-xl bg-sky-500/10 text-sky-500">
                <ShieldCheck size={16} />
              </div>
            </div>
            <CardTitle className="text-2xl font-black mt-2">
              {loading ? '...' : members.length}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-xs text-[hsl(var(--muted-foreground))]">
              <span>RBAC Team Roles</span>
              <Link
                to={`/biz/${businessId}/staff`}
                className="font-medium text-[hsl(var(--primary))] hover:underline flex items-center gap-0.5"
              >
                Team <ArrowRight size={12} />
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Metric 4: Appointments Booking */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription className="text-xs font-semibold uppercase tracking-wider">
                Booking Engine
              </CardDescription>
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
                <Calendar size={16} />
              </div>
            </div>
            <CardTitle className="text-2xl font-black mt-2">
              Integrated
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-xs text-[hsl(var(--muted-foreground))]">
              <span>M6 Hybrid Slots</span>
              <Link
                to={`/biz/${businessId}/appointments`}
                className="font-medium text-[hsl(var(--primary))] hover:underline flex items-center gap-0.5"
              >
                Calendar <ArrowRight size={12} />
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Two Column Details (Services & Team Snapshot) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Services Snapshot */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))] flex flex-col justify-between">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div>
              <CardTitle className="text-lg font-bold">Services & Menu</CardTitle>
              <CardDescription className="text-xs">
                Offerings available for queues and direct booking
              </CardDescription>
            </div>
            <Link to={`/biz/${businessId}/services`}>
              <Button variant="ghost" size="sm" className="text-xs gap-1">
                View All <ArrowRight size={12} />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 flex-1">
            {services.length === 0 ? (
              <div className="text-center py-8 text-xs text-[hsl(var(--muted-foreground))] space-y-3">
                <Scissors size={28} className="mx-auto opacity-40" />
                <p>No services registered yet. Add your first service to enable tickets.</p>
                <Link to={`/biz/${businessId}/services`}>
                  <Button size="sm" variant="outline" className="text-xs">
                    + Add First Service
                  </Button>
                </Link>
              </div>
            ) : (
              services.slice(0, 4).map((service) => (
                <div
                  key={service.id || service._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[hsl(var(--muted)/0.4)] border border-[hsl(var(--border))] text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold text-sm">{service.name}</p>
                    <p className="text-[hsl(var(--muted-foreground))] flex items-center gap-2">
                      <Clock size={12} /> {service.durationMinutes} min
                      {service.bufferMinutes > 0 && ` (+${service.bufferMinutes}m buffer)`}
                    </p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="font-bold">
                      {service.price ? `$${service.price.toFixed(2)}` : 'Free'}
                    </p>
                    <Badge variant={service.isActive ? 'outline' : 'secondary'} className="text-[10px]">
                      {service.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Team Members Snapshot */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))] flex flex-col justify-between">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div>
              <CardTitle className="text-lg font-bold">Authorized Team</CardTitle>
              <CardDescription className="text-xs">
                Staff members and permission-based roles
              </CardDescription>
            </div>
            <Link to={`/biz/${businessId}/staff`}>
              <Button variant="ghost" size="sm" className="text-xs gap-1">
                View All <ArrowRight size={12} />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 flex-1">
            {members.length === 0 ? (
              <div className="text-center py-8 text-xs text-[hsl(var(--muted-foreground))] space-y-3">
                <Users size={28} className="mx-auto opacity-40" />
                <p>No team members found.</p>
              </div>
            ) : (
              members.slice(0, 4).map((m) => (
                <div
                  key={m.id || m._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[hsl(var(--muted)/0.4)] border border-[hsl(var(--border))] text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold text-sm">
                      {m.user?.name || m.user?.email || 'Invited Member'}
                    </p>
                    <p className="text-[hsl(var(--muted-foreground))] text-[11px]">
                      {m.user?.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className={`text-[10px] uppercase font-mono ${
                        m.role === 'owner'
                          ? 'border-[hsl(var(--primary))] text-[hsl(var(--primary))]'
                          : m.role === 'manager'
                          ? 'border-sky-500 text-sky-500'
                          : 'border-slate-500 text-slate-500'
                      }`}
                    >
                      {m.role}
                    </Badge>
                    <StatusPill status={m.status} />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Recent Activity / Audit Log Snapshot ── */}
      <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-lg font-bold">Security & Audit Timeline</CardTitle>
            <CardDescription className="text-xs">
              Recent tenant actions and system events recorded in append-only log
            </CardDescription>
          </div>
          <Link to={`/biz/${businessId}/audit`}>
            <Button variant="ghost" size="sm" className="text-xs gap-1">
              Full Audit History <ArrowRight size={12} />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {recentLogs.length === 0 ? (
            <p className="text-xs text-[hsl(var(--muted-foreground))] py-4 text-center">
              No recent audit events recorded. Actions taken on services, hours, and staff will appear here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between text-xs py-2 px-3 rounded-lg bg-[hsl(var(--muted)/0.3)] border border-[hsl(var(--border))]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[11px] font-bold text-[hsl(var(--primary))]">
                      {log.action}
                    </span>
                    <span className="text-[hsl(var(--muted-foreground))]">&bull;</span>
                    <span className="text-[hsl(var(--muted-foreground))]">
                      by {log.actor?.name || log.actor?.email || 'System'}
                    </span>
                  </div>
                  <span className="text-[10px] text-[hsl(var(--muted-foreground))] font-mono">
                    {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
