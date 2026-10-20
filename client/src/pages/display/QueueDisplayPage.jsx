import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import {
  Clock, BellRing, Sparkles, Volume2,
  VolumeX, Loader2, Radio
} from 'lucide-react';
import { useSocket } from '@/hooks/useSocket';
import api from '@/lib/api';

export default function QueueDisplayPage() {
  const { queueId } = useParams();
  const [displayData, setDisplayData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [soundEnabled, setSoundEnabled] = useState(true);

  const { isConnected, joinQueueRoom, leaveQueueRoom, on } = useSocket();
  const prevCalledTicketsRef = useRef([]);

  // Digital clock tick
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Audio chime
  const playChime = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    } catch {
      // Audio not permitted
    }
  }, [soundEnabled]);

  // Fetch display data
  const fetchDisplay = useCallback(async () => {
    if (!queueId) return;
    try {
      const res = await api.get(`/queues/${queueId}/display`);
      const data = res.data;
      setDisplayData(data);

      // Detect new called tickets to chime
      const currentCalled = (data.nowServing || []).map((t) => t.ticketNumber);
      const isNewTicketCalled = currentCalled.some(
        (t) => !prevCalledTicketsRef.current.includes(t)
      );

      if (prevCalledTicketsRef.current.length > 0 && isNewTicketCalled) {
        playChime();
      }

      prevCalledTicketsRef.current = currentCalled;
    } catch (err) {
      console.error('Failed to load display data', err);
    } finally {
      setLoading(false);
    }
  }, [queueId, playChime]);

  // Real-time socket subscription for queue display kiosk
  useEffect(() => {
    if (!queueId) return;
    joinQueueRoom(queueId);

    const unsubCalled = on('ticket:called', () => {
      playChime();
      fetchDisplay();
    });

    const unsubIssued = on('queue:ticket_issued', () => {
      fetchDisplay();
    });

    const unsubServing = on('ticket:serving', () => {
      fetchDisplay();
    });

    const unsubCompleted = on('ticket:completed', () => {
      fetchDisplay();
    });

    const unsubCancelled = on('ticket:cancelled', () => {
      fetchDisplay();
    });

    const unsubNoShow = on('ticket:no_show', () => {
      fetchDisplay();
    });

    const unsubStatus = on('queue:status_changed', () => {
      fetchDisplay();
    });

    return () => {
      leaveQueueRoom(queueId);
      unsubCalled();
      unsubIssued();
      unsubServing();
      unsubCompleted();
      unsubCancelled();
      unsubNoShow();
      unsubStatus();
    };
  }, [queueId, joinQueueRoom, leaveQueueRoom, on, playChime, fetchDisplay]);

  useEffect(() => {
    fetchDisplay();
    // Fallback polling interval: 8s
    const interval = setInterval(fetchDisplay, 8000);
    return () => clearInterval(interval);
  }, [fetchDisplay]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-sky-400" />
        <p className="mt-4 font-mono text-sm tracking-wider uppercase opacity-70">
          Connecting to TV Display Kiosk...
        </p>
      </div>
    );
  }

  const queue = displayData?.queue;
  const nowServing = displayData?.nowServing || [];
  const nextUp = displayData?.nextUp || [];

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between select-none overflow-hidden font-sans">
      {/* ── Top TV Header ── */}
      <header className="h-24 px-8 border-b border-slate-800 bg-slate-900/60 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-sky-500 flex items-center justify-center font-black text-2xl shadow-lg shadow-sky-500/20 text-slate-950">
            Q
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight">{queue?.businessName || 'Que'}</h1>
            <p className="text-xs font-mono uppercase tracking-widest text-sky-400">
              {queue?.name || 'Main Queue'} &bull; Live Calling Display
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {isConnected ? (
            <span className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-xl">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Connected
            </span>
          ) : (
            <span className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-xl">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              Syncing...
            </span>
          )}

          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2.5 rounded-xl border border-slate-700 bg-slate-800/80 text-slate-300 hover:text-white transition-colors"
            title={soundEnabled ? 'Chime audio enabled' : 'Chime audio muted'}
          >
            {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>

          {/* Clock & Date */}
          <div className="text-right font-mono">
            <span className="text-3xl font-black tracking-tight block">
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
            <span className="text-xs text-slate-400 uppercase tracking-widest">
              {currentTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
          </div>
        </div>
      </header>

      {/* ── Main Split Board ── */}
      <main className="flex-1 p-8 grid grid-cols-12 gap-8 items-stretch">
        {/* Left Column: NOW SERVING (8 Cols) */}
        <section className="col-span-8 flex flex-col space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h2 className="text-xl font-black uppercase tracking-wider text-emerald-400 flex items-center gap-2.5">
              <BellRing size={24} className="animate-pulse" />
              NOW SERVING
            </h2>
            <span className="text-xs font-mono text-slate-400">
              Please proceed to your assigned counter
            </span>
          </div>

          {nowServing.length === 0 ? (
            <div className="flex-1 rounded-3xl border border-dashed border-slate-800 flex flex-col items-center justify-center text-center p-12 bg-slate-900/30">
              <Clock size={48} className="text-slate-700 mb-3" />
              <h3 className="text-xl font-bold text-slate-400">Please Wait</h3>
              <p className="text-sm text-slate-500 mt-1">
                Next ticket will be called momentarily.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-5 flex-1">
              {nowServing.map((ticket, index) => {
                const isFirst = index === 0;

                return (
                  <div
                    key={ticket.ticketNumber}
                    className={`rounded-3xl border-2 p-6 flex flex-col justify-between transition-all ${
                      isFirst
                        ? 'bg-gradient-to-br from-emerald-500/20 via-slate-900 to-slate-900 border-emerald-400 shadow-2xl shadow-emerald-500/10'
                        : 'bg-slate-900/90 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono uppercase tracking-wider font-bold text-slate-400">
                          TICKET
                        </span>
                        {isFirst && (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 font-black text-[10px] uppercase tracking-wider animate-pulse">
                            JUST CALLED
                          </span>
                        )}
                      </div>
                      <span className="text-7xl font-black font-mono tracking-tighter text-white block mt-2">
                        {ticket.ticketNumber}
                      </span>
                    </div>

                    <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between">
                      <span className="text-xs uppercase font-mono text-slate-400">Counter</span>
                      <span className="text-2xl font-black font-mono text-sky-400 uppercase tracking-tight">
                        {ticket.assignedCounter || 'Counter 1'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: UP NEXT (4 Cols) */}
        <section className="col-span-4 flex flex-col space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h2 className="text-xl font-black uppercase tracking-wider text-sky-400 flex items-center gap-2">
              <Sparkles size={20} />
              UP NEXT
            </h2>
            <span className="text-xs font-mono text-slate-400">
              {nextUp.length} in line
            </span>
          </div>

          <div className="flex-1 rounded-3xl border border-slate-800 bg-slate-900/50 p-4 space-y-2.5 overflow-hidden">
            {nextUp.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
                <p className="text-sm">No customers waiting.</p>
              </div>
            ) : (
              nextUp.map((ticket, index) => (
                <div
                  key={ticket.ticketNumber}
                  className="p-3.5 rounded-2xl bg-slate-800/70 border border-slate-700/60 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="h-8 w-8 rounded-xl bg-slate-700/60 text-slate-300 font-mono text-xs flex items-center justify-center font-bold">
                      #{index + 1}
                    </span>
                    <span className="text-2xl font-black font-mono tracking-tight text-white">
                      {ticket.ticketNumber}
                    </span>
                  </div>

                  <span className="text-xs font-mono text-slate-400">
                    ~{ticket.estimatedWaitMinutes || 10}m
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </main>

      {/* ── Bottom Marquee Ticker ── */}
      <footer className="h-14 px-8 border-t border-slate-800 bg-slate-900/80 flex items-center justify-between text-xs font-mono text-slate-400">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
          <span>System Active &bull; Real-time Queue Dispatching</span>
        </div>
        <span>Scan QR Code on your receipt or visit que.app to track your ticket on mobile</span>
      </footer>
    </div>
  );
}
