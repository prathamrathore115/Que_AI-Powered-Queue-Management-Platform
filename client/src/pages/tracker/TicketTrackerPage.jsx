import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  BellRing, CheckCircle2, MapPin,
  XCircle, AlertCircle, Loader2, Volume2,
  VolumeX
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { DotLine } from '@/components/ui/DotLine';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useSocket } from '@/hooks/useSocket';
import api from '@/lib/api';

export default function TicketTrackerPage() {
  const { trackerToken } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const { isConnected, joinTicketRoom, leaveTicketRoom, on } = useSocket();
  const prevStatusRef = useRef(null);

  const playChime = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    } catch {
      // Audio not allowed or user hasn't interacted
    }
  }, [soundEnabled]);

  const fetchTrackerData = useCallback(async () => {
    if (!trackerToken) return;
    try {
      const res = await api.get(`/queue-entries/tracker/${trackerToken}`);
      const freshData = res.data;
      setData(freshData);

      // Trigger alert if status transitioned to 'called'
      if (
        prevStatusRef.current &&
        prevStatusRef.current !== 'called' &&
        freshData.ticket?.status === 'called'
      ) {
        playChime();
      }
      prevStatusRef.current = freshData.ticket?.status;
      setError('');
    } catch (err) {
      setError(err.message || 'Ticket not found or tracker link expired');
    } finally {
      setLoading(false);
    }
  }, [trackerToken, playChime]);

  // Real-time socket room subscription
  useEffect(() => {
    if (!trackerToken) return;
    joinTicketRoom(trackerToken);

    const unsubCalled = on('ticket:called', (payload) => {
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          ticket: {
            ...prev.ticket,
            status: 'called',
            assignedCounter:
              payload.assignedCounter || payload.counterName || prev.ticket.assignedCounter,
          },
        };
      });
      playChime();
      fetchTrackerData();
    });

    const unsubServing = on('ticket:serving', () => {
      fetchTrackerData();
    });

    const unsubCompleted = on('ticket:completed', () => {
      fetchTrackerData();
    });

    const unsubCancelled = on('ticket:cancelled', () => {
      fetchTrackerData();
    });

    const unsubNoShow = on('ticket:no_show', () => {
      fetchTrackerData();
    });

    const unsubRecalled = on('ticket:recalled', () => {
      playChime();
      fetchTrackerData();
    });

    return () => {
      leaveTicketRoom(trackerToken);
      unsubCalled();
      unsubServing();
      unsubCompleted();
      unsubCancelled();
      unsubNoShow();
      unsubRecalled();
    };
  }, [trackerToken, joinTicketRoom, leaveTicketRoom, on, playChime, fetchTrackerData]);

  useEffect(() => {
    fetchTrackerData();
    // Fallback polling interval: 8s
    const interval = setInterval(fetchTrackerData, 8000);
    return () => clearInterval(interval);
  }, [fetchTrackerData]);

  const handleCancelTicket = async () => {
    if (!data?.ticket?.id) return;
    if (!confirm('Are you sure you want to cancel your queue ticket?')) return;
    setCancelling(true);
    try {
      await api.patch(`/queue-entries/${data.ticket.id}/transition`, { action: 'cancel' });
      await fetchTrackerData();
    } catch (err) {
      alert(err.message || 'Failed to cancel ticket');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[hsl(var(--background))] flex flex-col items-center justify-center p-4">
        <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
        <p className="text-xs text-[hsl(var(--muted-foreground))] mt-2 font-mono">Loading live ticket...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[hsl(var(--background))] flex flex-col items-center justify-center p-4 text-center">
        <div className="h-14 w-14 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mb-3">
          <AlertCircle size={28} />
        </div>
        <h2 className="text-lg font-bold">Ticket Tracker Unavailable</h2>
        <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1 max-w-sm">
          {error || 'Unable to locate ticket. The queue ticket may have expired or was cancelled.'}
        </p>
        <Link to="/" className="mt-4">
          <Button size="sm" variant="outline" className="text-xs">
            Return Home
          </Button>
        </Link>
      </div>
    );
  }

  const { ticket, queue, business, service, metrics } = data;
  const isCalled = ticket.status === 'called';
  const isServing = ticket.status === 'serving';
  const isCompleted = ticket.status === 'completed';
  const isCancelled = ticket.status === 'cancelled';
  const isNoShow = ticket.status === 'no_show';
  const isWaiting = ticket.status === 'waiting';

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] text-[hsl(var(--foreground))] flex flex-col justify-between">
      {/* Top Bar */}
      <header className="border-b border-[hsl(var(--border))] px-4 py-3 flex items-center justify-between bg-[hsl(var(--card)/0.8)] backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-[hsl(var(--primary))] flex items-center justify-center font-bold text-white text-xs">
            Q
          </div>
          <div>
            <span className="font-bold text-sm tracking-tight leading-none block">
              {business?.name || 'Que'}
            </span>
            <span className="text-[10px] text-[hsl(var(--muted-foreground))]">
              {queue?.name || 'Virtual Queue'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isConnected ? (
            <span className="inline-flex items-center gap-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[10px] text-amber-600 dark:text-amber-400 font-medium px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              Syncing
            </span>
          )}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-1.5 rounded-lg border border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
            title={soundEnabled ? 'Sound alerts enabled' : 'Sound alerts muted'}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-md w-full mx-auto px-4 py-8 flex-1 flex flex-col justify-center space-y-6">
        {/* Hidden Accessible Live Announcements for Assistive Tech */}
        <div className="sr-only" aria-live="assertive" aria-atomic="true">
          {isCalled && `Alert: Your ticket ${ticket.ticketNumber} has been called! Please proceed to ${ticket.assignedCounter || 'the counter'}.`}
          {isServing && `Status update: You are now being served at ${ticket.assignedCounter || 'the counter'}.`}
        </div>
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {isWaiting && `Queue update: You have ${metrics?.peopleAhead ?? 0} people ahead of you. Estimated wait is ${metrics?.estimatedWaitMinutes ?? 0} minutes.`}
        </div>

        {/* Called Flash Alert Banner */}
        {isCalled && (
          <div
            role="alert"
            aria-live="assertive"
            className="p-4 rounded-2xl bg-amber-500/15 border-2 border-amber-500/50 text-amber-900 dark:text-amber-200 animate-pulse text-center space-y-1 shadow-lg"
          >
            <div className="flex items-center justify-center gap-2 text-base font-black">
              <BellRing size={20} className="animate-bounce" />
              <span>YOUR TICKET HAS BEEN CALLED!</span>
            </div>
            <p className="text-xs font-semibold">
              Please proceed immediately to{' '}
              <strong className="underline text-sm font-black">
                {ticket.assignedCounter || 'the service counter'}
              </strong>
            </p>
          </div>
        )}

        {/* Serving Alert Banner */}
        {isServing && (
          <div
            role="status"
            aria-live="polite"
            className="p-4 rounded-2xl bg-emerald-500/15 border-2 border-emerald-500/50 text-emerald-900 dark:text-emerald-200 text-center space-y-1"
          >
            <div className="flex items-center justify-center gap-2 text-base font-black">
              <CheckCircle2 size={20} />
              <span>NOW SERVING</span>
            </div>
            <p className="text-xs">
              You are currently being served at{' '}
              <strong>{ticket.assignedCounter || 'Counter'}</strong>.
            </p>
          </div>
        )}

        {/* Completed / Cancelled / NoShow Banners */}
        {isCompleted && (
          <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-900 dark:text-emerald-200 text-center space-y-1">
            <CheckCircle2 size={24} className="mx-auto text-emerald-500 mb-1" />
            <h3 className="font-bold text-sm">Service Complete</h3>
            <p className="text-xs opacity-80">Thank you for visiting! Have a wonderful day.</p>
          </div>
        )}

        {isCancelled && (
          <div className="p-4 rounded-2xl bg-zinc-500/15 border border-zinc-500/30 text-zinc-900 dark:text-zinc-200 text-center space-y-1">
            <XCircle size={24} className="mx-auto text-zinc-500 mb-1" />
            <h3 className="font-bold text-sm">Ticket Cancelled</h3>
            <p className="text-xs opacity-80">This ticket has been cancelled and is no longer active.</p>
          </div>
        )}

        {isNoShow && (
          <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-900 dark:text-rose-200 text-center space-y-1">
            <AlertCircle size={24} className="mx-auto text-rose-500 mb-1" />
            <h3 className="font-bold text-sm">Marked as No-Show</h3>
            <p className="text-xs opacity-80">The counter operator called this ticket, but no arrival was recorded.</p>
          </div>
        )}

        {/* Big Ticket Card */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-xl overflow-hidden text-center">
          <CardHeader className="pb-2 pt-6">
            <CardDescription className="text-xs uppercase font-mono tracking-widest text-[hsl(var(--muted-foreground))]">
              {ticket.customerName} &bull; Party of {ticket.partySize}
            </CardDescription>
            <CardTitle className="text-6xl font-black font-mono tracking-tight text-[hsl(var(--primary))] py-3">
              {ticket.ticketNumber}
            </CardTitle>
            <div className="flex justify-center">
              <Badge
                variant="outline"
                className={`text-xs uppercase font-mono px-3 py-1 ${
                  isCalled
                    ? 'border-amber-500 text-amber-600 bg-amber-500/10 animate-pulse'
                    : isServing
                    ? 'border-emerald-500 text-emerald-600 bg-emerald-500/10'
                    : isCompleted
                    ? 'border-zinc-500 text-zinc-500'
                    : 'border-[hsl(var(--primary))] text-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.08)]'
                }`}
              >
                {ticket.status}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-6 pt-4 pb-6">
            {/* DotLine Queue Visualizer (when waiting) */}
            {isWaiting && (
              <div className="space-y-3 pt-2 pb-1 border-t border-[hsl(var(--border))]">
                <div className="flex justify-center py-2">
                  <DotLine totalAhead={metrics.peopleAhead} size="lg" />
                </div>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-[hsl(var(--muted)/0.4)] border border-[hsl(var(--border))]">
                    <span className="text-[10px] uppercase font-mono text-[hsl(var(--muted-foreground))] block">
                      People Ahead
                    </span>
                    <span className="text-2xl font-black">{metrics.peopleAhead}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[hsl(var(--muted)/0.4)] border border-[hsl(var(--border))]">
                    <span className="text-[10px] uppercase font-mono text-[hsl(var(--muted-foreground))] block">
                      Est. Wait Time
                    </span>
                    <span className="text-2xl font-black">
                      ~{metrics.estimatedWaitMinutes} <span className="text-xs font-normal">mins</span>
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Service & Details */}
            <div className="text-xs text-[hsl(var(--muted-foreground))] space-y-1.5 pt-2 border-t border-[hsl(var(--border))]">
              <div className="flex justify-between">
                <span>Service:</span>
                <strong className="text-[hsl(var(--foreground))]">{service?.name || 'General Queue'}</strong>
              </div>
              {ticket.assignedCounter && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                  <span>Assigned Counter:</span>
                  <span>{ticket.assignedCounter}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Joined At:</span>
                <span>{new Date(ticket.joinedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>

            {/* Cancel Button */}
            {isWaiting && (
              <div className="pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCancelTicket}
                  disabled={cancelling}
                  className="text-xs text-[hsl(var(--destructive))] hover:text-[hsl(var(--destructive))] h-8"
                >
                  {cancelling ? 'Cancelling Ticket...' : 'Cancel My Ticket'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Business Contact Footer */}
        {business && (
          <div className="text-center space-y-1 text-xs text-[hsl(var(--muted-foreground))]">
            <p className="font-semibold text-[hsl(var(--foreground))]">{business.name}</p>
            {business.address?.street && (
              <p className="flex items-center justify-center gap-1">
                <MapPin size={12} /> {business.address.street}, {business.address.city}
              </p>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-[11px] text-[hsl(var(--muted-foreground))] border-t border-[hsl(var(--border))]">
        Live Queue Tracker &bull; Powered by Que Platform
      </footer>
    </div>
  );
}
