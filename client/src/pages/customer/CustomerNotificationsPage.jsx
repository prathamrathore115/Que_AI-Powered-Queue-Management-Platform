import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell, BellRing, Check, CheckCheck, Clock,
  ExternalLink, Loader2, Sparkles, AlertCircle, Info, Flame
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { useSocket } from '@/hooks/useSocket';
import api from '@/lib/api';

export default function CustomerNotificationsPage() {
  const { on } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications?limit=50');
      setNotifications(res.data?.notifications || []);
      setUnreadCount(res.data?.unreadCount || 0);
    } catch (err) {
      console.error('Failed to load notifications', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Real-time socket listener for incoming notifications
  useEffect(() => {
    const unsub = on('notification:new', (payload) => {
      if (payload?.notification) {
        setNotifications((prev) => [payload.notification, ...prev]);
        setUnreadCount((c) => c + 1);
      }
    });

    const unsubCount = on('notification:count', (payload) => {
      if (payload?.unreadCount !== undefined) {
        setUnreadCount(payload.unreadCount);
      }
    });

    return () => {
      unsub();
      unsubCount();
    };
  }, [on]);

  const handleMarkAsRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => ((n.id || n._id) === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all read', err);
    }
  };

  const filteredNotifications =
    activeTab === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-[hsl(var(--muted-foreground))]">
        <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
        <p className="text-sm">Loading notification center...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[hsl(var(--border))]">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Notification Center</h1>
            {unreadCount > 0 && (
              <Badge className="bg-[hsl(var(--primary))] text-white text-xs px-2 font-mono">
                {unreadCount} new
              </Badge>
            )}
          </div>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">
            Real-time queue announcements, ticket called alerts, and schedule reminders.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAllRead}
            className="gap-1.5 text-xs shrink-0"
          >
            <CheckCheck size={14} /> Mark All as Read
          </Button>
        )}
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-2 max-w-xs">
          <TabsTrigger value="all" className="text-xs">
            All ({notifications.length})
          </TabsTrigger>
          <TabsTrigger value="unread" className="text-xs">
            Unread ({unreadCount})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="pt-4">
          {filteredNotifications.length === 0 ? (
            <div className="p-12 rounded-2xl border border-dashed border-[hsl(var(--border))] text-center space-y-3 bg-[hsl(var(--card)/0.4)]">
              <Bell size={32} className="mx-auto text-[hsl(var(--muted-foreground))] opacity-40" />
              <div className="space-y-1">
                <h3 className="text-base font-bold">
                  {activeTab === 'unread' ? 'No unread notifications' : 'No notifications yet'}
                </h3>
                <p className="text-xs text-[hsl(var(--muted-foreground))] max-w-sm mx-auto">
                  {activeTab === 'unread'
                    ? "You're all caught up! New alerts will appear here."
                    : 'Alerts and real-time announcements will appear here when you join queues.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredNotifications.map((notif) => {
                const isTicketCalled = notif.type === 'ticket_called';
                const trackerToken = notif.metadata?.trackerToken;

                return (
                  <Card
                    key={notif.id || notif._id}
                    className={`border transition-all ${
                      !notif.isRead
                        ? 'border-[hsl(var(--primary)/0.4)] bg-[hsl(var(--primary)/0.03)] shadow-sm'
                        : 'border-[hsl(var(--border))] bg-[hsl(var(--card))] opacity-85'
                    }`}
                  >
                    <CardContent className="p-4 sm:p-5 flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                            isTicketCalled
                              ? 'bg-amber-500/15 text-amber-600 animate-pulse'
                              : notif.type === 'position_update'
                              ? 'bg-sky-500/15 text-sky-600'
                              : 'bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))]'
                          }`}
                        >
                          {isTicketCalled ? <BellRing size={20} /> : <Info size={20} />}
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-sm leading-tight">{notif.title}</h4>
                            {!notif.isRead && (
                              <span className="h-2 w-2 rounded-full bg-[hsl(var(--primary))]" />
                            )}
                            {notif.metadata?.ticketNumber && (
                              <Badge variant="outline" className="font-mono text-[10px]">
                                {notif.metadata.ticketNumber}
                              </Badge>
                            )}
                          </div>

                          <p className="text-xs text-[hsl(var(--foreground))]">{notif.message}</p>

                          <div className="flex items-center gap-3 pt-1 text-[11px] text-[hsl(var(--muted-foreground))]">
                            <span className="flex items-center gap-1 font-mono">
                              <Clock size={11} />
                              {new Date(notif.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {trackerToken && (
                              <Link
                                to={`/tracker/${trackerToken}`}
                                className="font-semibold text-[hsl(var(--primary))] hover:underline flex items-center gap-0.5"
                              >
                                View Tracker <ExternalLink size={10} />
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>

                      {!notif.isRead && (
                        <button
                          onClick={() => handleMarkAsRead(notif.id || notif._id)}
                          className="p-1.5 rounded-lg text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--primary))] hover:bg-[hsl(var(--muted))] transition-colors shrink-0"
                          title="Mark as read"
                        >
                          <Check size={16} />
                        </button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
