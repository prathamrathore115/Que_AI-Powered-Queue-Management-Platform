import { useState, useEffect } from 'react';
import {
  User, Bell, Shield, Smartphone,
  CheckCircle2, AlertTriangle, Key, Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Badge } from '@/components/ui/Badge';
import { Switch } from '@/components/ui/Switch';
import { useAuthStore } from '@/stores/authStore';
import { useTheme } from '@/hooks/useTheme';
import api from '@/lib/api';

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuthStore();
  const { theme, setTheme, reduceMotion, toggleReduceMotion } = useTheme();

  const [activeTab, setActiveTab] = useState('general'); // 'general' | 'notifications' | 'preferences' | 'security' | 'danger'

  // General profile form state
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [timezone, setTimezone] = useState(user?.timezone || 'America/New_York');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');

  // Notifications state
  const [notifications, setNotifications] = useState(
    user?.notificationPreferences || {
      email: true,
      inApp: true,
      sms: false,
      whenCalled: true,
      statusChanges: true,
      reminders: true,
    }
  );
  const [savingNotifications, setSavingNotifications] = useState(false);

  // Sound preference state
  const [soundEnabled, setSoundEnabled] = useState(user?.uiPrefs?.sound || false);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Active sessions state
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  const fetchSessions = async () => {
    setLoadingSessions(true);
    try {
      const response = await api.get('/auth/sessions');
      setSessions(response.data || []);
    } catch {
      setSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'security') {
      fetchSessions();
    }
  }, [activeTab]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMessage('');
    try {
      const response = await api.patch('/users/me', {
        name,
        phone,
        timezone,
      });
      updateUser(response.data);
      setProfileMessage('Profile updated successfully');
      setTimeout(() => setProfileMessage(''), 3000);
    } catch {
      setProfileMessage('Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveNotifications = async (newPrefs) => {
    setNotifications(newPrefs);
    setSavingNotifications(true);
    try {
      const response = await api.patch('/users/me', {
        notificationPreferences: newPrefs,
      });
      updateUser(response.data);
    } catch {
      // Ignore
    } finally {
      setSavingNotifications(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    setSavingPassword(true);
    try {
      await api.post('/users/me/change-password', {
        currentPassword,
        newPassword,
      });
      setPasswordSuccess('Password changed successfully. Other devices have been signed out.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      fetchSessions();
    } catch (err) {
      setPasswordError(err.message || 'Failed to change password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRevokeSession = async (sessionId) => {
    try {
      await api.delete(`/auth/sessions/${sessionId}`);
      fetchSessions();
    } catch {
      // Ignore
    }
  };

  const handleRevokeOtherSessions = async () => {
    try {
      await api.delete('/auth/sessions');
      fetchSessions();
    } catch {
      // Ignore
    }
  };

  const handleDeactivate = async () => {
    if (window.confirm('Are you sure you want to deactivate your account? You will be signed out immediately.')) {
      try {
        await api.delete('/users/me');
        await logout();
        window.location.href = '/';
      } catch {
        alert('Failed to deactivate account');
      }
    }
  };

  const tabs = [
    { id: 'general', label: 'Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'preferences', label: 'Preferences', icon: Smartphone },
    { id: 'security', label: 'Security & Sessions', icon: Shield },
    { id: 'danger', label: 'Danger Zone', icon: AlertTriangle },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Account Settings</h1>
        <p className="text-sm text-[hsl(var(--muted-foreground))]">
          Manage your personal details, notification preferences, and security sessions.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-8 items-start">
        {/* Navigation Sidebar */}
        <nav className="w-full md:w-56 shrink-0 flex flex-row md:flex-col overflow-x-auto gap-1 border-b md:border-b-0 md:border-r border-[hsl(var(--border))] pb-2 md:pb-0 md:pr-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-[var(--radius-lg)] text-xs font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))] font-bold'
                    : 'text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]'
                }`}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Tab Content Panel */}
        <div className="flex-1 w-full max-w-2xl space-y-6">
          {/* ── 1. General Profile ── */}
          {activeTab === 'general' && (
            <div className="rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 space-y-6">
              <div className="border-b border-[hsl(var(--border))] pb-4">
                <h3 className="font-bold text-lg">Personal Information</h3>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  Update your contact details used for tickets and appointment confirmations.
                </p>
              </div>

              {profileMessage && (
                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs flex items-center gap-2">
                  <CheckCircle2 size={16} />
                  <span>{profileMessage}</span>
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="flex items-center gap-2">
                    <Input id="email" value={user?.email || ''} disabled className="bg-[hsl(var(--muted))]" />
                    {user?.isEmailVerified ? (
                      <Badge variant="outline" className="text-emerald-500 border-emerald-500/30 shrink-0 text-xs py-1">
                        ✓ Verified
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-amber-500 border-amber-500/30 shrink-0 text-xs py-1">
                        Unverified
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number (Optional)</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <select
                    id="timezone"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full h-10 px-3 rounded-[var(--radius-md)] border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-sm outline-none focus:ring-2 focus:ring-[hsl(var(--ring))]"
                  >
                    <option value="America/New_York">Eastern Time (US & Canada)</option>
                    <option value="America/Chicago">Central Time (US & Canada)</option>
                    <option value="America/Denver">Mountain Time (US & Canada)</option>
                    <option value="America/Los_Angeles">Pacific Time (US & Canada)</option>
                    <option value="Europe/London">London (GMT/BST)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>

                <div className="pt-2">
                  <Button type="submit" loading={savingProfile}>
                    Save Changes
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* ── 2. Notification Preferences ── */}
          {activeTab === 'notifications' && (
            <div className="rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 space-y-6">
              <div className="border-b border-[hsl(var(--border))] pb-4">
                <h3 className="font-bold text-lg">Notification Preferences</h3>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  Choose how and when you want to receive alerts about your queues and appointments.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-xl bg-[hsl(var(--muted)/0.4)]">
                  <div>
                    <h5 className="font-semibold text-sm">Email Notifications</h5>
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">Receive ticket receipts, cancellations, and calendar invites.</p>
                  </div>
                  <Switch
                    checked={notifications.email}
                    onCheckedChange={(val) => handleSaveNotifications({ ...notifications, email: val })}
                    disabled={savingNotifications}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-[hsl(var(--muted)/0.4)]">
                  <div>
                    <h5 className="font-semibold text-sm">In-App Live Alerts</h5>
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">Pop-up notices and audio pings when your position advances.</p>
                  </div>
                  <Switch
                    checked={notifications.inApp}
                    onCheckedChange={(val) => handleSaveNotifications({ ...notifications, inApp: val })}
                    disabled={savingNotifications}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-[hsl(var(--muted)/0.4)]">
                  <div>
                    <h5 className="font-semibold text-sm">"It's Your Turn" Immediate Alert</h5>
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">High-priority notification triggered the second staff calls your ticket.</p>
                  </div>
                  <Switch
                    checked={notifications.whenCalled}
                    onCheckedChange={(val) => handleSaveNotifications({ ...notifications, whenCalled: val })}
                    disabled={savingNotifications}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── 3. Accessibility & UI Preferences ── */}
          {activeTab === 'preferences' && (
            <div className="rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 space-y-6">
              <div className="border-b border-[hsl(var(--border))] pb-4">
                <h3 className="font-bold text-lg">Appearance & Accessibility</h3>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  Tailor motion, sound, and theme to your personal comfort.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-xl bg-[hsl(var(--muted)/0.4)]">
                  <div>
                    <h5 className="font-semibold text-sm">Theme Mode</h5>
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">Switch between Light, Dark, or System preference.</p>
                  </div>
                  <select
                    value={theme}
                    onChange={(e) => setTheme(e.target.value)}
                    className="h-9 px-3 rounded-[var(--radius-md)] border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-xs font-semibold"
                  >
                    <option value="system">System Default</option>
                    <option value="light">Light Mode</option>
                    <option value="dark">Dark Mode</option>
                  </select>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-[hsl(var(--muted)/0.4)]">
                  <div>
                    <h5 className="font-semibold text-sm">Reduce Motion</h5>
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">Replaces physics spring transitions with instant cross-fades.</p>
                  </div>
                  <Switch
                    checked={reduceMotion}
                    onCheckedChange={toggleReduceMotion}
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-[hsl(var(--muted)/0.4)]">
                  <div>
                    <h5 className="font-semibold text-sm">Sound & Haptics</h5>
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">Play a soft chime when your ticket is called (off by default).</p>
                  </div>
                  <Switch
                    checked={soundEnabled}
                    onCheckedChange={(val) => {
                      setSoundEnabled(val);
                      api.patch('/users/me', { uiPrefs: { sound: val } });
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── 4. Security & Sessions ── */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              {/* Change Password Card */}
              <div className="rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 space-y-6">
                <div className="border-b border-[hsl(var(--border))] pb-4">
                  <h3 className="font-bold text-lg">Change Password</h3>
                  <p className="text-xs text-[hsl(var(--muted-foreground))]">
                    Changing your password will automatically sign out all other devices.
                  </p>
                </div>

                {passwordError && (
                  <div className="p-3 rounded-lg bg-[hsl(var(--destructive)/0.1)] text-[hsl(var(--destructive))] text-xs">
                    {passwordError}
                  </div>
                )}
                {passwordSuccess && (
                  <div className="p-3 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs">
                    {passwordSuccess}
                  </div>
                )}

                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="currentPassword">Current Password</Label>
                    <Input
                      id="currentPassword"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="newPassword">New Password (Min 8 chars, 1 uppercase, 1 number)</Label>
                    <Input
                      id="newPassword"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmNewPassword">Confirm New Password</Label>
                    <Input
                      id="confirmNewPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>

                  <Button type="submit" loading={savingPassword} className="gap-2">
                    <Key size={14} /> Update Password
                  </Button>
                </form>
              </div>

              {/* Active Sessions Card */}
              <div className="rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[hsl(var(--border))] pb-4">
                  <div>
                    <h3 className="font-bold text-lg">Active Sessions</h3>
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">
                      Devices currently signed in to your account.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRevokeOtherSessions}
                    className="text-xs text-[hsl(var(--destructive))]"
                  >
                    Sign Out Other Devices
                  </Button>
                </div>

                {loadingSessions ? (
                  <p className="text-xs text-[hsl(var(--muted-foreground))]">Loading sessions...</p>
                ) : (
                  <div className="space-y-2">
                    {sessions.map((session) => (
                      <div
                        key={session.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-[hsl(var(--muted)/0.4)] border border-[hsl(var(--border))]"
                      >
                        <div className="flex items-center gap-3">
                          <Smartphone size={20} className="text-[hsl(var(--foreground-subtle))]" />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-xs">{session.deviceInfo}</span>
                              {session.isCurrent && (
                                <Badge variant="secondary" className="text-[10px] text-emerald-500 border-emerald-500/20">
                                  Current Device
                                </Badge>
                              )}
                            </div>
                            <p className="text-[10px] text-[hsl(var(--muted-foreground))]">
                              Signed in: {new Date(session.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        {!session.isCurrent && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRevokeSession(session.id)}
                            className="text-xs text-[hsl(var(--destructive))] hover:bg-[hsl(var(--destructive)/0.1)]"
                          >
                            Revoke
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── 5. Danger Zone ── */}
          {activeTab === 'danger' && (
            <div className="rounded-[var(--radius-2xl)] border border-red-500/30 bg-red-500/5 p-6 space-y-6">
              <div className="border-b border-red-500/20 pb-4">
                <h3 className="font-bold text-lg text-red-600 dark:text-red-400">Danger Zone</h3>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  Deactivate your account and disconnect all active virtual tickets.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] space-y-3">
                <h5 className="font-semibold text-sm">Account Deactivation</h5>
                <p className="text-xs text-[hsl(var(--muted-foreground))] leading-relaxed">
                  Deactivating your account will instantly terminate your active sessions and drop any queues you are currently in. Per our data retention schedule, completed queue logs are anonymized to protect your personal privacy.
                </p>
                <Button
                  variant="outline"
                  onClick={handleDeactivate}
                  className="text-red-600 border-red-300 hover:bg-red-50 dark:hover:bg-red-950/20 gap-2 text-xs"
                >
                  <Trash2 size={14} /> Deactivate Account
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
