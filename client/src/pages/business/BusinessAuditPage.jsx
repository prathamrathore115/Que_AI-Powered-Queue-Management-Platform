import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShieldAlert, ShieldCheck, ArrowLeft, RefreshCw,
  Search, Calendar, User, Info, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import api from '@/lib/api';

export default function BusinessAuditPage() {
  const { businessId } = useParams();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEntity, setSelectedEntity] = useState('All');

  const fetchLogs = async () => {
    if (!businessId) return;
    setLoading(true);
    try {
      const res = await api.get(`/businesses/${businessId}/audit`);
      setLogs(res.data || []);
    } catch (err) {
      console.error('Failed to load audit logs', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [businessId]);

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.actor?.email && log.actor.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (log.actor?.name && log.actor.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesEntity = selectedEntity === 'All' || log.entityType === selectedEntity;
    return matchesSearch && matchesEntity;
  });

  const entities = ['All', ...new Set(logs.map((l) => l.entityType).filter(Boolean))];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* ── Top Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[hsl(var(--border))]">
        <div>
          <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] mb-1">
            <Link to={`/biz/${businessId}`} className="hover:text-[hsl(var(--foreground))] flex items-center gap-1">
              <ArrowLeft size={12} /> Business Dashboard
            </Link>
            <span>/</span>
            <span>Audit Trail</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Security & Audit Log</h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            Immutable, append-only log of all administrative actions, staff invitations, and settings updates.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={fetchLogs} disabled={loading} className="gap-1.5 text-xs">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh Logs
        </Button>
      </div>

      {/* ── Filter Bar ── */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
          <Input
            placeholder="Search by action, email, or user..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10 text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {entities.map((ent) => (
            <Button
              key={ent}
              variant={selectedEntity === ent ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedEntity(ent)}
              className="text-xs h-8 px-3 rounded-full shrink-0 capitalize"
            >
              {ent}
            </Button>
          ))}
        </div>
      </div>

      {/* ── Logs Timeline / Table ── */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-[hsl(var(--muted-foreground))]">
          <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
          <p className="text-sm">Fetching audit records...</p>
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="rounded-[var(--radius-3xl)] border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card)/0.5)] p-12 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
            <ShieldCheck size={28} />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="text-base font-bold">No audit entries found</h3>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">
              {searchQuery ? 'No events matched your filter criteria.' : 'Audit logs will record here as changes occur.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="border border-[hsl(var(--border))] rounded-2xl overflow-hidden bg-[hsl(var(--card))]">
          <div className="divide-y divide-[hsl(var(--border))]">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[hsl(var(--muted)/0.2)] transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono text-xs font-bold text-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.08)] px-2.5 py-1 rounded-md">
                      {log.action}
                    </span>
                    <Badge variant="outline" className="text-[10px] uppercase font-mono">
                      {log.entityType}
                    </Badge>
                  </div>

                  <p className="text-xs text-[hsl(var(--muted-foreground))] flex items-center gap-2 flex-wrap">
                    <span className="flex items-center gap-1 text-[hsl(var(--foreground))] font-medium">
                      <User size={12} /> {log.actor?.name || log.actor?.email || 'System Operation'}
                    </span>
                    {log.actor?.email && (
                      <span className="text-[11px] font-mono opacity-70">({log.actor.email})</span>
                    )}
                  </p>

                  {log.metadata && Object.keys(log.metadata).length > 0 && (
                    <div className="mt-2 p-2 rounded bg-[hsl(var(--muted)/0.4)] text-[10px] font-mono text-[hsl(var(--muted-foreground))] max-w-xl overflow-x-auto">
                      {JSON.stringify(log.metadata)}
                    </div>
                  )}
                </div>

                <div className="text-left sm:text-right text-xs text-[hsl(var(--muted-foreground))] shrink-0 font-mono">
                  <div className="flex sm:justify-end items-center gap-1">
                    <Calendar size={12} />
                    <span>{new Date(log.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="text-[11px] opacity-75 mt-0.5">
                    {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
