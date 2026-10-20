import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, ArrowRight, Building2, MapPin, Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StatusPill } from '@/components/ui/StatusPill';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import api from '@/lib/api';

export default function BusinessSelectorPage() {
  const navigate = useNavigate();
  const [businesses, setBusinesses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchMyBusinesses() {
      try {
        const response = await api.get('/businesses/my');
        setBusinesses(response.data || []);
      } catch {
        setBusinesses([]);
      } finally {
        setIsLoading(false);
      }
    }
    fetchMyBusinesses();
  }, []);

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] text-[hsl(var(--foreground))] flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-[hsl(var(--border))] bg-[hsl(var(--card)/0.8)] backdrop-blur-xl px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-xl bg-[hsl(var(--primary))] flex items-center justify-center font-bold text-white shadow-sm">
              Q
            </div>
            <span className="font-extrabold text-lg tracking-tight">Que Business</span>
          </Link>
          <span className="text-xs text-[hsl(var(--muted-foreground))] hidden sm:inline">&bull; Portal Selector</span>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/app" className="text-xs text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]">
            Customer View →
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Your Businesses</h1>
            <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">
              Select a location to manage queues, appointments, staff, and live analytics.
            </p>
          </div>

          <Link to="/biz/onboarding">
            <Button className="gap-2">
              <Plus size={16} /> Register New Business
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-[hsl(var(--muted-foreground))]">
            <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
            <p className="text-sm">Loading your business memberships...</p>
          </div>
        ) : businesses.length === 0 ? (
          /* Empty State */
          <div className="rounded-[var(--radius-3xl)] border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card)/0.5)] p-12 text-center space-y-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))]">
              <Building2 size={32} />
            </div>
            <div className="space-y-2 max-w-md mx-auto">
              <h3 className="text-xl font-bold">No active business found</h3>
              <p className="text-sm text-[hsl(var(--muted-foreground))]">
                You haven't set up a business or been added to a staff team yet. Complete our 3-minute onboarding wizard to start managing queues.
              </p>
            </div>
            <Link to="/biz/onboarding">
              <Button size="lg" className="gap-2">
                <Sparkles size={16} /> Start Business Onboarding
              </Button>
            </Link>
          </div>
        ) : (
          /* Business Cards Grid */
          <div className="grid md:grid-cols-2 gap-6">
            {businesses.map(({ business, role }) => (
              <div
                key={business.id || business._id}
                className="rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 space-y-4 hover:border-[hsl(var(--primary))] transition-all shadow-sm hover:shadow-md flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-lg leading-tight">{business.name}</h3>
                      <p className="text-xs text-[hsl(var(--muted-foreground))] flex items-center gap-1.5 mt-1">
                        <MapPin size={12} /> {business.address?.city}, {business.address?.state || business.address?.country}
                      </p>
                    </div>
                    <StatusPill status={business.status} />
                  </div>

                  <p className="text-xs text-[hsl(var(--muted-foreground))] line-clamp-2">
                    {business.description || 'Virtual queue and appointment management enabled.'}
                  </p>
                </div>

                <div className="pt-3 border-t border-[hsl(var(--border))] flex items-center justify-between">
                  <Badge variant="outline" className="text-xs uppercase font-mono tracking-wider">
                    Role: {role}
                  </Badge>
                  <Button
                    size="sm"
                    onClick={() => navigate(`/biz/${business.id || business._id}`)}
                    className="gap-1.5 text-xs"
                  >
                    Open Console <ArrowRight size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
