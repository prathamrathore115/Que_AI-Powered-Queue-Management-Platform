import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, MapPin, ArrowRight, Clock, Users, ShieldCheck,
  Sparkles, ChevronDown, Bell, Calendar,
  Building2, Scissors, Stethoscope, Utensils, Wrench, Landmark
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { DotLine } from '@/components/ui/DotLine';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuthStore } from '@/stores/authStore';

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (locationQuery.trim()) params.set('location', locationQuery.trim());
    const queryString = params.toString();
    navigate(queryString ? `/search?${queryString}` : '/search');
  };

  // Interactive Sandbox Queue State
  const [demoJoined, setDemoJoined] = useState(false);
  const [demoAhead, setDemoAhead] = useState(3);
  const [demoTicket, setDemoTicket] = useState('A-108');

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState(null);

  // Feature Showcase Tab State
  const [activeTab, setActiveTab] = useState('customers');

  const handleSimulateAdvance = () => {
    if (demoAhead > 0) {
      setDemoAhead((prev) => prev - 1);
    } else {
      setDemoAhead(3);
      setDemoTicket(`A-${Math.floor(100 + Math.random() * 900)}`);
    }
  };

  const categories = [
    { label: 'Clinics & Urgent Care', icon: Stethoscope, count: '120+ active' },
    { label: 'Salons & Barbershops', icon: Scissors, count: '85+ active' },
    { label: 'Restaurants & Cafes', icon: Utensils, count: '190+ active' },
    { label: 'Vehicle Service Centers', icon: Wrench, count: '45+ active' },
    { label: 'Government & University', icon: Landmark, count: '30+ active' },
  ];

  const faqs = [
    {
      q: 'How does Que estimate wait times?',
      a: 'Que combines actual completed service durations with queue length. If a business is new, Que uses a reliable baseline estimator (people ahead × typical service duration). As more entries complete, our machine learning model adapts to time of day, day of week, and staff pace.',
    },
    {
      q: 'Do customers need to download an app?',
      a: 'No! Que is a responsive web application and Progressive Web App (PWA). Customers can discover businesses, join queues, and watch real-time updates directly in their mobile or desktop browser without installing anything.',
    },
    {
      q: 'How does Que prevent duplicate tickets and double bookings?',
      a: 'Our server employs atomic counters and short-lived soft holds on calendar slots. Parallel requests are locked at the database level to ensure zero duplicate tickets and zero double bookings.',
    },
    {
      q: 'Can staff manage walk-in customers who do not have an account?',
      a: 'Yes. The Queue Console allows staff to add walk-in entries in one click, optionally recording a phone number for SMS or printing a physical ticket with a live tracking QR code.',
    },
    {
      q: 'Is there a free trial for businesses?',
      a: 'Yes, businesses can register, set up their services and staff, and manage queues completely free during our launch period with no credit card required.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[hsl(var(--background))] text-[hsl(var(--foreground))] selection:bg-[hsl(var(--primary))] selection:text-white">
      {/* ── 1. Sticky Glass Navbar ── */}
      <nav className="sticky top-0 z-50 border-b border-[hsl(var(--border)/0.8)] bg-[hsl(var(--background)/0.8)] backdrop-blur-xl transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[hsl(var(--primary))] flex items-center justify-center font-bold text-white shadow-[var(--shadow-glow)]">
              Q
            </div>
            <span className="font-extrabold text-xl tracking-tight">Que</span>
          </Link>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-[hsl(var(--muted-foreground))]">
            <a href="#how-it-works" className="hover:text-[hsl(var(--foreground))] transition-colors">How It Works</a>
            <a href="#features" className="hover:text-[hsl(var(--foreground))] transition-colors">Features</a>
            <a href="#demo" className="hover:text-[hsl(var(--foreground))] transition-colors">Live Demo</a>
            <a href="#faq" className="hover:text-[hsl(var(--foreground))] transition-colors">FAQ</a>
            <Link to="/dev/gallery" className="text-xs font-mono px-2 py-0.5 rounded bg-[hsl(var(--muted))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--primary)/0.1)] transition-colors">
              Gallery ↗
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link to={user?.globalRole === 'business_owner' ? '/biz' : '/app'}>
                <Button size="sm">Dashboard →</Button>
              </Link>
            ) : (
              <>
                <Link to="/login" className="hidden sm:inline-block">
                  <Button variant="ghost" size="sm">Sign In</Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* ── 2. Hero Section ── */}
      <section className="relative overflow-hidden pt-12 pb-20 md:py-28 gradient-mesh">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy & Search */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card))] text-xs font-medium shadow-sm">
                <Sparkles size={14} className="text-[hsl(var(--primary))]" />
                <span>Next-generation queue orchestration platform</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1]">
                Skip the wait. <br />
                <span className="bg-gradient-to-r from-[hsl(var(--que-brand))] to-[hsl(var(--accent-glow))] bg-clip-text text-transparent">
                  Keep your place.
                </span>
              </h1>

              <p className="text-lg sm:text-xl text-[hsl(var(--muted-foreground))] max-w-2xl mx-auto lg:mx-0 font-normal">
                Join virtual queues remotely, book appointments, track real-time queue progress with spring physics, and arrive right on your turn.
              </p>

              {/* Universal Search Bar */}
              <form
                onSubmit={handleSearchSubmit}
                className="p-2 sm:p-2.5 rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-[var(--shadow-xl)] flex flex-col sm:flex-row gap-2 max-w-2xl mx-auto lg:mx-0"
              >
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--foreground-subtle))]" />
                  <input
                    type="text"
                    placeholder="Search clinic, haircut, dental..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-transparent pl-10 pr-3 py-2 text-sm outline-none placeholder:text-[hsl(var(--foreground-subtle))]"
                  />
                </div>
                <div className="relative sm:w-48 border-t sm:border-t-0 sm:border-l border-[hsl(var(--border))] pt-2 sm:pt-0 sm:pl-2">
                  <MapPin className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--foreground-subtle))]" />
                  <input
                    type="text"
                    placeholder="Location"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    className="w-full bg-transparent pl-8 pr-3 py-2 text-sm outline-none placeholder:text-[hsl(var(--foreground-subtle))]"
                  />
                </div>
                <Button type="submit" className="w-full sm:w-auto px-6 font-semibold">
                  Find Services
                </Button>
              </form>

              {/* CTAs */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
                <Link to="/search">
                  <Button variant="default" size="lg" className="gap-2">
                    Find a Business <ArrowRight size={16} />
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="outline" size="lg" className="gap-2">
                    <Building2 size={16} /> Register Your Business
                  </Button>
                </Link>
              </div>
            </div>

            {/* Right Interactive Phone Mockup */}
            <div className="lg:col-span-5 flex justify-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="relative w-full max-w-sm rounded-[3rem] border-8 border-[hsl(var(--card))] bg-[hsl(var(--background))] p-5 shadow-[var(--shadow-2xl)] ring-1 ring-[hsl(var(--border))]"
              >
                {/* Speaker pill notch */}
                <div className="mx-auto h-4 w-28 rounded-full bg-[hsl(var(--card))] mb-4" />

                {/* Simulated Screen */}
                <div className="space-y-4">
                  {/* Business Header */}
                  <div className="flex items-center justify-between border-b border-[hsl(var(--border))] pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-xl bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))] flex items-center justify-center font-bold">
                        ⚕
                      </div>
                      <div>
                        <h4 className="font-bold text-sm leading-none">Metro Health Clinic</h4>
                        <p className="text-[11px] text-[hsl(var(--muted-foreground))] mt-0.5">Express Walk-in Queue</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px] text-emerald-500 border-emerald-500/30">
                      Open
                    </Badge>
                  </div>

                  {/* Ticket Card */}
                  <div className="rounded-2xl border border-[hsl(var(--primary)/0.3)] bg-gradient-to-br from-[hsl(var(--primary)/0.08)] to-transparent p-5 space-y-3 relative overflow-hidden">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Your Ticket</span>
                        <div className="text-3xl font-black tracking-tight text-[hsl(var(--primary))]">
                          #B-042
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[hsl(var(--primary))] text-white shadow-sm">
                        Waiting
                      </span>
                    </div>

                    {/* DotLine Queue Visual */}
                    <div className="py-2">
                      <DotLine totalAhead={2} size="md" />
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[hsl(var(--border))] text-center">
                      <div>
                        <div className="text-lg font-bold">2</div>
                        <div className="text-[10px] text-[hsl(var(--muted-foreground))]">People Ahead</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-[hsl(var(--primary))]">~8 min</div>
                        <div className="text-[10px] text-[hsl(var(--muted-foreground))]">Est. Wait</div>
                      </div>
                    </div>
                  </div>

                  {/* Action Notification */}
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-[hsl(var(--muted))] text-xs">
                    <Bell size={16} className="text-[hsl(var(--primary))] shrink-0" />
                    <span>We will ping you when there is 1 person ahead.</span>
                  </div>

                  {/* Actions */}
                  <Button variant="outline" className="w-full text-xs" size="sm">
                    View Live Ticket Details
                  </Button>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Trust Strip / Categories ── */}
      <section className="border-y border-[hsl(var(--border))] bg-[hsl(var(--card)/0.5)] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs uppercase tracking-widest text-center text-[hsl(var(--foreground-subtle))] font-semibold mb-6">
            Trusted across walk-in and appointment service industries
          </p>
          <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
            {categories.map((cat, idx) => {
              const Icon = cat.icon;
              return (
                <div
                  key={idx}
                  className="flex items-center gap-2.5 px-4 py-2 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-sm hover:border-[hsl(var(--primary))] transition-colors"
                >
                  <Icon size={16} className="text-[hsl(var(--primary))]" />
                  <span className="text-xs font-semibold">{cat.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 4. How It Works ── */}
      <section id="how-it-works" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-4 max-w-2xl mx-auto mb-16">
          <Badge variant="outline">Simple & Frictionless</Badge>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            How Que works in 3 steps
          </h2>
          <p className="text-[hsl(var(--muted-foreground))] text-base">
            No endless waiting rooms. No guessing when your turn will come.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="p-8 rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] space-y-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="h-12 w-12 rounded-2xl bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))] flex items-center justify-center font-bold text-xl">
              1
            </div>
            <h3 className="text-xl font-bold">Discover & Select</h3>
            <p className="text-sm text-[hsl(var(--muted-foreground))] leading-relaxed">
              Find verified clinics, salons, or offices near you with instant visibility into queue statuses and open appointment slots.
            </p>
          </div>

          <div className="p-8 rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] space-y-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="h-12 w-12 rounded-2xl bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))] flex items-center justify-center font-bold text-xl">
              2
            </div>
            <h3 className="text-xl font-bold">Join or Book</h3>
            <p className="text-sm text-[hsl(var(--muted-foreground))] leading-relaxed">
              Join the virtual queue with a single tap, or lock in a guaranteed appointment slot with our conflict-free booking guard.
            </p>
          </div>

          <div className="p-8 rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] space-y-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="h-12 w-12 rounded-2xl bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))] flex items-center justify-center font-bold text-xl">
              3
            </div>
            <h3 className="text-xl font-bold">Track & Arrive</h3>
            <p className="text-sm text-[hsl(var(--muted-foreground))] leading-relaxed">
              Watch your dot advance in real time. We notify you when your turn approaches so you arrive right when the business is ready.
            </p>
          </div>
        </div>
      </section>

      {/* ── 5. Features Showcase (Tabbed) ── */}
      <section id="features" className="py-20 bg-[hsl(var(--card)/0.4)] border-y border-[hsl(var(--border))]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Built for both sides of the counter
            </h2>
            <div className="inline-flex p-1 rounded-[var(--radius-xl)] bg-[hsl(var(--muted))] border border-[hsl(var(--border))]">
              <button
                onClick={() => setActiveTab('customers')}
                className={`py-2 px-6 rounded-[var(--radius-lg)] text-xs font-semibold transition-all ${
                  activeTab === 'customers'
                    ? 'bg-[hsl(var(--card))] text-[hsl(var(--foreground))] shadow-sm'
                    : 'text-[hsl(var(--muted-foreground))]'
                }`}
              >
                For Customers
              </button>
              <button
                onClick={() => setActiveTab('businesses')}
                className={`py-2 px-6 rounded-[var(--radius-lg)] text-xs font-semibold transition-all ${
                  activeTab === 'businesses'
                    ? 'bg-[hsl(var(--card))] text-[hsl(var(--foreground))] shadow-sm'
                    : 'text-[hsl(var(--muted-foreground))]'
                }`}
              >
                For Businesses
              </button>
            </div>
          </div>

          {activeTab === 'customers' ? (
            <div className="grid md:grid-cols-3 gap-6">
              <div className="p-6 rounded-[var(--radius-xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] space-y-3">
                <Clock className="text-[hsl(var(--primary))]" size={24} />
                <h4 className="font-bold text-base">Accurate Wait Estimates</h4>
                <p className="text-xs text-[hsl(var(--muted-foreground))] leading-relaxed">
                  Real estimates derived from recent completions, not misleading arbitrary static countdowns.
                </p>
              </div>
              <div className="p-6 rounded-[var(--radius-xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] space-y-3">
                <Bell className="text-[hsl(var(--primary))]" size={24} />
                <h4 className="font-bold text-base">Timely Alerts</h4>
                <p className="text-xs text-[hsl(var(--muted-foreground))] leading-relaxed">
                  In-app notifications and email alerts give you ample runway to make your way to the counter.
                </p>
              </div>
              <div className="p-6 rounded-[var(--radius-xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] space-y-3">
                <Calendar className="text-[hsl(var(--primary))]" size={24} />
                <h4 className="font-bold text-base">Calendar Integration</h4>
                <p className="text-xs text-[hsl(var(--muted-foreground))] leading-relaxed">
                  One-click .ics calendar export for all scheduled appointments with automatic timezone translation.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-6">
              <div className="p-6 rounded-[var(--radius-xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] space-y-3">
                <Users className="text-[hsl(var(--primary))]" size={24} />
                <h4 className="font-bold text-base">Queue Console</h4>
                <p className="text-xs text-[hsl(var(--muted-foreground))] leading-relaxed">
                  Call next, mark serving, complete, or flag no-shows with keyboard shortcuts and multi-staff sync.
                </p>
              </div>
              <div className="p-6 rounded-[var(--radius-xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] space-y-3">
                <ShieldCheck className="text-[hsl(var(--primary))]" size={24} />
                <h4 className="font-bold text-base">Conflict Resolution</h4>
                <p className="text-xs text-[hsl(var(--muted-foreground))] leading-relaxed">
                  Atomic counters and temporary slot holds prevent double bookings and duplicate tickets under concurrency.
                </p>
              </div>
              <div className="p-6 rounded-[var(--radius-xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] space-y-3">
                <Building2 className="text-[hsl(var(--primary))]" size={24} />
                <h4 className="font-bold text-base">Actionable Analytics</h4>
                <p className="text-xs text-[hsl(var(--muted-foreground))] leading-relaxed">
                  Hourly demand heatmaps, abandonment rates, and staff velocity calculated from stored operational records.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── 6. Live Interactive Sandbox Demo (PRD Section 10.1 Step 6) ── */}
      <section id="demo" className="py-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[var(--radius-3xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-8 sm:p-12 shadow-[var(--shadow-xl)] space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[hsl(var(--border))] pb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline" className="text-[10px] uppercase font-mono tracking-wider border-[hsl(var(--primary))] text-[hsl(var(--primary))]">
                  Interactive Demo
                </Badge>
                <span className="text-xs text-[hsl(var(--foreground-subtle))]">Try the Dot-Line physics yourself</span>
              </div>
              <h3 className="text-2xl font-bold">Virtual Queue Simulator</h3>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleSimulateAdvance}
              disabled={!demoJoined}
              className="gap-2 shrink-0"
            >
              Simulate Staff "Call Next" →
            </Button>
          </div>

          {!demoJoined ? (
            <div className="text-center py-10 space-y-4">
              <p className="text-sm text-[hsl(var(--muted-foreground))]">
                Click below to join this demo sandbox queue and test the live ticket experience.
              </p>
              <Button
                size="lg"
                onClick={() => setDemoJoined(true)}
                className="gap-2"
              >
                Join Demo Queue Now
              </Button>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[hsl(var(--muted)/0.5)] border border-[hsl(var(--border))]">
                <div>
                  <span className="text-xs text-[hsl(var(--muted-foreground))]">Your Demo Ticket:</span>
                  <div className="text-2xl font-black text-[hsl(var(--primary))]">{demoTicket}</div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-[hsl(var(--muted-foreground))]">Position:</span>
                  <div className="text-2xl font-bold">
                    {demoAhead === 0 ? (
                      <span className="text-emerald-500 animate-pulse">It's your turn!</span>
                    ) : (
                      `${demoAhead} ahead`
                    )}
                  </div>
                </div>
              </div>

              {/* Dynamic DotLine rendering */}
              <div className="p-6 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--background))] flex justify-center py-10">
                <DotLine totalAhead={demoAhead} size="lg" />
              </div>

              <div className="flex items-center justify-between text-xs text-[hsl(var(--muted-foreground))]">
                <span>🟢 Service Counter (Left)</span>
                <span>🟣 Your Position (Right)</span>
              </div>
            </motion.div>
          )}
        </div>
      </section>

      {/* ── 7. Business Benefits & Analytics Preview ── */}
      <section className="py-20 border-t border-[hsl(var(--border))] bg-[hsl(var(--card)/0.3)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 max-w-2xl mx-auto mb-12">
            <Badge variant="secondary">Measurable Impact</Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Eliminate congestion, increase retention
            </h2>
            <p className="text-xs text-[hsl(var(--foreground-subtle))]">
              * Example data preview demonstrating operational metrics
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] text-center space-y-2 shadow-sm">
              <div className="text-4xl font-black text-[hsl(var(--primary))]">-38%</div>
              <div className="text-sm font-semibold">Physical Wait Times</div>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">Customers arrive closer to their actual turn time.</p>
            </div>
            <div className="p-6 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] text-center space-y-2 shadow-sm">
              <div className="text-4xl font-black text-emerald-500">0</div>
              <div className="text-sm font-semibold">Double Bookings</div>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">Guaranteed by transactional server-side holds.</p>
            </div>
            <div className="p-6 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] text-center space-y-2 shadow-sm">
              <div className="text-4xl font-black text-[hsl(var(--primary))]">94%</div>
              <div className="text-sm font-semibold">On-Time Arrivals</div>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">Prompted by progressive notifications.</p>
            </div>
            <div className="p-6 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] text-center space-y-2 shadow-sm">
              <div className="text-4xl font-black text-[hsl(var(--palette-rose))]">&lt;1s</div>
              <div className="text-sm font-semibold">Real-Time Sync</div>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">Instant updates between staff actions and customer screens.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 8. FAQ Accordion ── */}
      <section id="faq" className="py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-4 mb-12">
          <Badge variant="outline">Common Questions</Badge>
          <h2 className="text-3xl font-extrabold tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full text-left p-5 flex items-center justify-between gap-4 font-semibold text-sm sm:text-base"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    size={18}
                    className={`shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[hsl(var(--primary))]' : 'text-[hsl(var(--foreground-subtle))]'
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="px-5 pb-5 text-sm text-[hsl(var(--muted-foreground))] leading-relaxed"
                    >
                      {faq.a}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── 9. Final CTA Band ── */}
      <section className="py-20 border-t border-[hsl(var(--border))] bg-gradient-to-r from-[hsl(var(--que-brand-dark))] via-[hsl(var(--que-brand))] to-[hsl(var(--primary))] text-white text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Ready to stop waiting?
          </h2>
          <p className="text-white/80 text-lg max-w-xl mx-auto font-normal">
            Join thousands of customers and businesses transforming their queuing and appointment experience today.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-4">
            <Link to="/register">
              <Button size="lg" className="bg-white text-[hsl(var(--primary))] hover:bg-white/90 shadow-xl font-bold">
                Get Started for Free
              </Button>
            </Link>
            <Link to="/search">
              <Button size="lg" variant="outline" className="border-white/40 text-white hover:bg-white/10 font-bold">
                Browse Directory
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── 10. Footer ── */}
      <footer className="border-t border-[hsl(var(--border))] bg-[hsl(var(--background))] py-12 text-sm text-[hsl(var(--muted-foreground))]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="h-7 w-7 rounded-lg bg-[hsl(var(--primary))] flex items-center justify-center font-bold text-white text-xs">
                Q
              </div>
              <span className="font-bold text-base text-[hsl(var(--foreground))]">Que</span>
              <span className="text-xs">&bull; Know your turn before you arrive.</span>
            </div>

            <div className="flex items-center gap-6 text-xs">
              <Link to="/terms" className="hover:text-[hsl(var(--foreground))] transition-colors">Terms of Service</Link>
              <Link to="/privacy" className="hover:text-[hsl(var(--foreground))] transition-colors">Privacy Policy</Link>
              <Link to="/help" className="hover:text-[hsl(var(--foreground))] transition-colors">Help Center</Link>
              <Link to="/dev/gallery" className="hover:text-[hsl(var(--foreground))] transition-colors">UI Gallery</Link>
            </div>

            <div className="text-xs text-[hsl(var(--foreground-subtle))]">
              © {new Date().getFullYear()} Que Inc. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
