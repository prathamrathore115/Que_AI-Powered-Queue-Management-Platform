import { fromZonedTime } from 'date-fns-tz';
import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar as CalendarIcon, Clock, MapPin, CheckCircle2,
  XCircle, AlertCircle, Loader2, Download, ArrowRight,
  ExternalLink, RotateCcw, Plus, Sparkles, Building2
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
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
import api from '@/lib/api';

export default function CustomerBookingsPage() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('upcoming');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkingInId, setCheckingInId] = useState(null);

  // Cancellation modal state
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [selectedApptToCancel, setSelectedApptToCancel] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  // Reschedule modal state
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [selectedApptToReschedule, setSelectedApptToReschedule] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('10:00');
  const [rescheduling, setRescheduling] = useState(false);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/appointments/my-bookings?type=${activeTab}`);
      setAppointments(res.data?.appointments || []);
    } catch (err) {
      console.error('Failed to load appointments', err);
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Check In to Queue
  const handleCheckIn = async (appt) => {
    setCheckingInId(appt.id || appt._id);
    try {
      const res = await api.post(`/appointments/${appt.id || appt._id}/check-in`);
      if (res.data?.queueEntry?.trackerToken) {
        navigate(`/tracker/${res.data.queueEntry.trackerToken}`);
      } else {
        await fetchBookings();
      }
    } catch (err) {
      alert(err.message || 'Failed to check in to queue');
    } finally {
      setCheckingInId(null);
    }
  };

  // Download .ics calendar
  const handleDownloadICS = (apptId) => {
    window.open(`${api.defaults.baseURL}/appointments/${apptId}/ics`, '_blank');
  };

  // Confirm cancel
  const handleConfirmCancel = async () => {
    if (!selectedApptToCancel) return;
    setCancelling(true);
    try {
      await api.patch(`/appointments/${selectedApptToCancel.id || selectedApptToCancel._id}/cancel`, {
        reason: cancelReason,
      });
      setCancelModalOpen(false);
      setSelectedApptToCancel(null);
      setCancelReason('');
      await fetchBookings();
    } catch (err) {
      alert(err.message || 'Failed to cancel appointment');
    } finally {
      setCancelling(false);
    }
  };

  // Confirm reschedule
  const handleConfirmReschedule = async () => {
    if (!selectedApptToReschedule || !rescheduleDate) return;
    setRescheduling(true);
    try {
      const newStartTime = fromZonedTime(`${rescheduleDate}T${rescheduleTime}:00`, selectedApptToReschedule.businessId?.timezone || "UTC").toISOString();
      await api.patch(`/appointments/${selectedApptToReschedule.id || selectedApptToReschedule._id}/reschedule`, {
        newStartTime,
      });
      setRescheduleModalOpen(false);
      setSelectedApptToReschedule(null);
      await fetchBookings();
    } catch (err) {
      alert(err.message || 'Failed to reschedule appointment');
    } finally {
      setRescheduling(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed':
        return <Badge className="bg-emerald-500 text-white font-mono text-xs">Confirmed</Badge>;
      case 'checked_in':
        return <Badge className="bg-sky-500 text-white font-mono text-xs">In Queue</Badge>;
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
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[hsl(var(--border))]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">My Bookings</h1>
          <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
            Manage your upcoming appointments and past service history
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full max-w-xs grid-cols-2">
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="past">Past History</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Bookings List */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-[hsl(var(--muted-foreground))]">
          <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
          <p className="text-sm">Loading your bookings...</p>
        </div>
      ) : appointments.length === 0 ? (
        <Card className="rounded-2xl border-dashed border-[hsl(var(--border))] p-8 text-center space-y-3">
          <CalendarIcon className="h-10 w-10 mx-auto text-[hsl(var(--muted-foreground))]" />
          <h3 className="text-base font-bold">No {activeTab} appointments found</h3>
          <p className="text-xs text-[hsl(var(--muted-foreground))] max-w-sm mx-auto">
            {activeTab === 'upcoming'
              ? 'You do not have any scheduled appointments. Browse businesses and book services seamlessly.'
              : 'Your past completed appointments will appear here.'}
          </p>
          <div className="pt-2">
            <Link to="/app">
              <Button size="sm" className="gap-2">
                Discover Businesses <ArrowRight size={14} />
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => {
            const apptId = appt.id || appt._id;
            const startDate = new Date(appt.scheduledStartTime);
            const isConfirmed = appt.status === 'confirmed';
            const isCheckedIn = appt.status === 'checked_in';
            const hasQueueTicket = !!appt.queueEntryId;

            return (
              <Card key={apptId} className="rounded-2xl border-[hsl(var(--border))] hover:shadow-sm transition-all overflow-hidden">
                <CardContent className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        {getStatusBadge(appt.status)}
                        <span className="font-mono text-xs font-bold text-[hsl(var(--muted-foreground))]">
                          #{appt.confirmationCode}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold tracking-tight">{appt.serviceId?.name || 'Service'}</h3>
                      <p className="text-xs text-[hsl(var(--muted-foreground))] flex items-center gap-1.5">
                        <Building2 size={13} />{' '}
                        <strong className="text-[hsl(var(--foreground))]">{appt.businessId?.name}</strong>
                        {appt.businessId?.address?.city && <span>&bull; {appt.businessId.address.city}</span>}
                      </p>

                      <div className="flex items-center gap-4 text-xs font-mono text-[hsl(var(--muted-foreground))] pt-2 flex-wrap">
                        <span className="flex items-center gap-1.5 text-[hsl(var(--foreground))] font-semibold">
                          <CalendarIcon size={13} className="text-[hsl(var(--primary))]" />
                          {startDate.toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                        <span className="flex items-center gap-1.5 text-[hsl(var(--foreground))] font-semibold">
                          <Clock size={13} className="text-[hsl(var(--primary))]" />
                          {startDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} (
                          {appt.durationMinutes} mins)
                        </span>
                        {appt.staffMemberId?.name && (
                          <span className="flex items-center gap-1">
                            Staff: {appt.staffMemberId.name}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                      {isConfirmed && (
                        <Button
                          onClick={() => handleCheckIn(appt)}
                          disabled={checkingInId === apptId}
                          size="sm"
                          className="gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          {checkingInId === apptId ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <CheckCircle2 size={14} />
                          )}
                          Check-in to Queue
                        </Button>
                      )}

                      {isCheckedIn && hasQueueTicket && (
                        <Link to={`/tracker/${appt.queueEntryId?.trackerToken || ''}`}>
                          <Button size="sm" variant="outline" className="gap-1.5 text-xs text-sky-600 dark:text-sky-400">
                            <ExternalLink size={14} /> View Queue Ticket (#{appt.queueEntryId?.ticketNumber})
                          </Button>
                        </Link>
                      )}

                      <Button
                        onClick={() => handleDownloadICS(apptId)}
                        variant="outline"
                        size="sm"
                        className="gap-1.5 text-xs"
                        title="Download .ics calendar"
                      >
                        <Download size={14} /> Calendar
                      </Button>

                      {isConfirmed && (
                        <>
                          <Button
                            onClick={() => {
                              setSelectedApptToReschedule(appt);
                              setRescheduleModalOpen(true);
                            }}
                            variant="outline"
                            size="sm"
                            className="text-xs"
                          >
                            Reschedule
                          </Button>
                          <Button
                            onClick={() => {
                              setSelectedApptToCancel(appt);
                              setCancelModalOpen(true);
                            }}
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

      {/* ── Cancel Appointment Modal ── */}
      <Dialog open={cancelModalOpen} onOpenChange={setCancelModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Appointment</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this booking? This slot will be released to other customers.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Label htmlFor="cancelReason">Reason for cancellation (optional)</Label>
            <Input
              id="cancelReason"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g. Schedule conflict, feeling unwell"
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setCancelModalOpen(false)}>
              Keep Booking
            </Button>
            <Button variant="destructive" onClick={handleConfirmCancel} disabled={cancelling}>
              {cancelling ? <Loader2 size={16} className="animate-spin" /> : 'Confirm Cancellation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Reschedule Appointment Modal ── */}
      <Dialog open={rescheduleModalOpen} onOpenChange={setRescheduleModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reschedule Appointment</DialogTitle>
            <DialogDescription>
              Choose a new date and time for your appointment.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="resDate">New Date *</Label>
              <Input
                id="resDate"
                type="date"
                required
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resTime">New Time *</Label>
              <Input
                id="resTime"
                type="time"
                required
                value={rescheduleTime}
                onChange={(e) => setRescheduleTime(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setRescheduleModalOpen(false)}>
              Back
            </Button>
            <Button onClick={handleConfirmReschedule} disabled={rescheduling || !rescheduleDate}>
              {rescheduling ? <Loader2 size={16} className="animate-spin" /> : 'Confirm Reschedule'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
