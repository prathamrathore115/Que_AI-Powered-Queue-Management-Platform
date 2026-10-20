import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket, Clock, Loader2, Sparkles, ExternalLink
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { StatusPill } from '@/components/ui/StatusPill';
import api from '@/lib/api';

export default function CustomerTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMyTickets() {
      try {
        const res = await api.get('/queue-entries/my');
        setTickets(res.data || []);
      } catch (err) {
        console.error('Failed to load tickets', err);
      } finally {
        setLoading(false);
      }
    }
    fetchMyTickets();
  }, []);

  const activeTickets = tickets.filter((t) => ['waiting', 'called', 'serving'].includes(t.status));
  const pastTickets = tickets.filter((t) => ['completed', 'cancelled', 'no_show'].includes(t.status));

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-[hsl(var(--muted-foreground))]">
        <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
        <p className="text-sm">Loading your tickets...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Top Header */}
      <div className="pb-4 border-b border-[hsl(var(--border))]">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">My Queue Tickets</h1>
        <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">
          Monitor your active positions in line and review past service visits.
        </p>
      </div>

      {/* ── Active Tickets ── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Sparkles size={18} className="text-[hsl(var(--primary))]" />
            Active Tickets ({activeTickets.length})
          </h2>
        </div>

        {activeTickets.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-[hsl(var(--border))] text-center space-y-3 bg-[hsl(var(--card)/0.4)]">
            <Ticket size={28} className="mx-auto text-[hsl(var(--muted-foreground))] opacity-50" />
            <div className="space-y-1">
              <h3 className="text-base font-bold">No active tickets</h3>
              <p className="text-xs text-[hsl(var(--muted-foreground))] max-w-sm mx-auto">
                You are not currently in any virtual queues. Browse businesses to join a line remotely.
              </p>
            </div>
            <Link to="/">
              <Button size="sm" variant="outline" className="text-xs">
                Explore Places
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {activeTickets.map((t) => (
              <Card
                key={t.id || t._id}
                className="border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-sm hover:border-[hsl(var(--primary))] transition-all"
              >
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-2xl font-black font-mono text-[hsl(var(--primary))]">
                        {t.ticketNumber}
                      </span>
                      <h4 className="font-bold text-sm leading-tight mt-1">
                        {t.businessId?.name || 'Business'}
                      </h4>
                      <p className="text-xs text-[hsl(var(--muted-foreground))]">
                        {t.queueId?.name || 'Queue'}
                      </p>
                    </div>

                    <StatusPill status={t.status} />
                  </div>

                  <div className="pt-2 border-t border-[hsl(var(--border))] text-xs text-[hsl(var(--muted-foreground))] space-y-1">
                    {t.assignedCounter && (
                      <p className="font-bold text-emerald-600 dark:text-emerald-400">
                        Proceed to {t.assignedCounter}
                      </p>
                    )}
                    <p className="flex items-center gap-1">
                      <Clock size={12} /> Joined at {new Date(t.joinedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>

                  <div className="pt-2">
                    <Link to={`/tracker/${t.trackerToken}`} className="w-full block">
                      <Button size="sm" className="w-full gap-1.5 text-xs">
                        Open Live Tracker <ExternalLink size={12} />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* ── Past Tickets History ── */}
      {pastTickets.length > 0 && (
        <div className="space-y-4 pt-6 border-t border-[hsl(var(--border))]">
          <h2 className="text-lg font-bold">Past Visits ({pastTickets.length})</h2>

          <div className="divide-y divide-[hsl(var(--border))] border border-[hsl(var(--border))] rounded-2xl bg-[hsl(var(--card))] overflow-hidden">
            {pastTickets.map((t) => (
              <div
                key={t.id || t._id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm">{t.ticketNumber}</span>
                    <span className="text-[hsl(var(--muted-foreground))]">&bull;</span>
                    <span className="font-semibold">{t.businessId?.name}</span>
                    <StatusPill status={t.status} />
                  </div>
                  <p className="text-[hsl(var(--muted-foreground))]">
                    {t.queueId?.name} &bull; Party of {t.partySize}
                  </p>
                </div>

                <span className="text-[11px] font-mono text-[hsl(var(--muted-foreground))] sm:text-right">
                  {new Date(t.createdAt).toLocaleDateString()} at{' '}
                  {new Date(t.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
