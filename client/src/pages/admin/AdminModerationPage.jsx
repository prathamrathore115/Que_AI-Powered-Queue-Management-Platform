import { useState, useEffect, useCallback } from 'react';
import {
  ShieldAlert, Eye, EyeOff, CheckCircle2, Star, RefreshCw
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import api from '@/lib/api';

export default function AdminModerationPage() {
  const [reviews, setReviews] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchFlaggedReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/reviews/flagged');
      setReviews(res.data?.reviews || []);
      setTotal(res.data?.total || 0);
    } catch (err) {
      console.error('Failed to load flagged reviews', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFlaggedReviews();
  }, [fetchFlaggedReviews]);

  const handleModerate = async (reviewId, newStatus) => {
    try {
      await api.patch(`/admin/reviews/${reviewId}/moderate`, {
        status: newStatus,
      });
      fetchFlaggedReviews();
    } catch (err) {
      console.error('Failed to moderate review', err);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Content Moderation Queue</h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">
            Review customer feedback flagged for policy violations, harassment, or hidden by businesses.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={fetchFlaggedReviews} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh Queue
        </Button>
      </div>

      {/* Moderation List */}
      <Card className="rounded-2xl border-[hsl(var(--border))]">
        <CardContent className="p-6">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-28 w-full" />
            </div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-12 text-sm text-[hsl(var(--muted-foreground))]">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2 opacity-60" />
              <p className="font-semibold text-[hsl(var(--foreground))]">Moderation queue is empty</p>
              <p className="text-xs mt-1">All flagged and hidden customer reviews have been reviewed.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => {
                const id = r._id || r.id;
                return (
                  <div
                    key={id}
                    className="p-4 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm">{r.businessId?.name || 'Business'}</span>
                        <span className="text-xs text-[hsl(var(--muted-foreground))]">•</span>
                        <span className="text-xs font-medium text-[hsl(var(--muted-foreground))]">
                          By: {r.userId?.name || 'Customer'} ({r.userId?.email || 'N/A'})
                        </span>
                        <Badge
                          className={`text-[9px] ${
                            r.moderationStatus === 'flagged'
                              ? 'bg-amber-500/10 text-amber-600 border-amber-500/30'
                              : 'bg-rose-500/10 text-rose-600 border-rose-500/30'
                          }`}
                        >
                          {r.moderationStatus.toUpperCase()}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleModerate(id, 'published')}
                          className="text-xs text-emerald-600 hover:bg-emerald-500/10 h-7"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1" /> Approve & Publish
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleModerate(id, 'hidden')}
                          className="text-xs text-rose-600 hover:bg-rose-500/10 h-7"
                        >
                          <EyeOff className="w-3.5 h-3.5 mr-1" /> Keep Hidden
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-[hsl(var(--muted-foreground)/0.3)]'
                          }`}
                        />
                      ))}
                      <span className="text-xs font-mono text-[hsl(var(--muted-foreground))] ml-2">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <p className="text-xs text-[hsl(var(--foreground))] leading-relaxed bg-[hsl(var(--accent)/0.2)] p-3 rounded-lg border border-[hsl(var(--border))]">
                      {r.comment || <span className="italic text-[hsl(var(--muted-foreground))]">No text comment</span>}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
