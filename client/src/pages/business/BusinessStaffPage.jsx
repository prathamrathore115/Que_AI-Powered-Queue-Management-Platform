import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Users, UserPlus, Mail,
  Trash2, Check, Copy, ArrowLeft, Loader2, CheckCircle2
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { StatusPill } from '@/components/ui/StatusPill';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/Dialog';
import api from '@/lib/api';

const AVAILABLE_PERMISSIONS = [
  { key: 'queues.operate', label: 'Operate Queues', desc: 'Call next ticket, serve, and mark completed' },
  { key: 'queues.manage', label: 'Manage Queues', desc: 'Create queues, configure capacity and SLA limits' },
  { key: 'services.manage', label: 'Manage Services', desc: 'Add, edit, or archive services and price tags' },
  { key: 'staff.manage', label: 'Manage Staff', desc: 'Invite team members and configure roles' },
  { key: 'analytics.view', label: 'View Analytics', desc: 'Access throughput, wait times, and reports' },
  { key: 'profile.edit', label: 'Edit Business Profile', desc: 'Update business hours, address, and settings' },
];

export default function BusinessStaffPage() {
  const { businessId } = useParams();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Invite Modal State
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('staff');
  const [selectedPermissions, setSelectedPermissions] = useState(['queues.operate']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inviteError, setInviteError] = useState('');
  const [lastInviteLink, setLastInviteLink] = useState(null);
  const [copied, setCopied] = useState(false);

  const fetchMembers = async () => {
    if (!businessId) return;
    try {
      const res = await api.get(`/businesses/${businessId}/members`);
      setMembers(res.data || []);
    } catch (err) {
      console.error('Failed to load team members', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [businessId]);

  const handleRoleChange = (role) => {
    setInviteRole(role);
    if (role === 'manager') {
      setSelectedPermissions([
        'queues.operate',
        'queues.manage',
        'services.manage',
        'staff.manage',
        'analytics.view',
      ]);
    } else {
      setSelectedPermissions(['queues.operate']);
    }
  };

  const togglePermission = (key) => {
    if (selectedPermissions.includes(key)) {
      setSelectedPermissions(selectedPermissions.filter((p) => p !== key));
    } else {
      setSelectedPermissions([...selectedPermissions, key]);
    }
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    setInviteError('');

    if (!inviteEmail.trim() || !inviteEmail.includes('@')) {
      setInviteError('Please provide a valid email address');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post(`/businesses/${businessId}/members/invite`, {
        email: inviteEmail.trim().toLowerCase(),
        role: inviteRole,
        permissions: selectedPermissions,
      });

      // Show the generated invite link
      if (res.data?.invitationLink) {
        setLastInviteLink(res.data.invitationLink);
      } else if (res.data?.token) {
        setLastInviteLink(`${window.location.origin}/invite/${res.data.token}`);
      }
      setInviteEmail('');
      await fetchMembers();
    } catch (err) {
      setInviteError(err.message || 'Failed to send invitation');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevoke = async (memberId, memberName) => {
    if (!confirm(`Are you sure you want to remove ${memberName || 'this member'} from the business team?`)) return;
    try {
      await api.delete(`/businesses/${businessId}/members/${memberId}`);
      await fetchMembers();
    } catch (err) {
      alert(err.message || 'Failed to revoke membership');
    }
  };

  const handleCopyLink = () => {
    if (!lastInviteLink) return;
    navigator.clipboard.writeText(lastInviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* ── Top Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[hsl(var(--border))]">
        <div>
          <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] mb-1">
            <Link to={`/biz/${businessId}`} className="hover:text-[hsl(var(--foreground))] flex items-center gap-1">
              <ArrowLeft size={12} /> Business Dashboard
            </Link>
            <span>/</span>
            <span>Staff & Team</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Staff & Team Management</h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            Invite managers and service staff with granular role-based access control (RBAC).
          </p>
        </div>

        <Button
          onClick={() => {
            setLastInviteLink(null);
            setIsInviteOpen(true);
          }}
          className="gap-2 shrink-0"
        >
          <UserPlus size={16} /> Invite Team Member
        </Button>
      </div>

      {/* ── Members List ── */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-[hsl(var(--muted-foreground))]">
          <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" />
          <p className="text-sm">Loading team members...</p>
        </div>
      ) : members.length === 0 ? (
        <div className="rounded-[var(--radius-3xl)] border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card)/0.5)] p-12 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))]">
            <Users size={28} />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="text-base font-bold">No team members</h3>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">
              Invite your staff and counter operators so they can call tickets and operate queues.
            </p>
          </div>
          <Button onClick={() => setIsInviteOpen(true)} size="sm" className="gap-1.5 text-xs">
            <UserPlus size={14} /> Invite First Staff Member
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            {members.map((m) => {
              const isOwner = m.role === 'owner';
              const userName = m.user?.name || m.user?.email || 'Invited Staff';
              const userEmail = m.user?.email || 'Pending Acceptance';

              return (
                <Card
                  key={m.id || m._id}
                  className="border-[hsl(var(--border))] bg-[hsl(var(--card))] overflow-hidden"
                >
                  <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="h-10 w-10 rounded-2xl bg-[hsl(var(--primary)/0.1)] text-[hsl(var(--primary))] flex items-center justify-center font-bold text-sm shrink-0">
                        {userName.charAt(0).toUpperCase()}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-sm leading-none">{userName}</h4>
                          <Badge
                            variant="outline"
                            className={`text-[10px] uppercase font-mono tracking-wider ${
                              m.role === 'owner'
                                ? 'border-[hsl(var(--primary))] text-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.05)]'
                                : m.role === 'manager'
                                ? 'border-sky-500 text-sky-500 bg-sky-500/5'
                                : 'border-slate-500 text-slate-500 bg-slate-500/5'
                            }`}
                          >
                            {m.role}
                          </Badge>
                          <StatusPill status={m.status} />
                        </div>

                        <p className="text-xs text-[hsl(var(--muted-foreground))] flex items-center gap-1.5">
                          <Mail size={12} /> {userEmail}
                        </p>

                        {/* Permissions Badges */}
                        <div className="flex flex-wrap gap-1.5 pt-1.5">
                          {isOwner ? (
                            <span className="text-[10px] font-mono font-medium text-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.1)] px-2 py-0.5 rounded">
                              Full Administrative Ownership
                            </span>
                          ) : (m.permissions || []).length > 0 ? (
                            m.permissions.map((p) => (
                              <span
                                key={p}
                                className="text-[10px] font-mono text-[hsl(var(--muted-foreground))] bg-[hsl(var(--muted))] px-2 py-0.5 rounded"
                              >
                                {p}
                              </span>
                            ))
                          ) : (
                            <span className="text-[10px] text-[hsl(var(--muted-foreground))] italic">
                              No explicit permissions
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {!isOwner && (
                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRevoke(m.id || m._id, userName)}
                          className="text-xs text-[hsl(var(--destructive))] hover:text-[hsl(var(--destructive))] h-8 gap-1.5"
                        >
                          <Trash2 size={13} /> Remove
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Invite Dialog ── */}
      <Dialog open={isInviteOpen} onOpenChange={setIsInviteOpen}>
        <DialogContent className="max-w-lg">
          {lastInviteLink ? (
            /* Invite Success View with copyable link */
            <div className="space-y-5 py-2">
              <DialogHeader>
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500 mb-2">
                  <CheckCircle2 size={24} />
                </div>
                <DialogTitle className="text-center text-lg">Invitation Created!</DialogTitle>
                <DialogDescription className="text-center text-xs">
                  An invitation has been generated. The staff member can use this link to join your business workspace.
                </DialogDescription>
              </DialogHeader>

              <div className="p-3 rounded-xl bg-[hsl(var(--muted)/0.5)] border border-[hsl(var(--border))] space-y-2">
                <Label className="text-[11px] font-semibold text-[hsl(var(--muted-foreground))]">
                  Invitation Link (Valid for 7 days)
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={lastInviteLink}
                    className="font-mono text-xs bg-[hsl(var(--background))]"
                  />
                  <Button size="sm" onClick={handleCopyLink} className="gap-1.5 text-xs shrink-0">
                    {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-900 dark:text-sky-200 text-xs flex items-center justify-between">
                <span>In development mode, notification emails are logged in Dev Mailbox.</span>
                <Link to="/dev/mailbox" target="_blank" className="font-semibold underline ml-2">
                  Dev Mailbox →
                </Link>
              </div>

              <DialogFooter>
                <Button
                  onClick={() => {
                    setLastInviteLink(null);
                    setIsInviteOpen(false);
                  }}
                  className="w-full text-xs"
                >
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : (
            /* Invite Form */
            <form onSubmit={handleSendInvite} className="space-y-5">
              <DialogHeader>
                <DialogTitle>Invite Team Member</DialogTitle>
                <DialogDescription className="text-xs">
                  Grant access to operate queues, manage catalog, or view analytics.
                </DialogDescription>
              </DialogHeader>

              {inviteError && (
                <div className="p-3 rounded-lg bg-[hsl(var(--destructive)/0.15)] text-[hsl(var(--destructive))] text-xs font-semibold">
                  {inviteError}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <Label htmlFor="invite-email" className="text-xs font-bold">
                    Email Address *
                  </Label>
                  <Input
                    id="invite-email"
                    type="email"
                    placeholder="colleague@example.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="mt-1 text-xs"
                    required
                  />
                </div>

                <div>
                  <Label className="text-xs font-bold block mb-1.5">Role *</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleRoleChange('staff')}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        inviteRole === 'staff'
                          ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.05)] ring-1 ring-[hsl(var(--primary))]'
                          : 'border-[hsl(var(--border))] hover:bg-[hsl(var(--muted)/0.5)]'
                      }`}
                    >
                      <p className="font-bold text-xs">Counter / Service Staff</p>
                      <p className="text-[10px] text-[hsl(var(--muted-foreground))] mt-0.5">
                        Calls tickets, operates counters, and serves customers.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRoleChange('manager')}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        inviteRole === 'manager'
                          ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.05)] ring-1 ring-[hsl(var(--primary))]'
                          : 'border-[hsl(var(--border))] hover:bg-[hsl(var(--muted)/0.5)]'
                      }`}
                    >
                      <p className="font-bold text-xs">Location Manager</p>
                      <p className="text-[10px] text-[hsl(var(--muted-foreground))] mt-0.5">
                        Manages staff, services, queues, and views analytics.
                      </p>
                    </button>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-[hsl(var(--border))]">
                  <Label className="text-xs font-bold block">Permissions</Label>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {AVAILABLE_PERMISSIONS.map((perm) => {
                      const isChecked = selectedPermissions.includes(perm.key);
                      return (
                        <label
                          key={perm.key}
                          className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-[hsl(var(--muted)/0.5)] cursor-pointer text-xs"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => togglePermission(perm.key)}
                            className="mt-0.5 rounded border-[hsl(var(--border))] text-[hsl(var(--primary))]"
                          />
                          <div>
                            <p className="font-semibold text-xs leading-none">{perm.label}</p>
                            <p className="text-[10px] text-[hsl(var(--muted-foreground))] mt-0.5">
                              {perm.desc}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsInviteOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5">
                  {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                  Send Invitation
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
