import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart, Building2, MapPin, Star, Users,
  Calendar, ArrowRight, Loader2, Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import api from '@/lib/api';

export default function CustomerFavoritesPage() {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFavorites = useCallback(async () => {
    try {
      const res = await api.get('/favorites');
      setFavorites(res.data || []);
    } catch (err) {
      console.error('Failed to load favorites', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  const handleRemoveFavorite = async (bizId) => {
    try {
      await api.delete(`/favorites/${bizId}`);
      setFavorites((prev) => prev.filter((f) => f.business.id !== bizId));
    } catch (err) {
      console.error('Failed to remove favorite', err);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[hsl(var(--border))]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Favorite Businesses</h1>
          <p className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
            Your saved places for instant one-tap virtual queueing and appointment booking
          </p>
        </div>
        <Link to="/search">
          <Button size="sm" variant="outline" className="gap-1.5 text-xs">
            Discover More <ArrowRight size={14} />
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-[hsl(var(--muted-foreground))]">
          <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
          <p className="text-sm">Loading your favorite places...</p>
        </div>
      ) : favorites.length === 0 ? (
        <Card className="rounded-2xl border-dashed border-[hsl(var(--border))] p-8 text-center space-y-3">
          <Heart className="h-10 w-10 mx-auto text-[hsl(var(--muted-foreground))] stroke-1" />
          <h3 className="text-base font-bold">No saved favorite businesses yet</h3>
          <p className="text-xs text-[hsl(var(--muted-foreground))] max-w-sm mx-auto">
            Click the heart icon on any business page or search result to save it here for quick access.
          </p>
          <div className="pt-2">
            <Link to="/search">
              <Button size="sm" className="gap-2">
                Search Businesses <ArrowRight size={14} />
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {favorites.map((fav) => {
            const biz = fav.business;
            const isOpen = biz.queueStats?.isOpen;
            const waiting = biz.queueStats?.waitingCount || 0;

            return (
              <Card
                key={fav.favoriteId}
                className="rounded-2xl border-[hsl(var(--border))] hover:shadow-sm transition-all overflow-hidden"
              >
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-sky-500 text-white font-mono text-[10px] uppercase">
                          On Que
                        </Badge>
                        <span className="text-xs font-semibold capitalize text-[hsl(var(--muted-foreground))]">
                          {biz.category.replace('_', ' ')}
                        </span>
                        <span className="text-xs font-bold text-amber-500 flex items-center gap-0.5">
                          <Star size={11} className="fill-amber-500" />
                          {biz.ratingAverage}
                        </span>
                      </div>

                      <Link to={`/b/${biz.slug || biz.id}`} className="hover:underline block">
                        <h3 className="text-base font-bold tracking-tight">{biz.name}</h3>
                      </Link>

                      <p className="text-xs text-[hsl(var(--muted-foreground))] flex items-center gap-1">
                        <MapPin size={12} /> {biz.address?.street}, {biz.address?.city}
                      </p>
                    </div>

                    <button
                      onClick={() => handleRemoveFavorite(biz.id)}
                      className="p-2 rounded-full text-rose-500 hover:bg-rose-500/10 transition-colors"
                      title="Remove from favorites"
                    >
                      <Heart size={18} className="fill-rose-500" />
                    </button>
                  </div>

                  {/* Queue Status & Actions */}
                  <div className="flex items-center justify-between pt-3 border-t border-[hsl(var(--border))] text-xs">
                    <div>
                      {isOpen ? (
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                          {waiting} in queue
                        </span>
                      ) : (
                        <span className="text-[hsl(var(--muted-foreground))]">Queue Closed</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Link to={`/book/${biz.id}`}>
                        <Button size="sm" variant="outline" className="h-7 text-xs gap-1">
                          <Calendar size={12} /> Book
                        </Button>
                      </Link>
                      <Link to={`/b/${biz.slug || biz.id}`}>
                        <Button size="sm" className="h-7 text-xs gap-1">
                          View <ArrowRight size={12} />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
