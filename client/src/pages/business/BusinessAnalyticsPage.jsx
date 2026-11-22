import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  BarChart3, Calendar, Clock, Download, AlertTriangle, Users,
  CheckCircle2, XCircle, UserX, Sparkles, TrendingUp, RefreshCw,
  Filter
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import api from '@/lib/api';

const DATE_PRESETS = [
  { id: 'today', label: 'Today', days: 1 },
  { id: '7d', label: 'Last 7 Days', days: 7 },
  { id: '30d', label: 'Last 30 Days', days: 30 },
  { id: '90d', label: 'Last 90 Days', days: 90 },
];

export default function BusinessAnalyticsPage() {
  const { businessId } = useParams();

  const [datePreset, setDatePreset] = useState('30d');
  const [selectedQueue, setSelectedQueue] = useState('all');
  const [queues, setQueues] = useState([]);

  const [summary, setSummary] = useState(null);
  const [timeseries, setTimeseries] = useState([]);
  const [heatmap, setHeatmap] = useState([]);
  const [predictions, setPredictions] = useState(null);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  // Compute date range
  const getDateRange = useCallback(() => {
    const end = new Date();
    const preset = DATE_PRESETS.find((p) => p.id === datePreset) || DATE_PRESETS[2];
    const start = new Date(end.getTime() - preset.days * 24 * 60 * 60 * 1000);
    return {
      startDate: start.toISOString(),
      endDate: end.toISOString(),
    };
  }, [datePreset]);

  // Load queues for filter dropdown
  useEffect(() => {
    async function loadQueues() {
      try {
        const res = await api.get(`/businesses/${businessId}/queues`);
        setQueues(res.data || []);
      } catch {
        setQueues([]);
      }
    }
    loadQueues();
  }, [businessId]);

  // Fetch all analytics data
  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    const { startDate, endDate } = getDateRange();
    let queryParams = `startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`;
    if (selectedQueue !== 'all') {
      queryParams += `&queueId=${selectedQueue}`;
    }

    try {
      const [sumRes, timeRes, heatRes, predRes] = await Promise.all([
        api.get(`/businesses/${businessId}/analytics/summary?${queryParams}`),
        api.get(`/businesses/${businessId}/analytics/timeseries?${queryParams}`),
        api.get(`/businesses/${businessId}/analytics/demand?${queryParams}`),
        api.get(`/businesses/${businessId}/analytics/predictions?${queryParams}`),
      ]);

      setSummary(sumRes.data);
      setTimeseries(timeRes.data || []);
      setHeatmap(heatRes.data || []);
      setPredictions(predRes.data);
    } catch (err) {
      console.error('Failed to load analytics', err);
    } finally {
      setLoading(false);
    }
  }, [businessId, getDateRange, selectedQueue]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  // Handle CSV export streaming
  const handleExportCsv = async () => {
    setExporting(true);
    const { startDate, endDate } = getDateRange();
    let url = `/businesses/${businessId}/analytics/export.csv?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`;
    if (selectedQueue !== 'all') url += `&queueId=${selectedQueue}`;

    try {
      const res = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([res], { type: 'text/csv;charset=utf-8;' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', `que-analytics-${businessId}-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('CSV export failed', err);
    } finally {
      setExporting(false);
    }
  };

  const daysLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const maxHeatCount = Math.max(1, ...(heatmap.map((h) => h.count) || [1]));

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 py-6">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Analytics & Operational Metrics</h1>
            <Badge variant="secondary" className="text-xs">PRD Section 18</Badge>
          </div>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">
            Real performance calculated directly from stored queue and booking records. Never mocked or falsified.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchAnalytics}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Button
            size="sm"
            onClick={handleExportCsv}
            disabled={exporting}
            className="bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]"
          >
            <Download className="w-4 h-4 mr-2" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </Button>
        </div>
      </div>

      {/* ── Filters & Controls ── */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        {/* Date presets */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {DATE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => setDatePreset(preset.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                datePreset === preset.id
                  ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-sm'
                  : 'text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--accent))] hover:text-[hsl(var(--foreground))]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Queue Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[hsl(var(--muted-foreground))]" />
          <select
            value={selectedQueue}
            onChange={(e) => setSelectedQueue(e.target.value)}
            className="text-xs bg-[hsl(var(--background))] border border-[hsl(var(--border))] rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-[hsl(var(--ring))]"
          >
            <option value="all">All Queues</option>
            {queues.map((q) => (
              <option key={q._id || q.id} value={q._id || q.id}>
                {q.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Small Sample Warning Safeguard (ANA-3) ── */}
      {summary?.safeguards?.hasSmallSampleWarning && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-sm">
            <span className="font-semibold">Indicative Sample Warning: </span>
            {summary.safeguards.warningMessage}
          </div>
        </div>
      )}

      {/* ── KPI Summary Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Entries */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">Total Entries</CardTitle>
            <Users className="w-4 h-4 text-[hsl(var(--primary))]" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <>
                <div className="text-2xl font-bold">{summary?.queues?.totalEntries || 0}</div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  {summary?.queues?.calledEntries || 0} called to counter
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Served Count */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">Served Completed</CardTitle>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <>
                <div className="text-2xl font-bold">{summary?.queues?.servedEntries || 0}</div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  {summary?.queues?.totalEntries
                    ? `${Math.round((summary.queues.servedEntries / summary.queues.totalEntries) * 100)}% throughput`
                    : 'No entries'}
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Median Wait Time */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">Median Wait Time</CardTitle>
            <Clock className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <>
                <div className="text-2xl font-bold">{summary?.queues?.waitTimes?.medianMinutes || 0} min</div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  Avg: {summary?.queues?.waitTimes?.averageMinutes || 0} min ({summary?.queues?.waitTimes?.count || 0} visits)
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Service Duration */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">Service Duration</CardTitle>
            <TrendingUp className="w-4 h-4 text-[hsl(var(--primary))]" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <>
                <div className="text-2xl font-bold">{summary?.queues?.serviceDurations?.medianMinutes || 0} min</div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  Avg: {summary?.queues?.serviceDurations?.averageMinutes || 0} min at counter
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Abandonment Rate */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">Abandonment Rate</CardTitle>
            <XCircle className="w-4 h-4 text-rose-500" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <>
                <div className="text-2xl font-bold">{summary?.queues?.abandonmentRatePercent || 0}%</div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  {summary?.queues?.abandonedEntries || 0} cancelled while waiting
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* No-Show Rate */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">No-Show Rate</CardTitle>
            <UserX className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <>
                <div className="text-2xl font-bold">{summary?.queues?.noShowRatePercent || 0}%</div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  {summary?.queues?.noShowEntries || 0} missed after turn called
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Appointments Completed */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">Appointments Rate</CardTitle>
            <Calendar className="w-4 h-4 text-[hsl(var(--palette-rose))]" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <>
                <div className="text-2xl font-bold">{summary?.appointments?.completionRatePercent || 0}%</div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  {summary?.appointments?.completedAppointments || 0} of {summary?.appointments?.totalAppointments || 0} bookings
                </p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Total Observations */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">Sample Size</CardTitle>
            <BarChart3 className="w-4 h-4 text-[hsl(var(--primary))]" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <>
                <div className="text-2xl font-bold">{summary?.sampleSize || 0}</div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  Persisted database records
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Demand Heatmap (7 Days x 24 Hours) ── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Clock className="w-4 h-4 text-[hsl(var(--primary))]" />
            Demand by Day and Hour (Heatmap)
          </CardTitle>
          <CardDescription>
            Concentration of customer queue entries and scheduled appointments across operating hours
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-48 w-full" />
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[650px]">
                {/* Hours Header */}
                <div className="grid grid-cols-[50px_repeat(24,1fr)] gap-1 text-[10px] text-[hsl(var(--muted-foreground))] pb-2 text-center">
                  <div></div>
                  {Array.from({ length: 24 }, (_, i) => (
                    <div key={i}>{i}h</div>
                  ))}
                </div>

                {/* Day Rows */}
                {daysLabels.map((dayName, dIdx) => (
                  <div key={dIdx} className="grid grid-cols-[50px_repeat(24,1fr)] gap-1 py-0.5 items-center">
                    <div className="text-xs font-medium text-[hsl(var(--muted-foreground))]">{dayName}</div>
                    {Array.from({ length: 24 }, (_, hIdx) => {
                      const cell = heatmap.find((item) => item.dayIndex === dIdx && item.hour === hIdx);
                      const count = cell?.count || 0;
                      const intensity = count > 0 ? Math.min(1, Math.max(0.2, count / maxHeatCount)) : 0;

                      return (
                        <div
                          key={hIdx}
                          title={`${dayName} at ${hIdx}:00 - ${count} customers`}
                          className={`h-6 rounded flex items-center justify-center text-[10px] font-semibold transition-all cursor-pointer ${
                            count === 0
                              ? 'bg-[hsl(var(--muted)/0.3)] text-transparent'
                              : 'bg-[hsl(var(--primary))] text-white hover:ring-2 hover:ring-[hsl(var(--ring))]'
                          }`}
                          style={{
                            opacity: count === 0 ? 0.3 : intensity,
                          }}
                        >
                          {count > 0 ? count : ''}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Prediction Accuracy & Model Monitoring ── */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[hsl(var(--palette-rose))]" />
                Wait-Time Prediction Accuracy (PRD Section 16 & 18)
              </CardTitle>
              <CardDescription>
                Audited accuracy comparing initial predicted wait time against actual wait time upon completion
              </CardDescription>
            </div>
            <Badge variant="outline" className="border-[hsl(var(--palette-rose)/0.3)] text-[hsl(var(--palette-rose))]">
              Evaluated: {predictions?.totalEvaluated || 0} visits
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-28 w-full" />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]">
                <div className="text-xs font-medium text-[hsl(var(--muted-foreground))]">Mean Absolute Error (MAE)</div>
                <div className="text-2xl font-bold mt-1">{predictions?.overallMae || 0} min</div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Average discrepancy across all evaluated estimates</p>
              </div>

              <div className="p-4 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]">
                <div className="text-xs font-medium text-[hsl(var(--muted-foreground))]">Prediction Bias</div>
                <div className="text-2xl font-bold mt-1">
                  {predictions?.overallBias > 0 ? `+${predictions.overallBias}` : predictions?.overallBias || 0} min
                </div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Positive = over-estimating, Negative = under-estimating</p>
              </div>

              <div className="p-4 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]">
                <div className="text-xs font-medium text-[hsl(var(--muted-foreground))]">Source Breakdown</div>
                <div className="flex items-center gap-4 mt-2">
                  <div>
                    <span className="text-xs font-bold text-[hsl(var(--palette-rose))]">ML Model: </span>
                    <span className="text-xs font-semibold">{predictions?.bySource?.model?.count || 0}</span>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400">Baseline: </span>
                    <span className="text-xs font-semibold">{predictions?.bySource?.baseline?.count || 0}</span>
                  </div>
                </div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1.5">
                  Fallback algorithm used whenever history &lt; 30 entries
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
