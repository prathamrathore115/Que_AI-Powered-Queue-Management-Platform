import { useState, useEffect, useCallback } from 'react';
import {
  Building2, Search, Filter, CheckCircle2, AlertOctagon,
  Eye, RefreshCw, XCircle, ArrowUpRight
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter
} from '@/components/ui/Dialog';
import { Textarea } from '@/components/ui/Textarea';
import { Skeleton } from '@/components/ui/Skeleton';
import api from '@/lib/api';

export default function AdminBusinessesPage() {
  const [businesses, setBusinesses] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Status Action Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [targetStatus, setTargetStatus] = useState('');
  const [statusReason, setStatusReason] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchBusinesses = useCallback(async () => {
    setLoading(true);
    let url = `/admin/businesses?status=${statusFilter}`;
    if (search.trim()) url += `&search=${encodeURIComponent(search.trim())}`;

    try {
      const res = await api.get(url);
      setBusinesses(res.data?.businesses || []);
      setTotal(res.data?.total || 0);
    } catch (err) {
      console.error('Failed to load businesses', err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    fetchBusinesses();
  }, [fetchBusinesses]);

  const handleOpenActionModal = (business, newStatus) => {
    setSelectedBusiness(business);
    setTargetStatus(newStatus);
    setStatusReason('');
    setModalOpen(true);
  };

  const handleConfirmStatusChange = async () => {
    if (!selectedBusiness || !targetStatus) return;
    setUpdating(true);
    try {
      await api.patch(`/admin/businesses/${selectedBusiness._id || selectedBusiness.id}/status`, {
        status: targetStatus,
        reason: statusReason.trim() || 'Administrative review action',
      });
      setModalOpen(false);
      fetchBusinesses();
    } catch (err) {
      console.error('Failed to update business status', err);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tenants & Businesses</h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">
            Review onboarding requests, activate businesses, or suspend accounts violating terms.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={fetchBusinesses} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
          <Input
            placeholder="Search business, slug, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {[
            { id: 'all', label: 'All Tenants' },
            { id: 'active', label: 'Active' },
            { id: 'pending', label: 'Pending Review' },
            { id: 'suspended', label: 'Suspended' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                statusFilter === tab.id
                  ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-sm'
                  : 'text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--accent))]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Businesses Table */}
      <Card className="rounded-2xl overflow-hidden border-[hsl(var(--border))]">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : businesses.length === 0 ? (
            <div className="p-12 text-center text-sm text-[hsl(var(--muted-foreground))]">
              No businesses found matching this filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[hsl(var(--muted)/0.5)] border-b border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] uppercase font-semibold">
                  <tr>
                    <th className="px-5 py-3.5">Business</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Owner</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Registered</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[hsl(var(--border))]">
                  {businesses.map((biz) => {
                    const id = biz._id || biz.id;
                    return (
                      <tr key={id} className="hover:bg-[hsl(var(--accent)/0.3)] transition-colors">
                        <td className="px-5 py-4 font-semibold">
                          <div className="flex items-center gap-2">
                            <span>{biz.name}</span>
                            {biz.isDemo && (
                              <Badge variant="outline" className="text-[9px] text-amber-500 border-amber-500/30">
                                DEMO
                              </Badge>
                            )}
                          </div>
                          <span className="text-[11px] font-mono text-[hsl(var(--muted-foreground))] block">
                            /{biz.slug}
                          </span>
                        </td>
                        <td className="px-5 py-4 capitalize text-[hsl(var(--muted-foreground))]">
                          {biz.category?.replace(/_/g, ' ') || 'General'}
                        </td>
                        <td className="px-5 py-4">
                          <span className="font-medium text-[hsl(var(--foreground))]">{biz.ownerId?.name || 'Owner'}</span>
                          <span className="text-[11px] text-[hsl(var(--muted-foreground))] block font-mono">
                            {biz.contactEmail || biz.ownerId?.email}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <Badge
                            className={`text-[10px] ${
                              biz.status === 'active'
                                ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                                : biz.status === 'pending'
                                ? 'bg-amber-500/10 text-amber-600 border-amber-500/30'
                                : 'bg-rose-500/10 text-rose-600 border-rose-500/30'
                            }`}
                          >
                            {biz.status.toUpperCase()}
                          </Badge>
                        </td>
                        <td className="px-5 py-4 text-[hsl(var(--muted-foreground))]">
                          {new Date(biz.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-4 text-right space-x-1.5">
                          {biz.status === 'pending' && (
                            <Button
                              size="sm"
                              onClick={() => handleOpenActionModal(biz, 'active')}
                              className="text-xs bg-emerald-600 hover:bg-emerald-700 h-7"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                              Approve
                            </Button>
                          )}
                          {biz.status === 'active' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenActionModal(biz, 'suspended')}
                              className="text-xs text-rose-600 hover:bg-rose-500/10 h-7"
                            >
                              <AlertOctagon className="w-3.5 h-3.5 mr-1" />
                              Suspend
                            </Button>
                          )}
                          {biz.status === 'suspended' && (
                            <Button
                              size="sm"
                              onClick={() => handleOpenActionModal(biz, 'active')}
                              className="text-xs bg-emerald-600 hover:bg-emerald-700 h-7"
                            >
                              Reactivate
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">
              Confirm Status Change: {targetStatus.toUpperCase()}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Are you sure you want to change the status of <strong>{selectedBusiness?.name}</strong> to{' '}
              <span className="font-semibold">{targetStatus}</span>?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold">Reason for administrative action:</label>
              <Textarea
                placeholder="Provide rationale for the audit trail..."
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                className="text-xs"
                rows={3}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleConfirmStatusChange}
              disabled={updating}
              className={targetStatus === 'suspended' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'}
            >
              {updating ? 'Updating...' : `Confirm ${targetStatus}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
