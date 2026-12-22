import { formatInTimeZone } from 'date-fns-tz';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Calendar as CalendarIcon, Clock, Check, CheckCircle2,
  AlertCircle, ChevronLeft, ArrowRight,
  Download, Loader2, Sparkles, MapPin, ShieldCheck
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { useAuthStore } from '@/stores/authStore';
import api from '@/lib/api';

export default function AppointmentBookingPage() {
  const { businessId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [step, setStep] = useState(1); // 1: Service, 2: Staff, 3: Date & Slot, 4: Details, 5: Confirmed
  const [business, setBusiness] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Selected State
  const [selectedService, setSelectedService] = useState(null);
  const [selectedStaff, setSelectedStaff] = useState(null); // null = Any Available
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1); // Default to tomorrow
    return d.toISOString().split('T')[0];
  });
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);

  // Hold State
  const [holding, setHolding] = useState(false);
  const [holdToken, setHoldToken] = useState(null);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState(300);
  const [holdExpired, setHoldExpired] = useState(false);

  // Customer Details Form
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  // Confirmed Appointment Data
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  // Fetch Business & Services
  useEffect(() => {
    async function loadData() {
      if (!businessId) return;
      try {
        const [bizRes, servRes] = await Promise.all([
          api.get(`/discovery/businesses/${businessId}`),
          api.get(`/businesses/${businessId}/services`),
        ]);
        setBusiness(bizRes.data);
        const tomorrow = new Date(Date.now() + 86400000);
        setSelectedDate(formatInTimeZone(tomorrow, bizRes.data.timezone || 'UTC', 'yyyy-MM-dd'));
        const bookableServices = (servRes.data || []).filter((s) => s.isActive && s.isBookable !== false);
        setServices(bookableServices);
        if (bookableServices.length > 0) {
          setSelectedService(bookableServices[0]);
        }
      } catch (err) {
        setError(err.message || 'Failed to load business information');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [businessId]);

  // Fetch available slots when service, date, or staff changes
  const fetchSlots = useCallback(async () => {
    if (!businessId || !selectedService || !selectedDate) return;
    setLoadingSlots(true);
    setSelectedSlot(null);
    try {
      const staffParam = selectedStaff?.userId?._id ? `&staffMemberId=${selectedStaff.userId._id}` : '';
      const res = await api.get(
        `/businesses/${businessId}/appointments/availability?serviceId=${selectedService.id || selectedService._id}&date=${selectedDate}${staffParam}`
      );
      setAvailableSlots(res.data?.slots || []);
    } catch (err) {
      console.error('Failed to load slots', err);
      setAvailableSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, [businessId, selectedService, selectedDate, selectedStaff]);

  useEffect(() => {
    if (step === 3) {
      fetchSlots();
    }
  }, [step, fetchSlots]);

  // Hold countdown timer
  useEffect(() => {
    if (step === 5 || !holdToken) return;
    if (holdSecondsLeft <= 0) {
      setHoldExpired(true);
      if (step === 4) setStep(3);
      setHoldToken(null);
      return;
    }
    const timer = setTimeout(() => setHoldSecondsLeft(prev => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [holdToken, holdSecondsLeft, step]);

  // Next 14 dates for strip
  const dateOptions = useMemo(() => {
    const list = [];
    const today = new Date(formatInTimeZone(new Date(), business?.timezone || 'UTC', 'yyyy-MM-dd') + 'T12:00:00Z');
    for (let i = 0; i < 14; i++) {
      const d = new Date(today);
      d.setUTCDate(today.getUTCDate() + i);
      const iso = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
      const dayNum = d.getUTCDate();
      const monthName = d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
      list.push({ iso, dayName, dayNum, monthName, isToday: i === 0 });
    }
    return list;
  }, [business?.timezone]);

  // Handle slot selection & hold placement
  const handleSelectSlot = async (slot) => {
    if (!slot.isAvailable || holding) return;
    setHolding(true);
    setError('');
    setHoldToken(null);
    setSelectedSlot(null);
    setHoldExpired(false);
    try {
      const res = await api.post('/appointments/hold', {
        businessId,
        serviceId: selectedService.id || selectedService._id,
        staffMemberId: selectedStaff?.userId?._id || null,
        startTime: slot.startTime,
      });
      if (res.data?.holdToken) {
        setSelectedSlot(slot);
        setHoldToken(res.data.holdToken);
        setHoldSecondsLeft(300); // 5 minutes
      }
    } catch (err) {
      setError(err.message || "Slot unavailable. Please select another time.");
      fetchSlots();
    } finally {
      setHolding(false);
    }
  };

  // Submit appointment booking
  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!selectedSlot || !holdToken) return;
    setBookingSubmitting(true);
    setError('');

    try {
      const res = await api.post('/appointments/book', {
        businessId,
        serviceId: selectedService.id || selectedService._id,
        staffMemberId: selectedStaff?.userId?._id || null,
        startTime: selectedSlot.startTime,
        holdToken,
        customerName,
        customerEmail,
        customerPhone,
        notes,
      });

      setConfirmedBooking(res.data);
      setStep(5); // Success step
    } catch (err) {
      setError(err.message || 'Failed to complete booking. Slot might have been taken.');
      setHoldToken(null);
      setStep(3);
    } finally {
      setBookingSubmitting(false);
    }
  };

  const downloadICS = () => {
    if (!confirmedBooking?._id && !confirmedBooking?.id) return;
    const apptId = confirmedBooking.id || confirmedBooking._id;
    api.get(`/appointments/${apptId}/ics`, {
      responseType: 'blob', headers: { 'X-Booking-Code': confirmedBooking.confirmationCode },
    }).then(blob => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'appointment.ics';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    }).catch(() => setError('Could not download calendar invitation'));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[hsl(var(--background))] flex flex-col items-center justify-center p-4">
        <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
        <p className="text-xs text-[hsl(var(--muted-foreground))] mt-2 font-mono">Loading booking schedule...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] text-[hsl(var(--foreground))] py-8 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Business Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[hsl(var(--border))]">
          <div>
            <Link
              to="/app"
              className="text-xs text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] flex items-center gap-1 mb-1"
            >
              <ChevronLeft size={14} /> Back to dashboard
            </Link>
            <h1 className="text-2xl font-black tracking-tight">{business?.name || 'Book Appointment'}</h1>
            <p className="text-xs text-[hsl(var(--muted-foreground))] flex items-center gap-1.5 mt-0.5">
              <MapPin size={12} /> {business?.address?.city || 'Local Location'} &bull; {business?.category || 'Service'}
            </p>
          </div>
          <Badge variant="outline" className="text-xs font-mono">
            Timezone: {business?.timezone || 'Local'}
          </Badge>
        </div>

        {/* Stepper Progress */}
        {step < 5 && (
          <div className="grid grid-cols-4 gap-2 text-center text-xs font-semibold">
            {[
              { num: 1, label: 'Service' },
              { num: 2, label: 'Staff' },
              { num: 3, label: 'Date & Slot' },
              { num: 4, label: 'Confirm' },
            ].map((s) => (
              <div
                key={s.num}
                className={`p-2.5 rounded-xl border transition-all ${
                  step === s.num
                    ? 'bg-[hsl(var(--primary))] text-white border-[hsl(var(--primary))] shadow-sm'
                    : step > s.num
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                    : 'bg-[hsl(var(--card))] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))]'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5">
                  {step > s.num ? <Check size={14} /> : <span>{s.num}.</span>}
                  <span>{s.label}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Active Hold Alert Banner */}
        {holdToken && step >= 3 && step < 5 && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={16} className="animate-spin text-amber-500" />
              <span>
                Slot reserved! Complete your booking within{' '}
                <strong className="font-mono font-bold">
                  {Math.floor(holdSecondsLeft / 60)}:
                  {String(holdSecondsLeft % 60).padStart(2, '0')}
                </strong>
              </span>
            </div>
            <span className="text-[10px] uppercase font-mono tracking-wider font-semibold">Hold Active</span>
          </div>
        )}

        {holdExpired && (
          <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
            <AlertCircle size={16} />
            <span>Your reservation hold expired. Please re-select your desired time slot.</span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* ── STEP 1: SELECT SERVICE ── */}
        {step === 1 && (
          <Card className="rounded-2xl border-[hsl(var(--border))]">
            <CardHeader>
              <CardTitle>Select a Service</CardTitle>
              <CardDescription>Choose the service you would like to book an appointment for</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {services.map((s) => {
                const isSelected = (selectedService?.id || selectedService?._id) === (s.id || s._id);
                return (
                  <div
                    key={s.id || s._id}
                    onClick={() => setSelectedService(s)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.05)] ring-2 ring-[hsl(var(--primary)/0.2)]'
                        : 'border-[hsl(var(--border))] hover:border-[hsl(var(--muted-foreground)/0.4)] bg-[hsl(var(--card))]'
                    }`}
                  >
                    <div>
                      <h4 className="font-bold text-base">{s.name}</h4>
                      {s.description && (
                        <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">{s.description}</p>
                      )}
                      <div className="flex items-center gap-3 mt-2 text-xs font-mono text-[hsl(var(--muted-foreground))]">
                        <span className="flex items-center gap-1">
                          <Clock size={12} /> {s.durationMinutes} mins
                        </span>
                        {s.price > 0 && <span className="font-bold text-[hsl(var(--foreground))]">${s.price}</span>}
                      </div>
                    </div>
                    <div
                      className={`h-5 w-5 rounded-full border flex items-center justify-center ${
                        isSelected
                          ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary))] text-white'
                          : 'border-[hsl(var(--border))]'
                      }`}
                    >
                      {isSelected && <Check size={12} />}
                    </div>
                  </div>
                );
              })}
            </CardContent>
            <CardFooter className="flex justify-end pt-4 border-t border-[hsl(var(--border))]">
              <Button onClick={() => setStep(2)} disabled={!selectedService} className="gap-1.5">
                Continue <ArrowRight size={16} />
              </Button>
            </CardFooter>
          </Card>
        )}

        {/* ── STEP 2: SELECT STAFF ── */}
        {step === 2 && (
          <Card className="rounded-2xl border-[hsl(var(--border))]">
            <CardHeader>
              <CardTitle>Select a Specialist (Optional)</CardTitle>
              <CardDescription>Choose a preferred staff member or select any available specialist</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div
                onClick={() => setSelectedStaff(null)}
                className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                  selectedStaff === null
                    ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.05)] ring-2 ring-[hsl(var(--primary)/0.2)]'
                    : 'border-[hsl(var(--border))] hover:border-[hsl(var(--muted-foreground)/0.4)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-[hsl(var(--primary)/0.1)] flex items-center justify-center text-[hsl(var(--primary))] font-bold">
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Any Available Specialist</h4>
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">
                      First available specialist for maximum booking slot availability
                    </p>
                  </div>
                </div>
                <div
                  className={`h-5 w-5 rounded-full border flex items-center justify-center ${
                    selectedStaff === null
                      ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary))] text-white'
                      : 'border-[hsl(var(--border))]'
                  }`}
                >
                  {selectedStaff === null && <Check size={12} />}
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between pt-4 border-t border-[hsl(var(--border))]">
              <Button variant="outline" onClick={() => setStep(1)} className="gap-1.5">
                <ChevronLeft size={16} /> Back
              </Button>
              <Button onClick={() => setStep(3)} className="gap-1.5">
                Continue to Date & Slots <ArrowRight size={16} />
              </Button>
            </CardFooter>
          </Card>
        )}

        {/* ── STEP 3: DATE & TIME SLOTS ── */}
        {step === 3 && (
          <Card className="rounded-2xl border-[hsl(var(--border))]">
            <CardHeader>
              <CardTitle>Choose Date & Time</CardTitle>
              <CardDescription>
                Showing available times in {business?.timezone || 'business local'} time
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Horizontal Date Picker Strip */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                {dateOptions.map((d) => {
                  const isSelected = selectedDate === d.iso;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      disabled={holding}
                      onClick={() => setSelectedDate(d.iso)}
                      className={`flex flex-col items-center justify-center min-w-[70px] py-3 px-2 rounded-2xl border text-center transition-all ${
                        isSelected
                          ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary))] text-white shadow-md'
                          : 'border-[hsl(var(--border))] hover:bg-[hsl(var(--muted)/0.5)] bg-[hsl(var(--card))]'
                      }`}
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-wider opacity-80">{d.dayName}</span>
                      <span className="text-xl font-black">{d.dayNum}</span>
                      <span className="text-[10px] opacity-80">{d.monthName}</span>
                    </button>
                  );
                })}
              </div>

              {/* Slot Grid by Period */}
              {loadingSlots ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-[hsl(var(--muted-foreground))]">
                  <Loader2 className="h-6 w-6 animate-spin text-[hsl(var(--primary))]" />
                  <p className="text-xs">Finding available appointment times...</p>
                </div>
              ) : availableSlots.length === 0 ? (
                <div className="py-12 text-center space-y-2 border border-dashed border-[hsl(var(--border))] rounded-2xl p-6">
                  <CalendarIcon className="h-8 w-8 mx-auto text-[hsl(var(--muted-foreground))]" />
                  <p className="text-sm font-semibold">No booking slots available on this date</p>
                  <p className="text-xs text-[hsl(var(--muted-foreground))]">
                    The business may be closed, on holiday, or fully booked. Please try another date.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {['morning', 'afternoon', 'evening'].map((period) => {
                    const periodSlots = availableSlots.filter((s) => s.period === period);
                    if (periodSlots.length === 0) return null;
                    return (
                      <div key={period} className="space-y-2.5">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
                          {period} Slots
                        </h4>
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                          {periodSlots.map((slot) => {
                            const isChosen = selectedSlot?.time === slot.time;
                            return (
                              <button
                                key={slot.time}
                                type="button"
                                disabled={holding || !slot.isAvailable}
                                onClick={() => handleSelectSlot(slot)}
                                className={`py-2 px-1 text-xs font-mono font-bold rounded-xl border transition-all ${
                                  isChosen
                                    ? 'bg-[hsl(var(--primary))] text-white border-[hsl(var(--primary))] ring-2 ring-[hsl(var(--primary)/0.2)]'
                                    : slot.isAvailable
                                    ? 'bg-[hsl(var(--card))] border-[hsl(var(--border))] hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))]'
                                    : 'opacity-40 line-through bg-[hsl(var(--muted)/0.3)] border-[hsl(var(--border))] cursor-not-allowed'
                                }`}
                              >
                                {slot.time}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
            <CardFooter className="flex justify-between pt-4 border-t border-[hsl(var(--border))]">
              <Button variant="outline" onClick={() => setStep(2)} className="gap-1.5">
                <ChevronLeft size={16} /> Back
              </Button>
              <Button onClick={() => setStep(4)} disabled={!selectedSlot || !holdToken || holding} className="gap-1.5">
                Continue to Details <ArrowRight size={16} />
              </Button>
            </CardFooter>
          </Card>
        )}

        {/* ── STEP 4: CUSTOMER DETAILS & NOTES ── */}
        {step === 4 && (
          <form onSubmit={handleConfirmBooking}>
            <Card className="rounded-2xl border-[hsl(var(--border))]">
              <CardHeader>
                <CardTitle>Customer Details & Booking Summary</CardTitle>
                <CardDescription>Enter your contact information to receive confirmation and arrival alerts</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Summary Box */}
                <div className="p-4 rounded-xl bg-[hsl(var(--muted)/0.4)] border border-[hsl(var(--border))] space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[hsl(var(--muted-foreground))]">Service:</span>
                    <strong className="font-bold">{selectedService?.name}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[hsl(var(--muted-foreground))]">Date & Time:</span>
                    <strong className="font-bold">
                      {selectedDate} at {selectedSlot?.time} ({business?.timezone || 'Local'})
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[hsl(var(--muted-foreground))]">Duration:</span>
                    <span>{selectedService?.durationMinutes} minutes</span>
                  </div>
                  {selectedService?.price > 0 && (
                    <div className="flex justify-between border-t border-[hsl(var(--border))] pt-2">
                      <span className="text-[hsl(var(--muted-foreground))]">Estimated Cost:</span>
                      <strong className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                        ${selectedService.price}
                      </strong>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="custName">Full Name *</Label>
                    <Input
                      id="custName"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Jane Doe"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="custPhone">Mobile Phone (for arrival text)</Label>
                    <Input
                      id="custPhone"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="custEmail">Email Address *</Label>
                  <Input
                    id="custEmail"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="jane@example.com"
                  />
                  <p className="text-[10px] text-[hsl(var(--muted-foreground))]">
                    We will send your confirmation and calendar invite here.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bookingNotes">Special Instructions or Notes (Optional)</Label>
                  <Input
                    id="bookingNotes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Any specific requests or requirements"
                  />
                </div>
              </CardContent>
              <CardFooter className="flex justify-between pt-4 border-t border-[hsl(var(--border))]">
                <Button type="button" variant="outline" onClick={() => setStep(3)} className="gap-1.5">
                  <ChevronLeft size={16} /> Back
                </Button>
                <Button type="submit" disabled={bookingSubmitting || !holdToken} className="gap-1.5">
                  {bookingSubmitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Confirming...
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={16} /> Confirm Appointment
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>
          </form>
        )}

        {/* ── STEP 5: CONFIRMATION SUCCESS ── */}
        {step === 5 && confirmedBooking && (
          <Card className="rounded-2xl border-[hsl(var(--border))] text-center p-6 space-y-6">
            <div className="h-16 w-16 rounded-full bg-emerald-500/15 border-2 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center animate-bounce">
              <CheckCircle2 size={36} />
            </div>

            <div className="space-y-2">
              <Badge className="bg-emerald-500 text-white font-mono text-xs px-3 py-1">
                Booking Confirmed
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-black">You are all set!</h2>
              <p className="text-sm text-[hsl(var(--muted-foreground))] max-w-md mx-auto">
                Your appointment has been confirmed with {business?.name}. An email confirmation with details has been sent.
              </p>
            </div>

            {/* Confirmation Pill Card */}
            <div className="max-w-md mx-auto p-4 rounded-2xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] text-left space-y-3 shadow-sm">
              <div className="flex justify-between items-center border-b border-[hsl(var(--border))] pb-2">
                <span className="text-xs text-[hsl(var(--muted-foreground))]">Confirmation Code</span>
                <span className="font-mono text-base font-black text-[hsl(var(--primary))]">
                  {confirmedBooking.confirmationCode}
                </span>
              </div>
              <div className="space-y-1 text-xs">
                <p>
                  <strong className="text-[hsl(var(--muted-foreground))]">Service:</strong> {selectedService?.name}
                </p>
                <p>
                  <strong className="text-[hsl(var(--muted-foreground))]">Scheduled Time:</strong>{' '}
                  {new Date(confirmedBooking.scheduledStartTime).toLocaleString('en-US', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
                <p>
                  <strong className="text-[hsl(var(--muted-foreground))]">Location:</strong>{' '}
                  {business?.address?.street}, {business?.address?.city}
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Button onClick={downloadICS} variant="outline" className="gap-2 w-full sm:w-auto">
                <Download size={16} /> Add to Calendar (.ics)
              </Button>
              <Button onClick={() => navigate('/app/bookings')} className="gap-2 w-full sm:w-auto">
                View My Bookings <ArrowRight size={16} />
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
