import { useState, useEffect, useCallback } from 'react';
import {
  FileText, Search, Filter, ShieldCheck, RefreshCw, Calendar
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import api from '@/lib/api';

export default function AdminAuditPage() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedAction, setSelectedAction] = useState('all');

  const fetchAuditLogs = useCallback(async () => {
    setLoading(true);
    let url = '/admin/audit?limit=50';
    if (selectedAction !== 'all') {
      url += `&action=${selectedAction}`;
    }

    try {
      const res = await api.get(url);
      setLogs(res.data?.logs || []);
      setTotal(res.data?.total || 0);
    } catch (err) {
      console.error('Failed to load audit logs', err);
    } finally {
      setLoading(false);
    }
  }, [selectedAction]);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Platform Audit Trail</h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">
            Immutable, append-only security and administrative audit log (PRD Section 12.9 & 19.8).
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={fetchAuditLogs} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh Log
        </Button>
      </div>

      {/* Audit Log Table */}
      <Card className="rounded-2xl overflow-hidden border-[hsl(var(--border))]">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center text-sm text-[hsl(var(--muted-foreground))]">
              No audit records recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[hsl(var(--muted)/0.5)] border-b border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] uppercase font-semibold">
                  <tr>
                    <th className="px-5 py-3.5">Timestamp (UTC)</th>
                    <th className="px-5 py-3.5">Action</th>
                    <th className="px-5 py-3.5">Actor</th>
                    <th className="px-5 py-3.5">Tenant</th>
                    <th className="px-5 py-3.5">Metadata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[hsl(var(--border))]">
                  {logs.map((log) => {
                    const id = log._id || log.id;
                    return (
                      <tr key={id} className="hover:bg-[hsl(var(--accent)/0.3)] transition-colors">
                        <td className="px-5 py-3.5 font-mono text-[hsl(var(--muted-foreground))] whitespace-nowrap">
                          {new Date(log.createdAt).toISOString().replace('T', ' ').slice(0, 19)}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant="outline" className="font-mono text-[10px]">
                            {log.action}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5 font-medium">
                          {log.actorUserId?.name || 'System / Anonymous'}
                        </td>
                        <td className="px-5 py-3.5 text-[hsl(var(--muted-foreground))]">
                          {log.businessId?.name || 'Platform Wide'}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-[11px] text-[hsl(var(--muted-foreground))] max-w-xs truncate">
                          {log.metadata ? JSON.stringify(log.metadata) : '—'}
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
    </div>
  );
}
