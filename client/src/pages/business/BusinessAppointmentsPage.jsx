import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Calendar as CalendarIcon, Clock, User, CheckCircle2,
  XCircle, Plus, ChevronLeft, ChevronRight, Loader2,
  ExternalLink, Play, AlertCircle, Filter, ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { useSocket } from '@/hooks/useSocket';
import api from '@/lib/api';

export default function BusinessAppointmentsPage() {
  const { businessId } = useParams();
  const { isConnected, joinBusinessRoom, leaveBusinessRoom, on } = useSocket();

  const [appointments, setAppointments] = useState([]);
  const [services, setServices] = useState([]);
  const [staffMembers, setStaffMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & View State
  const [viewMode, setViewMode] = useState('agenda'); // 'agenda', 'day'
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedStaffFilter, setSelectedStaffFilter] = useState('all');

  // New Appointment Modal State
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newServiceId, setNewServiceId] = useState('');
  const [newStaffId, setNewStaffId] = useState('');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [newTime, setNewTime] = useState('10:00');
  const [newNotes, setNewNotes] = useState('');
  const [creatingAppt, setCreatingAppt] = useState(false);

  // Status Action Loading State
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Fetch appointments
  const fetchAppointments = useCallback(async () => {
    if (!businessId) return;
    try {
      let query = `/businesses/${businessId}/appointments?date=${selectedDate}`;
      if (selectedStatus !== 'all') query += `&status=${selectedStatus}`;
      if (selectedStaffFilter !== 'all') query += `&staffMemberId=${selectedStaffFilter}`;

      const res = await api.get(query);
      setAppointments(res.data?.appointments || []);
    } catch (err) {
      console.error('Failed to load appointments', err);
    } finally {
      setLoading(false);
    }
  }, [businessId, selectedDate, selectedStatus, selectedStaffFilter]);

  // Fetch auxiliary data (services, staff)
  useEffect(() => {
    async function loadAux() {
      if (!businessId) return;
      try {
        const [servRes, staffRes] = await Promise.all([
          api.get(`/businesses/${businessId}/services`),
          api.get(`/businesses/${businessId}/members`),
        ]);
        const sList = (servRes.data || []).filter((s) => s.isActive);
        setServices(sList);
        if (sList.length > 0) setNewServiceId(sList[0].id || sList[0]._id);
        setStaffMembers(staffRes.data || []);
      } catch (err) {
        console.error('Failed to load aux data', err);
      }
    }
    loadAux();
  }, [businessId]);

  useEffect(() => {
    fetchAppointments();
    // A write may reach a different function instance than this socket.
    const timer = setInterval(() => {
      if (!document.hidden) fetchAppointments();
    }, 30000);
    return () => clearInterval(timer);
  }, [fetchAppointments]);

  // Real-time socket subscription
  useEffect(() => {
    if (!businessId) return;
    joinBusinessRoom(businessId);

    const unsubBooked = on('appointment:booked', () => {
      fetchAppointments();
    });

    const unsubUpdated = on('appointment:updated', () => {
      fetchAppointments();
    });

    const unsubCancelled = on('appointment:cancelled', () => {
      fetchAppointments();
    });

    return () => {
      leaveBusinessRoom(businessId);
      unsubBooked();
      unsubUpdated();
      unsubCancelled();
    };
  }, [businessId, joinBusinessRoom, leaveBusinessRoom, on, fetchAppointments]);

  // Quick State Transitions
  const handleTransition = async (apptId, action) => {
    setActionLoadingId(apptId);
    try {
      if (action === 'check_in') {
        await api.post(`/appointments/${apptId}/check-in`);
      } else {
        await api.patch(`/appointments/${apptId}/transition`, { action });
      }
      await fetchAppointments();
    } catch (err) {
      alert(err.message || `Failed to perform ${action}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  // Submit New Appointment
  const handleCreateAppointment = async (e) => {
    e.preventDefault();
    if (!newServiceId || !newCustName) return;
    setCreatingAppt(true);
    try {
      const startTime = new Date(`${newDate}T${newTime}:00Z`).toISOString();
      await api.post('/appointments/book', {
        businessId,
        serviceId: newServiceId,
        staffMemberId: newStaffId || null,
        startTime,
        customerName: newCustName,
        customerEmail: newCustEmail,
        customerPhone: newCustPhone,
        notes: newNotes,
      });

      setNewModalOpen(false);
      setNewCustName('');
      setNewCustEmail('');
      setNewCustPhone('');
      setNewNotes('');
      await fetchAppointments();
    } catch (err) {
      alert(err.message || 'Failed to create appointment');
    } finally {
      setCreatingAppt(false);
    }
  };

  // Date Navigator Helpers
  const shiftDate = (days) => {
    const cur = new Date(selectedDate);
    cur.setDate(cur.getDate() + days);
    setSelectedDate(cur.toISOString().split('T')[0]);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed':
        return <Badge className="bg-emerald-500 text-white font-mono text-xs">Confirmed</Badge>;
      case 'checked_in':
        return <Badge className="bg-sky-500 text-white font-mono text-xs">Checked In</Badge>;
      case 'in_service':
        return <Badge className="bg-[hsl(var(--status-serving))] text-white font-mono text-xs">In Service</Badge>;
      case 'completed':
        return <Badge variant="secondary" className="font-mono text-xs">Completed</Badge>;
      case 'cancelled':
        return <Badge variant="destructive" className="font-mono text-xs">Cancelled</Badge>;
      case 'no_show':
        return <Badge variant="outline" className="text-amber-600 border-amber-600 font-mono text-xs">No-show</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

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
            <span>Appointments</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Appointments Calendar</h1>
            {isConnected ? (
              <span className="inline-flex items-center gap-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Sync
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[10px] text-amber-600 dark:text-amber-400 font-medium px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Connecting...
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button onClick={() => setNewModalOpen(true)} size="sm" className="gap-1.5 text-xs">
            <Plus size={14} /> New Appointment
          </Button>
        </div>
      </div>

      {/* ── Filter & Date Bar ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 rounded-2xl bg-[hsl(var(--card))] border border-[hsl(var(--border))]">
        {/* Date Selector */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button variant="outline" size="sm" onClick={() => shiftDate(-1)} className="p-2 h-8 w-8">
            <ChevronLeft size={14} />
          </Button>
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-36 h-8 text-xs font-mono"
          />
          <Button variant="outline" size="sm" onClick={() => shiftDate(1)} className="p-2 h-8 w-8">
            <ChevronRight size={14} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
            className="text-xs h-8"
          >
            Today
          </Button>
        </div>

        {/* Status & View Mode */}
        <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="h-8 text-xs px-2.5 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background))]"
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="checked_in">Checked In</option>
            <option value="in_service">In Service</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no_show">No-Show</option>
          </select>

          <div className="flex items-center border border-[hsl(var(--border))] rounded-xl p-0.5 bg-[hsl(var(--muted)/0.3)]">
            <button
              onClick={() => setViewMode('agenda')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'agenda' ? 'bg-[hsl(var(--primary))] text-white' : 'text-[hsl(var(--muted-foreground))]'
              }`}
            >
              Agenda
            </button>
            <button
              onClick={() => setViewMode('day')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'day' ? 'bg-[hsl(var(--primary))] text-white' : 'text-[hsl(var(--muted-foreground))]'
              }`}
            >
              Day Grid
            </button>
          </div>
        </div>
      </div>

      {/* ── Appointments Schedule Display ── */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-[hsl(var(--muted-foreground))]">
          <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
          <p className="text-sm">Loading appointment schedule...</p>
        </div>
      ) : appointments.length === 0 ? (
        <Card className="rounded-2xl border-dashed border-[hsl(var(--border))] p-8 text-center space-y-3">
          <CalendarIcon className="h-10 w-10 mx-auto text-[hsl(var(--muted-foreground))]" />
          <h3 className="text-base font-bold">No appointments for this date</h3>
          <p className="text-xs text-[hsl(var(--muted-foreground))] max-w-sm mx-auto">
            There are no appointments scheduled for {selectedDate}. Use &quot;New Appointment&quot; to book a client manually.
          </p>
          <Button onClick={() => setNewModalOpen(true)} size="sm" className="gap-1.5 text-xs">
            <Plus size={14} /> Create Appointment
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {appointments.map((appt) => {
            const apptId = appt.id || appt._id;
            const start = new Date(appt.scheduledStartTime);
            const isProcessing = actionLoadingId === apptId;

            return (
              <Card
                key={apptId}
                className="rounded-2xl border-[hsl(var(--border))] hover:border-[hsl(var(--primary)/0.4)] transition-all overflow-hidden"
              >
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    {/* Time & Customer Info */}
                    <div className="flex items-start gap-4">
                      <div className="h-14 w-16 rounded-xl bg-[hsl(var(--muted)/0.5)] border border-[hsl(var(--border))] flex flex-col items-center justify-center font-mono shrink-0">
                        <span className="text-xs text-[hsl(var(--muted-foreground))] font-bold uppercase">
                          {start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).split(' ')[1] || ''}
                        </span>
                        <span className="text-base font-black">
                          {start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).split(' ')[0]}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {getStatusBadge(appt.status)}
                          <span className="font-mono text-xs font-bold text-[hsl(var(--primary))]">
                            #{appt.confirmationCode}
                          </span>
                          {appt.queueEntryId?.ticketNumber && (
                            <Badge variant="outline" className="text-sky-600 font-mono text-[10px]">
                              Queue #{appt.queueEntryId.ticketNumber}
                            </Badge>
                          )}
                        </div>

                        <h3 className="text-base font-bold tracking-tight">{appt.customerName}</h3>
                        <p className="text-xs text-[hsl(var(--muted-foreground))] flex items-center gap-2 flex-wrap">
                          <span>{appt.serviceId?.name || 'Service'}</span>
                          <span>&bull;</span>
                          <span>{appt.durationMinutes} mins</span>
                          {appt.customerPhone && (
                            <>
                              <span>&bull;</span>
                              <span>{appt.customerPhone}</span>
                            </>
                          )}
                          {appt.staffMemberId?.name && (
                            <>
                              <span>&bull;</span>
                              <span>Staff: {appt.staffMemberId.name}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Operational Actions */}
                    <div className="flex items-center gap-2 flex-wrap sm:justify-end">
                      {appt.status === 'confirmed' && (
                        <Button
                          onClick={() => handleTransition(apptId, 'check_in')}
                          disabled={isProcessing}
                          size="sm"
                          className="gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          <CheckCircle2 size={14} /> Check In to Queue
                        </Button>
                      )}

                      {appt.status === 'checked_in' && (
                        <Button
                          onClick={() => handleTransition(apptId, 'start_service')}
                          disabled={isProcessing}
                          size="sm"
                          className="gap-1.5 text-xs bg-[hsl(var(--primary))] hover:bg-[hsl(var(--primary-hover))] text-white"
                        >
                          <Play size={14} /> Start Service
                        </Button>
                      )}

                      {appt.status === 'in_service' && (
                        <Button
                          onClick={() => handleTransition(apptId, 'complete')}
                          disabled={isProcessing}
                          size="sm"
                          className="gap-1.5 text-xs"
                        >
                          <CheckCircle2 size={14} /> Complete
                        </Button>
                      )}

                      {['confirmed', 'checked_in'].includes(appt.status) && (
                        <>
                          <Button
                            onClick={() => handleTransition(apptId, 'no_show')}
                            disabled={isProcessing}
                            variant="outline"
                            size="sm"
                            className="text-xs text-amber-600"
                          >
                            No-Show
                          </Button>
                          <Button
                            onClick={() => handleTransition(apptId, 'cancel')}
                            disabled={isProcessing}
                            variant="ghost"
                            size="sm"
                            className="text-xs text-destructive hover:text-destructive"
                          >
                            Cancel
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* ── New Appointment Modal ── */}
      <Dialog open={newModalOpen} onOpenChange={setNewModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={handleCreateAppointment}>
            <DialogHeader>
              <DialogTitle>New Appointment</DialogTitle>
              <DialogDescription>
                Schedule an appointment for a walk-in or telephone client
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="custName">Customer Name *</Label>
                  <Input
                    id="custName"
                    required
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    placeholder="Jane Doe"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="custPhone">Phone Number</Label>
                  <Input
                    id="custPhone"
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="custEmail">Email Address</Label>
                <Input
                  id="custEmail"
                  type="email"
                  value={newCustEmail}
                  onChange={(e) => setNewCustEmail(e.target.value)}
                  placeholder="jane@example.com"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="serviceSelect">Service *</Label>
                  <select
                    id="serviceSelect"
                    required
                    value={newServiceId}
                    onChange={(e) => setNewServiceId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background))] text-sm"
                  >
                    {services.map((s) => (
                      <option key={s.id || s._id} value={s.id || s._id}>
                        {s.name} ({s.durationMinutes}m)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="staffSelect">Staff Member</Label>
                  <select
                    id="staffSelect"
                    value={newStaffId}
                    onChange={(e) => setNewStaffId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background))] text-sm"
                  >
                    <option value="">Any Available Specialist</option>
                    {staffMembers.map((m) => (
                      <option key={m.userId?._id || m._id} value={m.userId?._id || m._id}>
                        {m.userId?.name || 'Staff Member'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="apptDate">Date *</Label>
                  <Input
                    id="apptDate"
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="apptTime">Time *</Label>
                  <Input
                    id="apptTime"
                    type="time"
                    required
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="apptNotes">Notes</Label>
                <Input
                  id="apptNotes"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Optional appointment notes"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setNewModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creatingAppt}>
                {creatingAppt ? <Loader2 size={16} className="animate-spin" /> : 'Confirm Booking'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
