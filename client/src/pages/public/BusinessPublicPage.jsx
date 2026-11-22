import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin, Phone, Mail, Clock, Calendar, Star,
  Heart, Share2, Users, Check, ArrowRight,
  Loader2, AlertCircle, Sparkles, Building2, ShieldCheck, Send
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
import { Textarea } from '@/components/ui/Textarea';
import { Progress } from '@/components/ui/Progress';
import { useSocket } from '@/hooks/useSocket';
import { useAuthStore } from '@/stores/authStore';
import api from '@/lib/api';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function BusinessPublicPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { isConnected, joinQueueRoom, leaveQueueRoom, on } = useSocket();

  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // Join Queue Modal State
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [selectedQueueId, setSelectedQueueId] = useState(null);
  const [partySize, setPartySize] = useState(1);
  const [notes, setNotes] = useState('');
  const [joiningQueue, setJoiningQueue] = useState(false);

  // Request to Join Modal (for unregistered places)
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requesterEmail, setRequesterEmail] = useState(user?.email || '');
  const [requestSent, setRequestSent] = useState(false);

  // Reviews State
  const [reviews, setReviews] = useState([]);
  const [ratingSummary, setRatingSummary] = useState(null);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [eligibleVisits, setEligibleVisits] = useState([]);
  const [selectedVisitId, setSelectedVisitId] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);

  // Fetch Public Profile
  const fetchProfile = useCallback(async () => {
    if (!slug) return;
    try {
      const res = await api.get(`/discovery/businesses/${slug}`);
      const data = res?.data || res;
      setBusiness(data);
      if (data?.queues?.length > 0 && !selectedQueueId) {
        setSelectedQueueId(data.queues[0].id);
      }
    } catch (err) {
      setError(err.message || 'Business profile not found');
    } finally {
      setLoading(false);
    }
  }, [slug, selectedQueueId]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // Fetch Reviews
  const fetchReviews = useCallback(async () => {
    if (!business?.id || !business.isOnQue) return;
    setLoadingReviews(true);
    try {
      const res = await api.get(`/businesses/${business.id}/reviews`);
      const payload = res?.data || res;
      setReviews(payload?.reviews || []);
      setRatingSummary(payload?.ratingSummary || null);
    } catch (err) {
      console.error('Failed to load reviews', err);
    } finally {
      setLoadingReviews(false);
    }
  }, [business?.id, business?.isOnQue]);

  useEffect(() => {
    if (business?.id && business.isOnQue) {
      fetchReviews();
    }
  }, [business?.id, business?.isOnQue, fetchReviews]);

  // Open Review Modal and verify visit eligibility
  const openReviewModal = async () => {
    if (!user) {
      navigate(`/login?redirect=/b/${slug}`);
      return;
    }
    setReviewModalOpen(true);
    setReviewError('');
    setReviewSuccess(false);

    try {
      const [ticketsRes, bookingsRes] = await Promise.all([
        api.get('/queue-entries/my-tickets').catch(() => ({ data: [] })),
        api.get('/appointments/my-bookings?type=past').catch(() => ({ data: [] })),
      ]);

      const completedTickets = (ticketsRes.data || [])
        .filter((t) => (t.businessId?._id || t.businessId) === business.id && t.status === 'completed')
        .map((t) => ({
          id: t._id || t.id,
          type: 'queue',
          label: `Queue Ticket #${t.ticketNumber} (${new Date(t.completedAt || t.createdAt).toLocaleDateString()})`,
        }));

      const completedBookings = (bookingsRes.data || [])
        .filter((b) => (b.businessId?._id || b.businessId) === business.id && b.status === 'completed')
        .map((b) => ({
          id: b._id || b.id,
          type: 'appointment',
          label: `Appointment (${new Date(b.scheduledStartTime).toLocaleDateString()})`,
        }));

      const allVisits = [...completedTickets, ...completedBookings];
      setEligibleVisits(allVisits);
      if (allVisits.length > 0) {
        setSelectedVisitId(allVisits[0].id);
      }
    } catch (err) {
      console.error('Failed to check visits', err);
    }
  };

  // Submit Review
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selectedVisitId && eligibleVisits.length === 0) {
      setReviewError('You need a verified completed visit at this business to submit a review.');
      return;
    }
    setSubmittingReview(true);
    setReviewError('');

    try {
      const chosenVisit = eligibleVisits.find((v) => v.id === selectedVisitId) || eligibleVisits[0];
      const payload = {
        rating: reviewRating,
        comment: reviewComment.trim(),
      };
      if (chosenVisit?.type === 'appointment') {
        payload.appointmentId = chosenVisit.id;
      } else if (chosenVisit?.type === 'queue') {
        payload.queueEntryId = chosenVisit.id;
      }

      await api.post(`/businesses/${business.id}/reviews`, payload);
      setReviewSuccess(true);
      setTimeout(() => {
        setReviewModalOpen(false);
        setReviewComment('');
        fetchReviews();
        fetchProfile();
      }, 1200);
    } catch (err) {
      setReviewError(err.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  // Real-time socket subscription for active queue updates
  useEffect(() => {
    if (!business?.queueStats?.primaryQueueId) return;
    const qId = business.queueStats.primaryQueueId;
    joinQueueRoom(qId);

    const unsubIssued = on('queue:ticket_issued', () => {
      fetchProfile();
    });

    const unsubCalled = on('ticket:called', () => {
      fetchProfile();
    });

    const unsubStatus = on('queue:status_changed', () => {
      fetchProfile();
    });

    return () => {
      leaveQueueRoom(qId);
      unsubIssued();
      unsubCalled();
      unsubStatus();
    };
  }, [business?.queueStats?.primaryQueueId, joinQueueRoom, leaveQueueRoom, on, fetchProfile]);

  // Toggle Favorite
  const handleToggleFavorite = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/favorites/${business.id}`);
      setBusiness((prev) => ({ ...prev, isFavorited: res.data?.isFavorited }));
    } catch (err) {
      console.error('Failed to toggle favorite', err);
    }
  };

  // Share Profile Link
  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Submit Join Queue
  const handleJoinQueue = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!selectedQueueId) return;

    setJoiningQueue(true);
    try {
      const res = await api.post(`/queues/${selectedQueueId}/join`, {
        partySize: Number(partySize) || 1,
        notes,
      });

      if (res.data?.trackerToken) {
        navigate(`/tracker/${res.data.trackerToken}`);
      } else {
        navigate('/app/tickets');
      }
    } catch (err) {
      alert(err.message || 'Failed to join queue');
    } finally {
      setJoiningQueue(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[hsl(var(--background))] flex flex-col items-center justify-center p-4">
        <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
        <p className="text-xs text-[hsl(var(--muted-foreground))] mt-2 font-mono">Loading business profile...</p>
      </div>
    );
  }

  if (error || !business) {
    return (
      <div className="min-h-screen bg-[hsl(var(--background))] flex flex-col items-center justify-center p-4 text-center">
        <AlertCircle className="h-10 w-10 text-destructive mb-2" />
        <h2 className="text-xl font-bold">Business Not Found</h2>
        <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1 max-w-sm">
          {error || 'This business page could not be located or may have been deactivated.'}
        </p>
        <Link to="/search" className="mt-4">
          <Button size="sm">Back to Search</Button>
        </Link>
      </div>
    );
  }

  const isOnQue = business.isOnQue;
  const isQueueOpen = business.queueStats?.isOpen;
  const waitingCount = business.queueStats?.waitingCount || 0;
  const todayDayIndex = new Date().getDay();

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] text-[hsl(var(--foreground))] pb-20">
      {/* ── Claim Banner (for unregistered places) ── */}
      {!isOnQue && (
        <div className="bg-sky-500/10 border-b border-sky-500/20 px-4 py-3 text-xs text-sky-700 dark:text-sky-300">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-sky-500 shrink-0" />
              <span>
                Is this your business? Claim it to enable live virtual queueing and appointment booking for your customers.
              </span>
            </div>
            <Link to="/biz/onboarding">
              <Button size="sm" className="h-7 text-xs bg-sky-600 hover:bg-sky-700 text-white shrink-0">
                Claim this business
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* ── Hero Banner ── */}
      <section className="bg-gradient-to-r from-[hsl(var(--que-brand)/0.12)] via-[hsl(var(--palette-rose)/0.15)] to-[hsl(var(--palette-cream)/0.3)] border-b border-[hsl(var(--border))] py-10 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              {isOnQue ? (
                <Badge className="bg-sky-500 text-white font-mono text-xs uppercase font-bold tracking-wider">
                  Verified on Que
                </Badge>
              ) : (
                <Badge variant="secondary" className="font-mono text-xs uppercase text-[hsl(var(--muted-foreground))]">
                  Public Listing
                </Badge>
              )}
              <span className="text-xs font-semibold capitalize text-[hsl(var(--muted-foreground))]">
                {business.category.replace('_', ' ')}
              </span>
              <span className="text-xs font-bold text-amber-500 flex items-center gap-1">
                <Star size={13} className="fill-amber-500" />
                {business.ratingAverage} ({business.ratingCount} reviews)
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{business.name}</h1>
            <p className="text-xs text-[hsl(var(--muted-foreground))] flex items-center gap-1.5">
              <MapPin size={13} /> {business.address?.street}, {business.address?.city}, {business.address?.state}
            </p>
          </div>

          {/* Social / Action Buttons */}
          <div className="flex items-center gap-2">
            {isOnQue && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleToggleFavorite}
                className={`gap-1.5 text-xs ${business.isFavorited ? 'text-rose-500 border-rose-500/40' : ''}`}
              >
                <Heart size={14} className={business.isFavorited ? 'fill-rose-500' : ''} />
                {business.isFavorited ? 'Favorited' : 'Favorite'}
              </Button>
            )}

            <Button variant="outline" size="sm" onClick={handleShare} className="gap-1.5 text-xs">
              <Share2 size={14} />
              {copied ? 'Link Copied!' : 'Share'}
            </Button>
          </div>
        </div>
      </section>

      {/* ── Main Content Area ── */}
      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 grid grid-cols-12 gap-8 items-start">
        {/* Left Column: Details & Tabs (8 Cols on desktop) */}
        <section className="col-span-12 lg:col-span-8 space-y-6">
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-4 max-w-lg">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="services">Services</TabsTrigger>
              <TabsTrigger value="hours">Hours</TabsTrigger>
              <TabsTrigger value="reviews">Reviews</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-4 pt-4">
              <Card className="rounded-2xl border-[hsl(var(--border))]">
                <CardHeader>
                  <CardTitle className="text-lg">About {business.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm leading-relaxed text-[hsl(var(--muted-foreground))]">
                  <p>{business.description || 'Welcome to our practice. We look forward to serving you.'}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[hsl(var(--border))] text-xs">
                    <div className="flex items-center gap-2">
                      <Phone size={14} className="text-[hsl(var(--primary))]" />
                      <span>{business.phone}</span>
                    </div>
                    {business.contactEmail && (
                      <div className="flex items-center gap-2">
                        <Mail size={14} className="text-[hsl(var(--primary))]" />
                        <span>{business.contactEmail}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Clock size={14} className="text-[hsl(var(--primary))]" />
                      <span>Timezone: {business.timezone || 'Local'}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {!isOnQue && business.providerAttribution && (
                <div className="p-3 rounded-xl bg-[hsl(var(--muted)/0.3)] border border-[hsl(var(--border))] text-[11px] text-[hsl(var(--muted-foreground))]">
                  Data source: {business.providerAttribution}
                </div>
              )}
            </TabsContent>

            {/* Services Tab */}
            <TabsContent value="services" className="space-y-3 pt-4">
              {business.services?.length === 0 ? (
                <Card className="rounded-2xl border-dashed border-[hsl(var(--border))] p-8 text-center text-xs text-[hsl(var(--muted-foreground))]">
                  No published services catalog available.
                </Card>
              ) : (
                business.services?.map((s) => (
                  <Card key={s.id} className="rounded-2xl border-[hsl(var(--border))]">
                    <CardContent className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <h4 className="font-bold text-sm">{s.name}</h4>
                        {s.description && (
                          <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">{s.description}</p>
                        )}
                        <div className="flex items-center gap-3 mt-1.5 text-xs font-mono text-[hsl(var(--muted-foreground))]">
                          <span>{s.durationMinutes} mins</span>
                          {s.price > 0 && <span className="font-bold text-[hsl(var(--foreground))]">${s.price}</span>}
                        </div>
                      </div>

                      {s.isBookable && (
                        <Link to={`/book/${business.id}`}>
                          <Button size="sm" variant="outline" className="text-xs gap-1">
                            <Calendar size={12} /> Book
                          </Button>
                        </Link>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            {/* Operating Hours Tab */}
            <TabsContent value="hours" className="space-y-4 pt-4">
              <Card className="rounded-2xl border-[hsl(var(--border))]">
                <CardHeader>
                  <CardTitle className="text-lg">Operating Hours</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="divide-y divide-[hsl(var(--border))] text-xs">
                    {(business.openingHours || []).map((h) => {
                      const isToday = h.dayOfWeek === todayDayIndex;
                      return (
                        <div
                          key={h.dayOfWeek}
                          className={`py-2.5 flex items-center justify-between ${
                            isToday ? 'font-bold text-[hsl(var(--primary))]' : 'text-[hsl(var(--foreground))]'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            {DAYS[h.dayOfWeek]}
                            {isToday && (
                              <Badge className="bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))] text-[9px] uppercase px-1.5 py-0">
                                Today
                              </Badge>
                            )}
                          </span>
                          <span className="font-mono">
                            {h.isClosed ? 'Closed' : `${h.open} – ${h.close}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Reviews Tab */}
            <TabsContent value="reviews" className="space-y-6 pt-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]">
                <div className="flex items-center gap-4">
                  <div className="text-4xl font-black text-[hsl(var(--primary))]">
                    {business.ratingAverage ? business.ratingAverage.toFixed(1) : '0.0'}
                  </div>
                  <div>
                    <div className="flex items-center text-amber-500">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < Math.round(business.ratingAverage || 0)
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-[hsl(var(--muted-foreground)/0.3)]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
                      Based on {business.ratingCount || 0} customer ratings
                    </p>
                  </div>
                </div>

                {isOnQue && (
                  <Button size="sm" onClick={openReviewModal} className="gap-1.5 text-xs font-semibold">
                    <Star size={14} /> Write a Review
                  </Button>
                )}
              </div>

              {/* Reviews List */}
              {loadingReviews ? (
                <div className="py-8 text-center text-xs text-[hsl(var(--muted-foreground))]">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
                  Loading customer reviews...
                </div>
              ) : reviews.length === 0 ? (
                <Card className="p-8 text-center rounded-2xl">
                  <p className="text-sm font-semibold">No reviews yet</p>
                  <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                    Customers who complete a visit at {business.name} can leave a verified review.
                  </p>
                </Card>
              ) : (
                <div className="space-y-4">
                  {reviews.map((r) => (
                    <Card key={r.id || r._id} className="rounded-2xl border-[hsl(var(--border))]">
                      <CardContent className="p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">{r.userId?.name || 'Customer'}</span>
                            {r.isVerifiedVisit && (
                              <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/30">
                                Verified Visit
                              </Badge>
                            )}
                          </div>
                          <span className="text-[11px] text-[hsl(var(--muted-foreground))]">
                            {new Date(r.createdAt).toLocaleDateString()}
                          </span>
                        </div>

                        <div className="flex items-center text-amber-500">
                          {Array.from({ length: 5 }, (_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${
                                i < r.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-[hsl(var(--muted-foreground)/0.3)]'
                              }`}
                            />
                          ))}
                        </div>

                        {r.comment && (
                          <p className="text-xs text-[hsl(var(--foreground))] leading-relaxed">
                            {r.comment}
                          </p>
                        )}

                        {r.businessReply?.text && (
                          <div className="mt-2 p-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--accent)/0.3)] text-xs space-y-1">
                            <span className="font-bold text-[hsl(var(--muted-foreground))] block">
                              Response from {business.name}:
                            </span>
                            <p className="text-[hsl(var(--foreground))]">{r.businessReply.text}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </section>

        {/* Right Column: Live Queue & Booking Action Card (4 Cols on desktop) */}
        <section className="col-span-12 lg:col-span-4 sticky top-28 space-y-4">
          {isOnQue ? (
            <Card className="rounded-2xl border-[hsl(var(--border))] shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-[hsl(var(--que-brand))] to-[hsl(var(--palette-rose))] p-4 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider opacity-90">Live Queue Status</span>
                  {isConnected && <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />}
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-3xl font-black">{waitingCount}</span>
                  <span className="text-xs font-medium opacity-80">people waiting</span>
                </div>
              </div>

              <CardContent className="p-5 space-y-4">
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[hsl(var(--muted-foreground))]">Status:</span>
                    <strong className={isQueueOpen ? 'text-emerald-600 font-bold' : 'text-[hsl(var(--muted-foreground))]'}>
                      {isQueueOpen ? 'Open for Joining' : 'Queue Closed'}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[hsl(var(--muted-foreground))]">Estimated Wait:</span>
                    <strong className="font-mono">{waitingCount * 15 || 15} minutes</strong>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-[hsl(var(--border))]">
                  {isQueueOpen ? (
                    <Button onClick={() => setJoinModalOpen(true)} className="w-full gap-2 font-bold">
                      <Users size={16} /> Join Virtual Queue
                    </Button>
                  ) : (
                    <Button disabled className="w-full text-xs">
                      Queue Closed for Walk-ins
                    </Button>
                  )}

                  <Link to={`/book/${business.id}`} className="block">
                    <Button variant="outline" className="w-full gap-2 text-xs">
                      <Calendar size={14} /> Schedule an Appointment
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ) : (
            /* Unregistered Listing Action Card (DIS-6) */
            <Card className="rounded-2xl border-[hsl(var(--border))] p-6 space-y-4 text-center">
              <div className="h-12 w-12 rounded-full bg-slate-100 dark:bg-slate-800 text-[hsl(var(--muted-foreground))] mx-auto flex items-center justify-center">
                <Building2 size={24} />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base">Not on Que yet</h3>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  This business is listed from public directories. Invite them to join Que to avoid waiting in line.
                </p>
              </div>

              {requestSent ? (
                <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-600 text-xs font-semibold flex items-center justify-center gap-1.5">
                  <Check size={16} /> Invitation request sent!
                </div>
              ) : (
                <Button onClick={() => setRequestModalOpen(true)} className="w-full gap-2 text-xs">
                  <Send size={14} /> Invite to Join Que
                </Button>
              )}
            </Card>
          )}
        </section>
      </main>

      {/* ── Join Queue Modal ── */}
      <Dialog open={joinModalOpen} onOpenChange={setJoinModalOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleJoinQueue}>
            <DialogHeader>
              <DialogTitle>Join Virtual Queue</DialogTitle>
              <DialogDescription>
                Get your digital ticket number and track your wait live without standing in line.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3">
              {business.queues?.length > 1 && (
                <div className="space-y-1.5">
                  <Label htmlFor="queueSelect">Select Queue</Label>
                  <select
                    id="queueSelect"
                    value={selectedQueueId || ''}
                    onChange={(e) => setSelectedQueueId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background))] text-sm"
                  >
                    {business.queues.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.name} ({q.status})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="partySize">Party Size</Label>
                <Input
                  id="partySize"
                  type="number"
                  min="1"
                  max="10"
                  required
                  value={partySize}
                  onChange={(e) => setPartySize(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="joinNotes">Notes or requests (optional)</Label>
                <Input
                  id="joinNotes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Need assistance with stroller"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setJoinModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={joiningQueue} className="gap-1.5">
                {joiningQueue ? <Loader2 size={16} className="animate-spin" /> : <Users size={16} />}
                Confirm & Get Ticket
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Write Review Modal (REV) ── */}
      <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
              Review {business?.name}
            </DialogTitle>
            <DialogDescription className="text-xs">
              PRD Requirement: Reviews are permitted only after a verified completed queue visit or appointment.
            </DialogDescription>
          </DialogHeader>

          {reviewSuccess ? (
            <div className="py-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto">
                <Check className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-sm">Review Submitted!</h4>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">Thank you for sharing your experience.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmitReview} className="space-y-4 pt-2">
              {reviewError && (
                <div className="p-3 text-xs rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-600 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{reviewError}</span>
                </div>
              )}

              {/* Star Rating Selector */}
              <div className="space-y-1.5">
                <Label className="text-xs">Rating</Label>
                <div className="flex items-center gap-1.5 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 hover:scale-110 transition-transform focus:outline-none"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= reviewRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-[hsl(var(--muted-foreground)/0.3)]'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-[hsl(var(--muted-foreground))] ml-2">
                    {reviewRating} of 5 stars
                  </span>
                </div>
              </div>

              {/* Verified Visit Selection */}
              {eligibleVisits.length > 0 ? (
                <div className="space-y-1.5">
                  <Label htmlFor="visitSelect" className="text-xs">Qualifying Completed Visit</Label>
                  <select
                    id="visitSelect"
                    value={selectedVisitId}
                    onChange={(e) => setSelectedVisitId(e.target.value)}
                    className="w-full text-xs bg-[hsl(var(--background))] border border-[hsl(var(--border))] rounded-lg px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-[hsl(var(--ring))]"
                  >
                    {eligibleVisits.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="p-3 text-xs rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <p className="font-semibold">No completed visit detected on this account.</p>
                  <p className="text-[11px] mt-0.5 opacity-90">
                    You can submit a review once you have completed a queue entry or appointment with this practice.
                  </p>
                </div>
              )}

              {/* Review Comment */}
              <div className="space-y-1.5">
                <Label htmlFor="reviewText" className="text-xs">Your Feedback (Optional)</Label>
                <Textarea
                  id="reviewText"
                  placeholder="How was the wait time, service quality, and overall experience?"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="text-xs"
                  rows={3}
                  maxLength={1000}
                />
              </div>

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setReviewModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submittingReview || eligibleVisits.length === 0}
                  className="bg-[hsl(var(--primary))]"
                >
                  {submittingReview ? 'Submitting...' : 'Post Review'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
