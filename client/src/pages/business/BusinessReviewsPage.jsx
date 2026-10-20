import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  Star, MessageSquare, ShieldAlert, EyeOff, Eye, CheckCircle2,
  AlertCircle, Send, Filter, RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';
import { Textarea } from '@/components/ui/Textarea';
import { Skeleton } from '@/components/ui/Skeleton';
import api from '@/lib/api';

export default function BusinessReviewsPage() {
  const { businessId } = useParams();

  const [reviews, setReviews] = useState([]);
  const [ratingSummary, setRatingSummary] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'published' | 'hidden' | 'flagged'
  const [loading, setLoading] = useState(true);

  // Replying state
  const [activeReplyId, setActiveReplyId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    let url = `/businesses/${businessId}/reviews?limit=50`;
    if (filterStatus !== 'all') {
      url += `&moderationStatus=${filterStatus}`;
    }

    try {
      const res = await api.get(url);
      setReviews(res.data?.reviews || []);
      setTotalCount(res.data?.totalCount || 0);
      setRatingSummary(res.data?.ratingSummary || null);
    } catch (err) {
      console.error('Failed to load reviews', err);
    } finally {
      setLoading(false);
    }
  }, [businessId, filterStatus]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  // Handle owner reply
  const handleSendReply = async (reviewId) => {
    if (!replyText.trim()) return;
    setSubmittingReply(true);
    try {
      await api.patch(`/businesses/${businessId}/reviews/${reviewId}/reply`, {
        text: replyText.trim(),
      });
      setActiveReplyId(null);
      setReplyText('');
      fetchReviews();
    } catch (err) {
      console.error('Failed to send reply', err);
    } finally {
      setSubmittingReply(false);
    }
  };

  // Handle moderation status change
  const handleModerate = async (reviewId, newStatus) => {
    try {
      await api.patch(`/businesses/${businessId}/reviews/${reviewId}/moderate`, {
        status: newStatus,
      });
      fetchReviews();
    } catch (err) {
      console.error('Failed to moderate review', err);
    }
  };

  const breakdown = ratingSummary?.breakdown || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const totalRatings = ratingSummary?.ratingCount || 1;

  return (
    <div className="space-y-8 max-w-6xl mx-auto px-4 sm:px-6 py-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Customer Reviews & Reputation</h1>
            <Badge variant="secondary" className="text-xs">PRD Section 11.10</Badge>
          </div>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">
            Verified customer reviews eligible only after completed visits. Public replies and moderation control.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={fetchReviews}
          disabled={loading}
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* ── Rating Summary Overview ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        {/* Overall Score */}
        <div className="flex flex-col items-center justify-center p-4 border-b md:border-b-0 md:border-r border-[hsl(var(--border))]">
          <div className="text-5xl font-black tracking-tight flex items-baseline gap-1 text-[hsl(var(--primary))]">
            {ratingSummary?.ratingAverage ? ratingSummary.ratingAverage.toFixed(1) : '0.0'}
            <span className="text-lg font-normal text-[hsl(var(--muted-foreground))]">/ 5</span>
          </div>
          <div className="flex items-center gap-1 mt-2 text-amber-500">
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                className={`w-5 h-5 ${
                  i < Math.round(ratingSummary?.ratingAverage || 0)
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-[hsl(var(--muted-foreground)/0.3)]'
                }`}
              />
            ))}
          </div>
          <p className="text-xs text-[hsl(var(--muted-foreground))] mt-2 font-medium">
            Based on {ratingSummary?.ratingCount || 0} published ratings
          </p>
        </div>

        {/* Star Breakdown Bars */}
        <div className="md:col-span-2 flex flex-col justify-center space-y-2.5 px-2">
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = breakdown[stars] || 0;
            const pct = totalRatings > 0 ? Math.round((count / totalRatings) * 100) : 0;

            return (
              <div key={stars} className="flex items-center gap-3 text-xs">
                <span className="w-12 font-medium flex items-center gap-1 text-[hsl(var(--muted-foreground))]">
                  {stars} <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                </span>
                <Progress value={pct} className="h-2 flex-1" />
                <span className="w-8 text-right font-medium text-[hsl(var(--muted-foreground))]">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Status Filters ── */}
      <div className="flex items-center gap-2 border-b border-[hsl(var(--border))] pb-3">
        {[
          { id: 'all', label: 'All Reviews' },
          { id: 'published', label: 'Published' },
          { id: 'flagged', label: 'Flagged' },
          { id: 'hidden', label: 'Hidden' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterStatus(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              filterStatus === tab.id
                ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-sm'
                : 'text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--accent))]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Reviews List ── */}
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : reviews.length === 0 ? (
        <Card className="p-12 text-center">
          <MessageSquare className="w-12 h-12 text-[hsl(var(--muted-foreground))] mx-auto mb-3 opacity-40" />
          <h3 className="text-base font-semibold">No reviews found</h3>
          <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
            {filterStatus !== 'all'
              ? `No ${filterStatus} reviews in this category.`
              : 'Reviews submitted by customers after completed visits will appear here.'}
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <Card key={r._id || r.id} className="overflow-hidden">
              <CardContent className="p-5 space-y-4">
                {/* Header: Customer & Rating & Status */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{r.userId?.name || 'Customer'}</span>
                      {r.isVerifiedVisit && (
                        <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Verified Visit
                        </Badge>
                      )}
                      {r.moderationStatus !== 'published' && (
                        <Badge
                          variant="secondary"
                          className={`text-[10px] ${
                            r.moderationStatus === 'hidden'
                              ? 'bg-rose-500/10 text-rose-600 border-rose-500/30'
                              : 'bg-amber-500/10 text-amber-600 border-amber-500/30'
                          }`}
                        >
                          {r.moderationStatus.toUpperCase()}
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex items-center">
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
                      <span className="text-[11px] text-[hsl(var(--muted-foreground))]">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Moderation Actions */}
                  <div className="flex items-center gap-1.5">
                    {r.moderationStatus === 'published' ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleModerate(r._id || r.id, 'hidden')}
                        className="text-xs text-[hsl(var(--muted-foreground))] hover:text-rose-600"
                        title="Hide from public"
                      >
                        <EyeOff className="w-3.5 h-3.5 mr-1" />
                        Hide
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleModerate(r._id || r.id, 'published')}
                        className="text-xs text-[hsl(var(--muted-foreground))] hover:text-emerald-600"
                        title="Publish to profile"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        Publish
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleModerate(r._id || r.id, 'flagged')}
                      className="text-xs text-[hsl(var(--muted-foreground))] hover:text-amber-600"
                      title="Flag for abuse"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Review Comment */}
                <p className="text-sm leading-relaxed text-[hsl(var(--foreground))]">
                  {r.comment || <span className="italic text-[hsl(var(--muted-foreground))]">No comment provided.</span>}
                </p>

                {/* Owner Reply Section */}
                {r.businessReply?.text ? (
                  <div className="p-3.5 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--accent)/0.3)] ml-4 text-xs space-y-1">
                    <div className="flex items-center justify-between text-[hsl(var(--muted-foreground))] font-semibold">
                      <span>Owner Response</span>
                      <span className="font-normal text-[10px]">
                        {new Date(r.businessReply.repliedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-[hsl(var(--foreground))] leading-relaxed">{r.businessReply.text}</p>
                  </div>
                ) : activeReplyId === (r._id || r.id) ? (
                  <div className="ml-4 space-y-2 pt-2 border-t border-[hsl(var(--border))]">
                    <Textarea
                      placeholder="Write an official public response as business owner..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      className="text-xs"
                      rows={3}
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setActiveReplyId(null);
                          setReplyText('');
                        }}
                        className="text-xs"
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleSendReply(r._id || r.id)}
                        disabled={submittingReply || !replyText.trim()}
                        className="text-xs bg-[hsl(var(--primary))]"
                      >
                        <Send className="w-3 h-3 mr-1" />
                        {submittingReply ? 'Posting...' : 'Post Reply'}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="ml-4">
                    <button
                      onClick={() => {
                        setActiveReplyId(r._id || r.id);
                        setReplyText('');
                      }}
                      className="text-xs font-medium text-[hsl(var(--primary))] hover:underline flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Reply as Business Owner
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
