import { useState, useEffect } from 'react';
import { useParams, Link, useOutletContext } from 'react-router-dom';
import {
  Clock, Building, Sliders, Save,
  ArrowLeft, Loader2, CheckCircle2, AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Label } from '@/components/ui/Label';
import { Switch } from '@/components/ui/Switch';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import api from '@/lib/api';

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export default function BusinessSettingsPage() {
  const { businessId } = useParams();
  const context = useOutletContext() || {};
  const reloadBusiness = context.reloadBusiness;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // General Profile
  const [profile, setProfile] = useState({
    name: '',
    slug: '',
    category: 'other',
    description: '',
    phone: '',
    email: '',
    website: '',
    address: {
      street: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'US',
    },
  });

  // Operating Hours
  const [openingHours, setOpeningHours] = useState({
    sunday: { isOpen: false, openTime: '09:00', closeTime: '17:00' },
    monday: { isOpen: true, openTime: '09:00', closeTime: '18:00' },
    tuesday: { isOpen: true, openTime: '09:00', closeTime: '18:00' },
    wednesday: { isOpen: true, openTime: '09:00', closeTime: '18:00' },
    thursday: { isOpen: true, openTime: '09:00', closeTime: '18:00' },
    friday: { isOpen: true, openTime: '09:00', closeTime: '18:00' },
    saturday: { isOpen: true, openTime: '10:00', closeTime: '16:00' },
  });

  // Queue & Booking Policies
  const [settings, setSettings] = useState({
    allowRemoteJoin: true,
    maxPartySize: 6,
    maxQueueSize: 100,
    slaWaitMinutes: 20,
    gracePeriodMinutes: 5,
    autoCallNext: false,
  });

  useEffect(() => {
    async function loadData() {
      if (!businessId) return;
      try {
        const res = await api.get(`/businesses/${businessId}`);
        const biz = res.data;
        if (biz) {
          setProfile({
            name: biz.name || '',
            slug: biz.slug || '',
            category: biz.category || 'other',
            description: biz.description || '',
            phone: biz.phone || '',
            email: biz.email || '',
            website: biz.website || '',
            address: {
              street: biz.address?.street || '',
              city: biz.address?.city || '',
              state: biz.address?.state || '',
              postalCode: biz.address?.postalCode || '',
              country: biz.address?.country || 'US',
            },
          });
          if (biz.openingHours) {
            setOpeningHours((prev) => ({ ...prev, ...biz.openingHours }));
          }
          if (biz.settings) {
            setSettings((prev) => ({ ...prev, ...biz.settings }));
          }
        }
      } catch (err) {
        console.error('Failed to load settings', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [businessId]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });

    try {
      await api.patch(`/businesses/${businessId}`, {
        name: profile.name,
        category: profile.category,
        description: profile.description,
        phone: profile.phone,
        email: profile.email,
        website: profile.website,
        address: profile.address,
      });
      if (reloadBusiness) await reloadBusiness();
      setFeedback({ type: 'success', message: 'Business profile updated successfully!' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update profile' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveHours = async () => {
    setSaving(true);
    setFeedback({ type: '', message: '' });

    try {
      await api.put(`/businesses/${businessId}/hours`, {
        openingHours,
      });
      if (reloadBusiness) await reloadBusiness();
      setFeedback({ type: 'success', message: 'Operating hours saved successfully!' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update operating hours' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    setFeedback({ type: '', message: '' });

    try {
      await api.patch(`/businesses/${businessId}`, {
        settings,
      });
      if (reloadBusiness) await reloadBusiness();
      setFeedback({ type: 'success', message: 'Queue policies updated successfully!' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-[hsl(var(--muted-foreground))]">
        <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
        <p className="text-sm">Loading business settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* ── Top Bar ── */}
      <div className="pb-6 border-b border-[hsl(var(--border))]">
        <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] mb-1">
          <Link to={`/biz/${businessId}`} className="hover:text-[hsl(var(--foreground))] flex items-center gap-1">
            <ArrowLeft size={12} /> Business Dashboard
          </Link>
          <span>/</span>
          <span>Settings</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Business Settings & Policies</h1>
        <p className="text-sm text-[hsl(var(--muted-foreground))]">
          Configure operating hours, contact profile, and queue operational policies.
        </p>
      </div>

      {feedback.message && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-3 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-900 dark:text-emerald-200'
              : 'bg-[hsl(var(--destructive)/0.15)] border-[hsl(var(--destructive)/0.3)] text-[hsl(var(--destructive))]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
          ) : (
            <AlertCircle size={16} className="shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* ── Settings Tabs ── */}
      <Tabs defaultValue="hours" className="space-y-6">
        <TabsList className="grid grid-cols-3 max-w-md">
          <TabsTrigger value="hours" className="text-xs gap-1.5">
            <Clock size={14} /> Operating Hours
          </TabsTrigger>
          <TabsTrigger value="profile" className="text-xs gap-1.5">
            <Building size={14} /> Profile
          </TabsTrigger>
          <TabsTrigger value="policies" className="text-xs gap-1.5">
            <Sliders size={14} /> Queue Policies
          </TabsTrigger>
        </TabsList>

        {/* ── TAB 1: Operating Hours ── */}
        <TabsContent value="hours">
          <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
            <CardHeader>
              <CardTitle className="text-lg">Weekly Schedule</CardTitle>
              <CardDescription className="text-xs">
                Set opening and closing times for each day. Tickets cannot be issued outside active hours.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2.5">
                {DAYS.map((day) => {
                  const dayData = openingHours[day] || { isOpen: false, openTime: '09:00', closeTime: '17:00' };
                  return (
                    <div
                      key={day}
                      className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-[hsl(var(--muted)/0.3)] border border-[hsl(var(--border))] gap-3"
                    >
                      <div className="flex items-center gap-3 w-36">
                        <Switch
                          checked={dayData.isOpen}
                          onCheckedChange={(checked) =>
                            setOpeningHours({
                              ...openingHours,
                              [day]: { ...dayData, isOpen: checked },
                            })
                          }
                        />
                        <span className="capitalize font-semibold text-xs">{day}</span>
                      </div>

                      {dayData.isOpen ? (
                        <div className="flex items-center gap-2 text-xs">
                          <Input
                            type="time"
                            value={dayData.openTime}
                            onChange={(e) =>
                              setOpeningHours({
                                ...openingHours,
                                [day]: { ...dayData, openTime: e.target.value },
                              })
                            }
                            className="w-28 h-8 text-xs font-mono"
                          />
                          <span className="text-[hsl(var(--muted-foreground))]">to</span>
                          <Input
                            type="time"
                            value={dayData.closeTime}
                            onChange={(e) =>
                              setOpeningHours({
                                ...openingHours,
                                [day]: { ...dayData, closeTime: e.target.value },
                              })
                            }
                            className="w-28 h-8 text-xs font-mono"
                          />
                        </div>
                      ) : (
                        <span className="text-xs text-[hsl(var(--muted-foreground))] font-medium italic sm:text-right flex-1">
                          Closed all day
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 flex justify-end">
                <Button onClick={handleSaveHours} disabled={saving} className="gap-2 text-xs">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  Save Operating Hours
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── TAB 2: Profile ── */}
        <TabsContent value="profile">
          <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
            <CardHeader>
              <CardTitle className="text-lg">Business Profile & Details</CardTitle>
              <CardDescription className="text-xs">
                Public profile shown to customers in search results and queue booking screens.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="biz-name" className="text-xs font-bold">
                      Business Name *
                    </Label>
                    <Input
                      id="biz-name"
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      className="mt-1 text-xs"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="biz-slug" className="text-xs font-bold">
                      Public Slug
                    </Label>
                    <Input
                      id="biz-slug"
                      value={profile.slug}
                      readOnly
                      className="mt-1 text-xs font-mono bg-[hsl(var(--muted)/0.5)]"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="biz-desc" className="text-xs font-bold">
                    Description
                  </Label>
                  <Textarea
                    id="biz-desc"
                    value={profile.description}
                    onChange={(e) => setProfile({ ...profile, description: e.target.value })}
                    rows={3}
                    className="mt-1 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <Label htmlFor="biz-phone" className="text-xs font-bold">
                      Phone Number
                    </Label>
                    <Input
                      id="biz-phone"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      className="mt-1 text-xs"
                    />
                  </div>

                  <div>
                    <Label htmlFor="biz-email" className="text-xs font-bold">
                      Contact Email
                    </Label>
                    <Input
                      id="biz-email"
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      className="mt-1 text-xs"
                    />
                  </div>

                  <div>
                    <Label htmlFor="biz-web" className="text-xs font-bold">
                      Website URL
                    </Label>
                    <Input
                      id="biz-web"
                      value={profile.website}
                      onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                      className="mt-1 text-xs"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-[hsl(var(--border))] space-y-3">
                  <h4 className="font-bold text-xs">Physical Address</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <Label htmlFor="biz-street" className="text-xs">
                        Street Address
                      </Label>
                      <Input
                        id="biz-street"
                        value={profile.address.street}
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            address: { ...profile.address, street: e.target.value },
                          })
                        }
                        className="mt-1 text-xs"
                      />
                    </div>

                    <div>
                      <Label htmlFor="biz-city" className="text-xs">
                        City
                      </Label>
                      <Input
                        id="biz-city"
                        value={profile.address.city}
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            address: { ...profile.address, city: e.target.value },
                          })
                        }
                        className="mt-1 text-xs"
                      />
                    </div>

                    <div>
                      <Label htmlFor="biz-state" className="text-xs">
                        State / Province
                      </Label>
                      <Input
                        id="biz-state"
                        value={profile.address.state}
                        onChange={(e) =>
                          setProfile({
                            ...profile,
                            address: { ...profile.address, state: e.target.value },
                          })
                        }
                        className="mt-1 text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <Button type="submit" disabled={saving} className="gap-2 text-xs">
                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    Save Business Profile
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── TAB 3: Queue & Booking Policies ── */}
        <TabsContent value="policies">
          <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
            <CardHeader>
              <CardTitle className="text-lg">Queue Operational Rules</CardTitle>
              <CardDescription className="text-xs">
                Control ticket limits, remote joining boundaries, and SLA thresholds.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-xl bg-[hsl(var(--muted)/0.3)] border border-[hsl(var(--border))]">
                  <div>
                    <p className="font-semibold text-xs">Allow Remote Queue Joining</p>
                    <p className="text-[11px] text-[hsl(var(--muted-foreground))]">
                      Permit customers to join virtual queues before physically arriving at the premises.
                    </p>
                  </div>
                  <Switch
                    checked={settings.allowRemoteJoin}
                    onCheckedChange={(checked) => setSettings({ ...settings, allowRemoteJoin: checked })}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-[hsl(var(--muted)/0.3)] border border-[hsl(var(--border))]">
                  <div>
                    <p className="font-semibold text-xs">Auto-Call Next Ticket</p>
                    <p className="text-[11px] text-[hsl(var(--muted-foreground))]">
                      Automatically summons the next ticket when an operator marks the previous one done.
                    </p>
                  </div>
                  <Switch
                    checked={settings.autoCallNext}
                    onCheckedChange={(checked) => setSettings({ ...settings, autoCallNext: checked })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <div>
                    <Label htmlFor="max-party" className="text-xs font-bold">
                      Max Party Size
                    </Label>
                    <Input
                      id="max-party"
                      type="number"
                      min="1"
                      max="30"
                      value={settings.maxPartySize}
                      onChange={(e) =>
                        setSettings({ ...settings, maxPartySize: parseInt(e.target.value, 10) || 1 })
                      }
                      className="mt-1 text-xs"
                    />
                  </div>

                  <div>
                    <Label htmlFor="target-sla" className="text-xs font-bold">
                      SLA Wait Target (Mins)
                    </Label>
                    <Input
                      id="target-sla"
                      type="number"
                      min="1"
                      max="180"
                      value={settings.slaWaitMinutes}
                      onChange={(e) =>
                        setSettings({ ...settings, slaWaitMinutes: parseInt(e.target.value, 10) || 15 })
                      }
                      className="mt-1 text-xs"
                    />
                  </div>

                  <div>
                    <Label htmlFor="grace-period" className="text-xs font-bold">
                      No-Show Grace Period (Mins)
                    </Label>
                    <Input
                      id="grace-period"
                      type="number"
                      min="1"
                      max="30"
                      value={settings.gracePeriodMinutes}
                      onChange={(e) =>
                        setSettings({ ...settings, gracePeriodMinutes: parseInt(e.target.value, 10) || 5 })
                      }
                      className="mt-1 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <Button onClick={handleSaveSettings} disabled={saving} className="gap-2 text-xs">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  Save Queue Policies
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
