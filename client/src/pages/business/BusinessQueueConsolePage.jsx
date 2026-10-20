import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Users, UserPlus, Play, CheckCircle2, XCircle,
  RotateCcw, Monitor, Clock, Plus,
  Loader2, ArrowRight, BellRing, Flame
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/Dialog';
import { useSocket } from '@/hooks/useSocket';
import api from '@/lib/api';

export default function BusinessQueueConsolePage() {
  const { businessId } = useParams();
  const { isConnected, joinBusinessRoom, leaveBusinessRoom, on } = useSocket();

  const [queues, setQueues] = useState([]);
  const [selectedQueueId, setSelectedQueueId] = useState(null);
  const [activeEntries, setActiveEntries] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [callingNext, setCallingNext] = useState(false);
  const [counterName, setCounterName] = useState('Counter 1');

  // Walk-in Dialog State
  const [isWalkInOpen, setIsWalkInOpen] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInServiceId, setWalkInServiceId] = useState('');
  const [walkInPartySize, setWalkInPartySize] = useState(1);
  const [walkInPriority, setWalkInPriority] = useState(0);
  const [walkInSubmitting, setWalkInSubmitting] = useState(false);

  // New Queue Dialog State
  const [isNewQueueOpen, setIsNewQueueOpen] = useState(false);
  const [newQueueName, setNewQueueName] = useState('');
  const [newQueuePrefix, setNewQueuePrefix] = useState('A');
  const [newQueueAvgMins, setNewQueueAvgMins] = useState(15);
  const [newQueueCapacity, setNewQueueCapacity] = useState(50);
  const [newQueueSubmitting, setNewQueueSubmitting] = useState(false);

  // Audio chime trigger
  const playChime = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch {
      // Audio not permitted or supported
    }
  };

  // Fetch queues & services
  const fetchQueues = useCallback(async () => {
    if (!businessId) return;
    try {
      const [queuesRes, servicesRes] = await Promise.all([
        api.get(`/businesses/${businessId}/queues`),
        api.get(`/businesses/${businessId}/services`),
      ]);

      const queueList = queuesRes.data || [];
      setQueues(queueList);
      setServices(servicesRes.data || []);

      if (queueList.length > 0 && !selectedQueueId) {
        setSelectedQueueId(queueList[0].id || queueList[0]._id);
      }
    } catch (err) {
      console.error('Failed to load queues', err);
    } finally {
      setLoading(false);
    }
  }, [businessId, selectedQueueId]);

  // Fetch active queue tickets
  const fetchEntries = useCallback(async () => {
    if (!selectedQueueId) return;
    try {
      const res = await api.get(`/queues/${selectedQueueId}/entries?status=active`);
      setActiveEntries(res.data?.entries || []);
    } catch (err) {
      console.error('Failed to load entries', err);
    }
  }, [selectedQueueId]);

  useEffect(() => {
    fetchQueues();
  }, [fetchQueues]);

  // Real-time socket room subscription for business operations
  useEffect(() => {
    if (!businessId) return;
    joinBusinessRoom(businessId);

    const unsubIssued = on('queue:ticket_issued', (payload) => {
      fetchQueues();
      if (!payload?.queueId || payload.queueId === selectedQueueId) {
        fetchEntries();
      }
    });

    const unsubCalled = on('ticket:called', () => {
      fetchEntries();
      fetchQueues();
    });

    const unsubServing = on('ticket:serving', () => {
      fetchEntries();
    });

    const unsubCompleted = on('ticket:completed', () => {
      fetchEntries();
      fetchQueues();
    });

    const unsubCancelled = on('ticket:cancelled', () => {
      fetchEntries();
      fetchQueues();
    });

    const unsubNoShow = on('ticket:no_show', () => {
      fetchEntries();
      fetchQueues();
    });

    const unsubRecalled = on('ticket:recalled', () => {
      fetchEntries();
    });

    const unsubStatus = on('queue:status_changed', () => {
      fetchQueues();
      fetchEntries();
    });

    return () => {
      leaveBusinessRoom(businessId);
      unsubIssued();
      unsubCalled();
      unsubServing();
      unsubCompleted();
      unsubCancelled();
      unsubNoShow();
      unsubRecalled();
      unsubStatus();
    };
  }, [businessId, selectedQueueId, joinBusinessRoom, leaveBusinessRoom, on, fetchQueues, fetchEntries]);

  useEffect(() => {
    fetchEntries();
    // Fallback polling interval: 10s
    const interval = setInterval(fetchEntries, 10000);
    return () => clearInterval(interval);
  }, [fetchEntries]);

  const selectedQueue = queues.find((q) => (q.id || q._id) === selectedQueueId) || queues[0];

  // Partition entries
  const calledOrServing = activeEntries.filter((e) => ['called', 'serving'].includes(e.status));
  const waitingTickets = activeEntries.filter((e) => e.status === 'waiting');

  // Actions
  const handleCallNext = async () => {
    if (!selectedQueueId) return;
    setCallingNext(true);
    try {
      const res = await api.post(`/queues/${selectedQueueId}/call-next`, {
        counterName,
      });
      if (res.data) {
        playChime();
      }
      await fetchEntries();
      await fetchQueues();
    } catch (err) {
      alert(err.message || 'Failed to call next ticket');
    } finally {
      setCallingNext(false);
    }
  };

  const handleTransition = async (entryId, action) => {
    try {
      await api.patch(`/queue-entries/${entryId}/transition`, {
        action,
        counterName,
      });
      if (action === 'call' || action === 'recall') {
        playChime();
      }
      await fetchEntries();
      await fetchQueues();
    } catch (err) {
      alert(err.message || `Failed to ${action} ticket`);
    }
  };

  const handleWalkInSubmit = async (e) => {
    e.preventDefault();
    if (!selectedQueueId || !walkInName.trim()) return;
    setWalkInSubmitting(true);
    try {
      await api.post(`/queues/${selectedQueueId}/join`, {
        customerName: walkInName.trim(),
        customerPhone: walkInPhone.trim(),
        serviceId: walkInServiceId || undefined,
        partySize: walkInPartySize,
        priority: walkInPriority,
        source: 'walk_in',
      });
      setIsWalkInOpen(false);
      setWalkInName('');
      setWalkInPhone('');
      await fetchEntries();
      await fetchQueues();
    } catch (err) {
      alert(err.message || 'Failed to register walk-in');
    } finally {
      setWalkInSubmitting(false);
    }
  };

  const handleCreateQueue = async (e) => {
    e.preventDefault();
    if (!businessId || !newQueueName.trim()) return;
    setNewQueueSubmitting(true);
    try {
      const res = await api.post(`/businesses/${businessId}/queues`, {
        name: newQueueName.trim(),
        prefix: newQueuePrefix.trim() || 'A',
        capacity: newQueueCapacity,
        averageServiceMinutes: newQueueAvgMins,
      });
      setIsNewQueueOpen(false);
      setNewQueueName('');
      await fetchQueues();
      if (res.data?.id) setSelectedQueueId(res.data.id);
    } catch (err) {
      alert(err.message || 'Failed to create queue');
    } finally {
      setNewQueueSubmitting(false);
    }
  };

  const handleToggleQueueStatus = async (newStatus) => {
    if (!selectedQueueId) return;
    try {
      await api.patch(`/queues/${selectedQueueId}`, { status: newStatus });
      await fetchQueues();
    } catch (err) {
      alert(err.message || 'Failed to update queue status');
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-[hsl(var(--muted-foreground))]">
        <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
        <p className="text-sm">Loading queue operations console...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* ── Top Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[hsl(var(--border))]">
        <div>
          <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] mb-1">
            <Link to={`/biz/${businessId}`} className="hover:text-[hsl(var(--foreground))]">
              Dashboard
            </Link>
            <span>/</span>
            <span>Queues Console</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Queue Operator Console</h1>
            {selectedQueue && (
              <Badge
                variant={selectedQueue.status === 'open' ? 'default' : 'secondary'}
                className="capitalize text-xs font-mono"
              >
                {selectedQueue.status}
              </Badge>
            )}
            {isConnected ? (
              <span className="inline-flex items-center gap-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Ops
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[10px] text-amber-600 dark:text-amber-400 font-medium px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Reconnecting...
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {selectedQueueId && (
            <Link to={`/display/${selectedQueueId}`} target="_blank">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <Monitor size={14} /> Open TV Display
              </Button>
            </Link>
          )}
          <Button onClick={() => setIsWalkInOpen(true)} size="sm" className="gap-1.5 text-xs">
            <UserPlus size={14} /> Add Walk-in
          </Button>
          <Button onClick={() => setIsNewQueueOpen(true)} variant="outline" size="sm" className="gap-1.5 text-xs">
            <Plus size={14} /> New Queue
          </Button>
        </div>
      </div>

      {/* ── Queue Switcher & Status Controls ── */}
      {queues.length > 0 && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 rounded-2xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {queues.map((q) => {
              const qId = q.id || q._id;
              const isSelected = qId === selectedQueueId;
              return (
                <button
                  key={qId}
                  onClick={() => setSelectedQueueId(qId)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shrink-0 ${
                    isSelected
                      ? 'bg-[hsl(var(--primary))] text-white shadow-sm'
                      : 'bg-[hsl(var(--muted)/0.5)] hover:bg-[hsl(var(--muted))] text-[hsl(var(--foreground))]'
                  }`}
                >
                  <span>{q.name}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-[hsl(var(--card))] text-[hsl(var(--muted-foreground))]'
                    }`}
                  >
                    {q.stats?.waitingCount || 0} waiting
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quick Counter Selector & Queue Status Switch */}
          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end text-xs">
            <div className="flex items-center gap-2">
              <Label htmlFor="counter-select" className="text-[11px] font-bold text-[hsl(var(--muted-foreground))]">
                Counter:
              </Label>
              <select
                id="counter-select"
                value={counterName}
                onChange={(e) => setCounterName(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))] text-xs font-medium"
              >
                <option value="Counter 1">Counter 1</option>
                <option value="Counter 2">Counter 2</option>
                <option value="Counter 3">Counter 3</option>
                <option value="Window A">Window A</option>
                <option value="Window B">Window B</option>
                <option value="Desk 1">Desk 1</option>
              </select>
            </div>

            {selectedQueue && (
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant={selectedQueue.status === 'open' ? 'default' : 'outline'}
                  onClick={() => handleToggleQueueStatus('open')}
                  className="h-8 text-[11px] px-2.5"
                >
                  Open
                </Button>
                <Button
                  size="sm"
                  variant={selectedQueue.status === 'paused' ? 'default' : 'outline'}
                  onClick={() => handleToggleQueueStatus('paused')}
                  className="h-8 text-[11px] px-2.5 text-amber-500"
                >
                  Pause
                </Button>
                <Button
                  size="sm"
                  variant={selectedQueue.status === 'closed' ? 'default' : 'outline'}
                  onClick={() => handleToggleQueueStatus('closed')}
                  className="h-8 text-[11px] px-2.5 text-rose-500"
                >
                  Close
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Main Operator Action & Live Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Big "Call Next" + Currently Serving (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Big "CALL NEXT" Hero Card */}
          <Card className="border-[hsl(var(--primary)/0.3)] bg-gradient-to-br from-[hsl(var(--primary)/0.08)] to-transparent shadow-lg">
            <CardContent className="p-6 text-center space-y-4">
              <div className="space-y-1">
                <span className="text-xs font-mono uppercase tracking-widest text-[hsl(var(--primary))] font-bold">
                  {selectedQueue?.name || 'Queue Console'}
                </span>
                <h3 className="text-xl font-bold">Operator Dispatch</h3>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  Summon the next waiting customer to {counterName}.
                </p>
              </div>

              <Button
                size="lg"
                onClick={handleCallNext}
                disabled={callingNext || waitingTickets.length === 0}
                className="w-full h-16 text-lg font-black tracking-wide gap-3 shadow-md transition-all active:scale-95"
              >
                {callingNext ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <Play size={22} className="fill-current" />
                )}
                CALL NEXT TICKET ({waitingTickets.length})
              </Button>

              <div className="flex items-center justify-between text-xs text-[hsl(var(--muted-foreground))] pt-2">
                <span>Serving Counter: <strong className="text-[hsl(var(--foreground))]">{counterName}</strong></span>
                <span>Avg Duration: <strong className="text-[hsl(var(--foreground))]">{selectedQueue?.averageServiceMinutes || 15}m</strong></span>
              </div>
            </CardContent>
          </Card>

          {/* Currently Serving Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <BellRing size={16} className="text-emerald-500 animate-pulse" />
                Now Calling / Serving ({calledOrServing.length})
              </h3>
            </div>

            {calledOrServing.length === 0 ? (
              <div className="p-8 rounded-2xl border border-dashed border-[hsl(var(--border))] text-center space-y-2 bg-[hsl(var(--card)/0.4)]">
                <Users size={24} className="mx-auto text-[hsl(var(--muted-foreground))] opacity-40" />
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  No tickets are currently being called or served. Click "Call Next Ticket" to summon the next customer.
                </p>
              </div>
            ) : (
              calledOrServing.map((ticket) => {
                const isServing = ticket.status === 'serving';

                return (
                  <Card
                    key={ticket.id || ticket._id}
                    className={`border-2 transition-all ${
                      isServing
                        ? 'border-emerald-500/40 bg-emerald-500/5'
                        : 'border-amber-500/40 bg-amber-500/5 ring-1 ring-amber-500/20'
                    }`}
                  >
                    <CardContent className="p-5 space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-3xl font-black tracking-tight font-mono text-[hsl(var(--primary))]">
                              {ticket.ticketNumber}
                            </span>
                            <Badge
                              variant="outline"
                              className={`text-[10px] font-mono uppercase ${
                                isServing
                                  ? 'border-emerald-500 text-emerald-600 bg-emerald-500/10'
                                  : 'border-amber-500 text-amber-600 bg-amber-500/10 animate-pulse'
                              }`}
                            >
                              {ticket.status}
                            </Badge>
                          </div>
                          <p className="text-sm font-bold mt-1">{ticket.customerName}</p>
                          <p className="text-xs text-[hsl(var(--muted-foreground))]">
                            {ticket.serviceId?.name || 'General Service'} &bull; Party of {ticket.partySize}
                          </p>
                        </div>

                        <div className="text-right">
                          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-[hsl(var(--background))] border border-[hsl(var(--border))]">
                            {ticket.assignedCounter || counterName}
                          </span>
                        </div>
                      </div>

                      {/* Action Controls for Active Ticket */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[hsl(var(--border))]">
                        {!isServing ? (
                          <Button
                            size="sm"
                            onClick={() => handleTransition(ticket.id || ticket._id, 'serve')}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8 gap-1"
                          >
                            <Play size={12} /> Start Serving
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => handleTransition(ticket.id || ticket._id, 'complete')}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8 gap-1"
                          >
                            <CheckCircle2 size={12} /> Complete
                          </Button>
                        )}

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleTransition(ticket.id || ticket._id, 'recall')}
                          className="text-xs h-8 gap-1"
                          title="Call again with chime alert"
                        >
                          <BellRing size={12} /> Recall
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleTransition(ticket.id || ticket._id, 'no-show')}
                          className="text-xs h-8 gap-1 text-rose-500 hover:text-rose-600"
                        >
                          <XCircle size={12} /> No Show
                        </Button>

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleTransition(ticket.id || ticket._id, 'requeue')}
                          className="text-xs h-8 gap-1 text-[hsl(var(--muted-foreground))]"
                          title="Send back to waiting line"
                        >
                          <RotateCcw size={12} /> Requeue
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Waiting List with SLA timers & priority tags (7 Cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between pb-1">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Clock size={16} className="text-[hsl(var(--primary))]" />
              Waiting List ({waitingTickets.length})
            </h3>
            <span className="text-xs text-[hsl(var(--muted-foreground))]">
              Ordered by Priority & Arrival FIFO
            </span>
          </div>

          {waitingTickets.length === 0 ? (
            <div className="p-12 rounded-2xl border border-dashed border-[hsl(var(--border))] text-center space-y-3 bg-[hsl(var(--card)/0.4)]">
              <CheckCircle2 size={32} className="mx-auto text-emerald-500 opacity-60" />
              <div className="space-y-1">
                <h4 className="text-base font-bold">Queue is Clear!</h4>
                <p className="text-xs text-[hsl(var(--muted-foreground))] max-w-sm mx-auto">
                  No customers are currently waiting in line. Walk-ins can be registered or online customers can join remotely.
                </p>
              </div>
              <Button onClick={() => setIsWalkInOpen(true)} size="sm" variant="outline" className="text-xs gap-1.5">
                <UserPlus size={14} /> Add Walk-in
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {waitingTickets.map((ticket, index) => {
                const waitMinutes = Math.max(
                  1,
                  Math.round((new Date() - new Date(ticket.joinedAt)) / 60000)
                );
                const targetSLA = selectedQueue?.averageServiceMinutes || 15;
                const slaBreached = waitMinutes > targetSLA;
                const slaWarning = waitMinutes > targetSLA * 0.7 && !slaBreached;

                return (
                  <div
                    key={ticket.id || ticket._id}
                    className="p-4 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] flex items-center justify-between gap-4 hover:border-[hsl(var(--primary)/0.5)] transition-all shadow-sm"
                  >
                    <div className="flex items-center gap-4">
                      {/* Position & Ticket Number */}
                      <div className="text-center min-w-[50px]">
                        <span className="text-[10px] text-[hsl(var(--muted-foreground))] block font-mono">
                          #{index + 1}
                        </span>
                        <span className="text-xl font-black font-mono tracking-tight text-[hsl(var(--primary))]">
                          {ticket.ticketNumber}
                        </span>
                      </div>

                      {/* Customer & Service Info */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm leading-none">{ticket.customerName}</span>
                          {ticket.priority > 0 && (
                            <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-[10px] gap-1 px-1.5">
                              <Flame size={10} /> VIP
                            </Badge>
                          )}
                          <span className="text-[11px] text-[hsl(var(--muted-foreground))] capitalize">
                            &bull; {ticket.source.replace('_', ' ')}
                          </span>
                        </div>

                        <p className="text-xs text-[hsl(var(--muted-foreground))]">
                          {ticket.serviceId?.name || 'General'}
                          {ticket.partySize > 1 && ` • Party of ${ticket.partySize}`}
                        </p>
                      </div>
                    </div>

                    {/* Wait Time & Call Button */}
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span
                          className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md inline-block ${
                            slaBreached
                              ? 'bg-rose-500/15 text-rose-600 border border-rose-500/30'
                              : slaWarning
                              ? 'bg-amber-500/15 text-amber-600 border border-amber-500/30'
                              : 'bg-[hsl(var(--muted)/0.6)] text-[hsl(var(--muted-foreground))]'
                          }`}
                        >
                          {waitMinutes}m wait
                        </span>
                        {slaBreached && (
                          <span className="text-[10px] text-rose-500 font-semibold block mt-0.5">
                            SLA Breached
                          </span>
                        )}
                      </div>

                      <Button
                        size="sm"
                        onClick={() => handleTransition(ticket.id || ticket._id, 'call')}
                        className="h-8 text-xs gap-1"
                      >
                        Call <ArrowRight size={12} />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Dialog: Walk-In Registration ── */}
      <Dialog open={isWalkInOpen} onOpenChange={setIsWalkInOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleWalkInSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Issue Walk-in Ticket</DialogTitle>
              <DialogDescription className="text-xs">
                Register an in-person customer to the current virtual queue.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <div>
                <Label htmlFor="walkin-name" className="text-xs font-bold">
                  Customer Name *
                </Label>
                <Input
                  id="walkin-name"
                  placeholder="e.g. Sarah Jenkins"
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  className="mt-1 text-xs"
                  required
                />
              </div>

              <div>
                <Label htmlFor="walkin-phone" className="text-xs font-bold">
                  Mobile Phone (Optional for SMS tracker)
                </Label>
                <Input
                  id="walkin-phone"
                  placeholder="+1 (555) 000-0000"
                  value={walkInPhone}
                  onChange={(e) => setWalkInPhone(e.target.value)}
                  className="mt-1 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="walkin-service" className="text-xs font-bold">
                    Service
                  </Label>
                  <select
                    id="walkin-service"
                    value={walkInServiceId}
                    onChange={(e) => setWalkInServiceId(e.target.value)}
                    className="w-full h-10 mt-1 px-3 rounded-[var(--radius-md)] border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-xs"
                  >
                    <option value="">General Queue</option>
                    {services.map((s) => (
                      <option key={s.id || s._id} value={s.id || s._id}>
                        {s.name} ({s.durationMinutes}m)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="walkin-party" className="text-xs font-bold">
                    Party Size
                  </Label>
                  <Input
                    id="walkin-party"
                    type="number"
                    min="1"
                    max="20"
                    value={walkInPartySize}
                    onChange={(e) => setWalkInPartySize(parseInt(e.target.value, 10) || 1)}
                    className="mt-1 text-xs"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="walkin-priority" className="text-xs font-bold">
                  Priority
                </Label>
                <select
                  id="walkin-priority"
                  value={walkInPriority}
                  onChange={(e) => setWalkInPriority(parseInt(e.target.value, 10) || 0)}
                  className="w-full h-10 mt-1 px-3 rounded-[var(--radius-md)] border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-xs"
                >
                  <option value={0}>Standard (0)</option>
                  <option value={10}>VIP / Priority (10)</option>
                  <option value={20}>Urgent / Emergency (20)</option>
                </select>
              </div>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsWalkInOpen(false)}
                disabled={walkInSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={walkInSubmitting} className="gap-1.5">
                {walkInSubmitting && <Loader2 size={14} className="animate-spin" />}
                Issue Ticket
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Dialog: Create New Queue ── */}
      <Dialog open={isNewQueueOpen} onOpenChange={setIsNewQueueOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleCreateQueue} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Create Virtual Queue</DialogTitle>
              <DialogDescription className="text-xs">
                Add an operational queue line for this business location.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <div>
                <Label htmlFor="q-name" className="text-xs font-bold">
                  Queue Name *
                </Label>
                <Input
                  id="q-name"
                  placeholder="e.g. Consultation Line, Express Desk"
                  value={newQueueName}
                  onChange={(e) => setNewQueueName(e.target.value)}
                  className="mt-1 text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="q-prefix" className="text-xs font-bold">
                    Ticket Prefix (e.g. A, B, VIP)
                  </Label>
                  <Input
                    id="q-prefix"
                    maxLength={4}
                    value={newQueuePrefix}
                    onChange={(e) => setNewQueuePrefix(e.target.value.toUpperCase())}
                    className="mt-1 text-xs font-mono"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="q-avg-mins" className="text-xs font-bold">
                    Avg Service (Mins)
                  </Label>
                  <Input
                    id="q-avg-mins"
                    type="number"
                    min="1"
                    max="180"
                    value={newQueueAvgMins}
                    onChange={(e) => setNewQueueAvgMins(parseInt(e.target.value, 10) || 15)}
                    className="mt-1 text-xs"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="q-capacity" className="text-xs font-bold">
                  Queue Capacity (0 = Unlimited)
                </Label>
                <Input
                  id="q-capacity"
                  type="number"
                  min="0"
                  value={newQueueCapacity}
                  onChange={(e) => setNewQueueCapacity(parseInt(e.target.value, 10) || 0)}
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsNewQueueOpen(false)}
                disabled={newQueueSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={newQueueSubmitting} className="gap-1.5">
                {newQueueSubmitting && <Loader2 size={14} className="animate-spin" />}
                Create Queue
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
