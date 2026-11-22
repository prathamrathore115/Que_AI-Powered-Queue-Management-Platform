import { Link } from 'react-router-dom';
import { Ticket, Calendar, Search, ArrowRight, MapPin, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useAuthStore } from '@/stores/authStore';

export default function CustomerHomePage() {
  const { user } = useAuthStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome Hero */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-gradient-to-r from-[hsl(var(--card))] via-[hsl(var(--card))] to-[hsl(var(--primary)/0.05)] shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Hello, {user?.name?.split(' ')[0] || 'there'}!
            </h1>
            <span className="text-xl">👋</span>
          </div>
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            You currently have no active queues or appointments. Ready to skip the wait?
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/search">
            <Button className="gap-2">
              <Search size={15} /> Find Services
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Active Ticket Card (Empty State / Simulated) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Ticket size={18} className="text-[hsl(var(--primary))]" />
              Active Queue Ticket
            </h2>
            <Link to="/app/tickets" className="text-xs text-[hsl(var(--primary))] hover:underline font-medium">
              View History →
            </Link>
          </div>

          <div className="p-8 rounded-[var(--radius-2xl)] border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card)/0.5)] text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))]">
              <Ticket size={24} />
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-base">You are not in any queue right now</h3>
              <p className="text-xs text-[hsl(var(--muted-foreground))] max-w-sm mx-auto">
                Search for clinics, barbershops, or government offices to join their virtual queue remotely.
              </p>
            </div>
            <Link to="/search">
              <Button variant="outline" size="sm" className="gap-2">
                Explore Businesses Near You <ArrowRight size={14} />
              </Button>
            </Link>
          </div>

          {/* Quick Actions Grid */}
          <div className="grid sm:grid-cols-2 gap-4">
            <Link
              to="/search"
              className="p-5 rounded-[var(--radius-xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] hover:border-[hsl(var(--primary))] transition-all group"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="h-10 w-10 rounded-xl bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))] flex items-center justify-center">
                  <Search size={20} />
                </div>
                <ArrowRight size={16} className="text-[hsl(var(--foreground-subtle))] group-hover:text-[hsl(var(--primary))] transition-colors" />
              </div>
              <h4 className="font-bold text-sm">Join a Virtual Queue</h4>
              <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Get an honest wait estimate and save your turn before arriving.</p>
            </Link>

            <Link
              to="/search"
              className="p-5 rounded-[var(--radius-xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] hover:border-[hsl(var(--primary))] transition-all group"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="h-10 w-10 rounded-xl bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))] flex items-center justify-center">
                  <Calendar size={20} />
                </div>
                <ArrowRight size={16} className="text-[hsl(var(--foreground-subtle))] group-hover:text-[hsl(var(--primary))] transition-colors" />
              </div>
              <h4 className="font-bold text-sm">Book an Appointment</h4>
              <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Schedule guaranteed service slots with instant calendar sync.</p>
            </Link>
          </div>
        </div>

        {/* Right Rail: Upcoming Bookings & Favorites */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Calendar size={18} className="text-[hsl(var(--primary))]" />
              Upcoming Bookings
            </h2>
            <Link to="/app/bookings" className="text-xs text-[hsl(var(--primary))] hover:underline font-medium">
              All Bookings →
            </Link>
          </div>

          <div className="p-6 rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] text-center space-y-2">
            <p className="text-xs text-[hsl(var(--muted-foreground))]">
              No upcoming appointments scheduled.
            </p>
          </div>

          {/* Featured Business Preview */}
          <div className="rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[hsl(var(--primary))] flex items-center gap-1">
                <Sparkles size={12} /> Featured Clinic
              </span>
              <Badge variant="outline" className="text-[10px] text-emerald-500 border-emerald-500/30">Open</Badge>
            </div>
            <div>
              <h4 className="font-bold text-sm">Beacon Health Urgent Care</h4>
              <p className="text-xs text-[hsl(var(--muted-foreground))] flex items-center gap-1 mt-0.5">
                <MapPin size={12} /> Boston, MA &bull; 0.8 miles away
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[hsl(var(--muted)/0.5)] flex items-center justify-between text-xs">
              <span className="text-[hsl(var(--muted-foreground))]">Queue Status:</span>
              <span className="font-bold text-[hsl(var(--primary))]">3 ahead (~15 min)</span>
            </div>
            <Link to="/search">
              <Button size="sm" variant="outline" className="w-full text-xs">
                View Business Profile
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
