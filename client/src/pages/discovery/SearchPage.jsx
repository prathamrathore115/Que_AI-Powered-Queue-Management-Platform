import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  Search, MapPin, Filter, Star, Clock, Users,
  Heart, ExternalLink, Sparkles, AlertCircle, Loader2,
  Calendar, Building2, Map, List, Send, Check, ArrowRight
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
import DiscoveryMap from '@/components/discovery/DiscoveryMap';
import { useAuthStore } from '@/stores/authStore';
import api from '@/lib/api';

const CATEGORIES = [
  { id: 'all', label: 'All Categories' },
  { id: 'clinic', label: 'Clinics & Health' },
  { id: 'salon_barber', label: 'Salons & Barbers' },
  { id: 'restaurant', label: 'Restaurants & Dining' },
  { id: 'automotive', label: 'Auto Services' },
  { id: 'government_university', label: 'Gov & University' },
  { id: 'other', label: 'Other Services' },
];

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // Search State
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [openNow, setOpenNow] = useState(false);
  const [queueOnly, setQueueOnly] = useState(false);
  const [bookingsOnly, setBookingsOnly] = useState(false);
  const [sortBy, setSortBy] = useState('relevance');

  // Results State
  const [results, setResults] = useState([]);
  const [totalQue, setTotalQue] = useState(0);
  const [totalPublic, setTotalPublic] = useState(0);
  const [providerNotice, setProviderNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedBusiness, setSelectedBusiness] = useState(null);

  // Mobile View Toggle
  const [mobileView, setMobileView] = useState('list'); // 'list' | 'map'

  // Request to Join Dialog State
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [targetListing, setTargetListing] = useState(null);
  const [requesterEmail, setRequesterEmail] = useState(user?.email || '');
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  const [requestSuccess, setRequestSuccess] = useState(false);

  // Search Execution
  const executeSearch = useCallback(async () => {
    setLoading(true);
    try {
      let url = `/discovery/search?query=${encodeURIComponent(query)}&category=${category}&sort=${sortBy}`;
      if (openNow) url += '&openNow=true';
      if (queueOnly) url += '&queueOnly=true';
      if (bookingsOnly) url += '&bookingsOnly=true';

      const res = await api.get(url);
      const payload = res?.data || res || {};
      setResults(Array.isArray(payload.results) ? payload.results : []);
      setTotalQue(payload.totalQue || 0);
      setTotalPublic(payload.totalPublic || 0);
      setProviderNotice(payload.providerNotice || null);
    } catch (err) {
      console.error('Search failed', err);
    } finally {
      setLoading(false);
    }
  }, [query, category, openNow, queueOnly, bookingsOnly, sortBy]);

  useEffect(() => {
    executeSearch();
  }, [executeSearch]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    executeSearch();
  };

  // Toggle Favorite
  const handleToggleFavorite = async (e, bizId) => {
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/favorites/${bizId}`);
      setResults((prev) =>
        prev.map((b) => (b.id === bizId ? { ...b, isFavorited: res.data?.isFavorited } : b))
      );
    } catch (err) {
      console.error('Failed to toggle favorite', err);
    }
  };

  // Submit Request to Join
  const handleRequestToJoin = async (e) => {
    e.preventDefault();
    if (!targetListing) return;
    setRequestSubmitting(true);
    try {
      await api.post(`/discovery/listings/${targetListing.id}/request-to-join`, {
        businessName: targetListing.name,
        businessAddress: `${targetListing.address?.street || ''}, ${targetListing.address?.city || ''}`,
        requesterEmail,
      });
      setRequestSuccess(true);
      setTimeout(() => {
        setRequestModalOpen(false);
        setRequestSuccess(false);
        setTargetListing(null);
      }, 2000);
    } catch (err) {
      alert(err.message || 'Failed to submit request');
    } finally {
      setRequestSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      {/* ── Top Search Header Bar ── */}
      <header className="sticky top-0 z-30 border-b border-[hsl(var(--border))] bg-[hsl(var(--card)/0.85)] backdrop-blur-xl px-4 py-3 sm:px-8">
        <div className="max-w-7xl mx-auto space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--muted-foreground))]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search clinics, salons, restaurants, auto services..."
                className="pl-10 h-11 rounded-2xl bg-[hsl(var(--background))] text-sm"
              />
            </div>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-11 px-3 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--background))] text-xs font-semibold hidden sm:block"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            <Button type="submit" className="h-11 px-5 rounded-2xl gap-1.5 text-xs font-bold shrink-0">
              <Search size={14} /> Search
            </Button>
          </form>

          {/* Filter Chips & Mobile View Toggle */}
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 scrollbar-none text-xs">
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setQueueOnly(!queueOnly)}
                className={`px-3 py-1.5 rounded-xl border transition-all ${
                  queueOnly
                    ? 'bg-[hsl(var(--primary))] text-white border-[hsl(var(--primary))] shadow-sm'
                    : 'bg-[hsl(var(--muted)/0.4)] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]'
                }`}
              >
                ● Live Queue on Que
              </button>

              <button
                type="button"
                onClick={() => setOpenNow(!openNow)}
                className={`px-3 py-1.5 rounded-xl border transition-all ${
                  openNow
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-[hsl(var(--muted)/0.4)] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]'
                }`}
              >
                Open Now
              </button>

              <button
                type="button"
                onClick={() => setBookingsOnly(!bookingsOnly)}
                className={`px-3 py-1.5 rounded-xl border transition-all ${
                  bookingsOnly
                    ? 'bg-[hsl(var(--primary))] text-white border-[hsl(var(--primary))] shadow-sm'
                    : 'bg-[hsl(var(--muted)/0.4)] border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]'
                }`}
              >
                Accepts Bookings
              </button>
            </div>

            {/* Sort & Mobile Map Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-8 text-[11px] px-2.5 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background))]"
              >
                <option value="relevance">Best Match</option>
                <option value="wait">Shortest Wait</option>
                <option value="rating">Top Rated</option>
              </select>

              {/* Mobile View Toggle */}
              <div className="flex sm:hidden border border-[hsl(var(--border))] rounded-xl p-0.5">
                <button
                  type="button"
                  onClick={() => setMobileView('list')}
                  className={`p-1.5 rounded-lg ${mobileView === 'list' ? 'bg-[hsl(var(--primary))] text-white' : ''}`}
                >
                  <List size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileView('map')}
                  className={`p-1.5 rounded-lg ${mobileView === 'map' ? 'bg-[hsl(var(--primary))] text-white' : ''}`}
                >
                  <Map size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Provider Degradation Notice */}
      {providerNotice && (
        <div className="max-w-7xl mx-auto px-4 py-2 mt-2">
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex items-center gap-2">
            <AlertCircle size={15} />
            <span>{providerNotice}</span>
          </div>
        </div>
      )}

      {/* ── Main Split Discovery Layout ── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-6 grid grid-cols-12 gap-6 items-start">
        {/* Left Column: Result Cards List (7 Cols on desktop) */}
        <section
          className={`col-span-12 lg:col-span-7 space-y-4 ${
            mobileView === 'map' ? 'hidden sm:block' : 'block'
          }`}
        >
          {/* Results Count Header */}
          <div className="flex items-center justify-between text-xs text-[hsl(var(--muted-foreground))] pb-2 border-b border-[hsl(var(--border))]">
            <span>
              Found <strong>{results.length}</strong> places (
              <span className="text-[hsl(var(--primary))] font-bold">{totalQue} on Que</span>
              {totalPublic > 0 && <span> &bull; {totalPublic} public listings</span>})
            </span>
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-[hsl(var(--muted-foreground))]">
              <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
              <p className="text-sm">Searching businesses and live queues...</p>
            </div>
          ) : results.length === 0 ? (
            <Card className="rounded-2xl border-dashed border-[hsl(var(--border))] p-8 text-center space-y-3">
              <Building2 className="h-10 w-10 mx-auto text-[hsl(var(--muted-foreground))]" />
              <h3 className="text-base font-bold">No matching places found</h3>
              <p className="text-xs text-[hsl(var(--muted-foreground))] max-w-sm mx-auto">
                Try widening your search terms, clearing category filters, or searching for a different city.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                  setQueueOnly(false);
                  setOpenNow(false);
                }}
              >
                Reset Filters
              </Button>
            </Card>
          ) : (
            results.map((biz) => {
              const isOnQue = biz.isOnQue;
              const hasQueue = biz.queueStats?.hasQueue;
              const isOpen = biz.queueStats?.isOpen;
              const waiting = biz.queueStats?.waitingCount || 0;
              const waitMins = biz.queueStats?.estimatedWaitMinutes || 15;

              return (
                <Card
                  key={biz.id}
                  onClick={() => setSelectedBusiness(biz)}
                  className={`rounded-2xl border transition-all cursor-pointer hover:shadow-md ${
                    selectedBusiness?.id === biz.id
                      ? 'border-[hsl(var(--primary))] ring-2 ring-[hsl(var(--primary)/0.2)]'
                      : 'border-[hsl(var(--border))]'
                  }`}
                >
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Labeling (DIS-4) */}
                          {isOnQue ? (
                            <Badge className="bg-sky-500 text-white font-mono text-[10px] uppercase font-bold tracking-wider">
                              On Que
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="font-mono text-[10px] uppercase text-[hsl(var(--muted-foreground))]">
                              Not on Que yet
                            </Badge>
                          )}

                          <span className="text-xs font-semibold capitalize text-[hsl(var(--muted-foreground))]">
                            {biz.category.replace('_', ' ')}
                          </span>

                          <span className="text-xs font-bold text-amber-500 flex items-center gap-1">
                            <Star size={12} className="fill-amber-500" />
                            {biz.ratingAverage}
                          </span>
                        </div>

                        <Link to={isOnQue ? `/b/${biz.slug || biz.id}` : '#'} className="hover:underline">
                          <h3 className="text-lg font-bold tracking-tight text-[hsl(var(--foreground))]">
                            {biz.name}
                          </h3>
                        </Link>

                        <p className="text-xs text-[hsl(var(--muted-foreground))] flex items-center gap-1">
                          <MapPin size={12} /> {biz.address?.street}, {biz.address?.city}
                        </p>
                      </div>

                      {/* Favorite Button (DIS-5) */}
                      {isOnQue && (
                        <button
                          type="button"
                          onClick={(e) => handleToggleFavorite(e, biz.id)}
                          className="p-2 rounded-full border border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))] transition-colors"
                          title={biz.isFavorited ? 'Remove from favorites' : 'Save to favorites'}
                        >
                          <Heart
                            size={16}
                            className={
                              biz.isFavorited
                                ? 'fill-rose-500 text-rose-500'
                                : 'text-[hsl(var(--muted-foreground))]'
                            }
                          />
                        </button>
                      )}
                    </div>

                    {/* Queued Stats Chip or Provider Attribution */}
                    {isOnQue ? (
                      <div className="flex items-center justify-between pt-2 border-t border-[hsl(var(--border))] text-xs">
                        <div className="flex items-center gap-3">
                          {isOpen ? (
                            <span className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                              Queue Open &bull; {waiting} waiting (~{waitMins}m wait)
                            </span>
                          ) : hasQueue ? (
                            <span className="text-[hsl(var(--muted-foreground))]">Queue Closed</span>
                          ) : (
                            <span className="text-[hsl(var(--muted-foreground))]">Appointments only</span>
                          )}
                        </div>

                        {/* Direct Action Buttons */}
                        <div className="flex items-center gap-2">
                          {biz.isBookable && (
                            <Link to={`/book/${biz.id}`}>
                              <Button size="sm" variant="outline" className="h-7 text-xs gap-1">
                                <Calendar size={12} /> Book
                              </Button>
                            </Link>
                          )}
                          <Link to={`/b/${biz.slug || biz.id}`}>
                            <Button size="sm" className="h-7 text-xs gap-1">
                              View <ArrowRight size={12} />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ) : (
                      /* Unregistered Public Listing Actions (DIS-4, DIS-6) */
                      <div className="flex items-center justify-between pt-2 border-t border-[hsl(var(--border))] text-[11px] text-[hsl(var(--muted-foreground))]">
                        <span>{biz.providerAttribution}</span>
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            setTargetListing(biz);
                            setRequestModalOpen(true);
                          }}
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs gap-1 text-[hsl(var(--primary))]"
                        >
                          <Send size={12} /> Invite to Que
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </section>

        {/* Right Column: Sticky Interactive Leaflet Map (5 Cols on desktop) */}
        <section
          className={`col-span-12 lg:col-span-5 h-[calc(100vh-160px)] sticky top-28 ${
            mobileView === 'list' ? 'hidden sm:block' : 'block'
          }`}
        >
          <DiscoveryMap
            results={results}
            selectedBusiness={selectedBusiness}
            onSelectBusiness={(b) => setSelectedBusiness(b)}
          />
        </section>
      </main>

      {/* ── Request to Join Modal (DIS-6) ── */}
      <Dialog open={requestModalOpen} onOpenChange={setRequestModalOpen}>
        <DialogContent className="sm:max-w-md">
          {requestSuccess ? (
            <div className="py-6 text-center space-y-3">
              <div className="h-12 w-12 rounded-full bg-emerald-500/15 text-emerald-600 mx-auto flex items-center justify-center">
                <Check size={24} />
              </div>
              <h3 className="text-base font-bold">Invitation Request Recorded!</h3>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">
                Thank you! We have added {targetListing?.name} to our community outreach list to invite them to join Que.
              </p>
            </div>
          ) : (
            <form onSubmit={handleRequestToJoin}>
              <DialogHeader>
                <DialogTitle>Invite this business to join Que</DialogTitle>
                <DialogDescription>
                  Help {targetListing?.name} stop waiting lines. We will invite them to set up virtual queues on Que.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 py-3">
                <div className="p-3 rounded-xl bg-[hsl(var(--muted)/0.4)] border border-[hsl(var(--border))] space-y-1 text-xs">
                  <p className="font-bold">{targetListing?.name}</p>
                  <p className="text-[hsl(var(--muted-foreground))]">
                    {targetListing?.address?.street}, {targetListing?.address?.city}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reqEmail">Your Email (to notify you when they join)</Label>
                  <Input
                    id="reqEmail"
                    type="email"
                    required
                    value={requesterEmail}
                    onChange={(e) => setRequesterEmail(e.target.value)}
                    placeholder="your.email@example.com"
                  />
                </div>
              </div>

              <DialogFooter className="gap-2 sm:gap-0">
                <Button type="button" variant="outline" onClick={() => setRequestModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={requestSubmitting} className="gap-1.5">
                  {requestSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  Send Request
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
