import mongoose from 'mongoose';
import QueueEntry from '../../models/QueueEntry.js';
import Appointment from '../../models/Appointment.js';
import PredictionLog from '../../models/PredictionLog.js';
import Business from '../../models/Business.js';
import { NotFoundError } from '../../utils/errors.js';

/**
 * Helper to compute safe median of an array of numbers
 */
function calculateMedian(arr) {
  if (!arr || arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10;
}

/**
 * Helper to compute safe average
 */
function calculateAverage(arr) {
  if (!arr || arr.length === 0) return 0;
  const sum = arr.reduce((acc, val) => acc + val, 0);
  return Math.round((sum / arr.length) * 10) / 10;
}

export const analyticsService = {
  /**
   * Helper to parse and normalize date filters
   */
  parseDateRange(startDateStr, endDateStr) {
    const end = endDateStr ? new Date(endDateStr) : new Date();
    // Default start date to 30 days ago if not provided
    const start = startDateStr ? new Date(startDateStr) : new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
    return { start, end };
  },

  /**
   * GET /api/v1/businesses/:businessId/analytics/summary
   * Computes comprehensive operational KPIs from persisted records (PRD Section 18)
   */
  async getSummary({ businessId, startDate, endDate, queueId, serviceId }) {
    const business = await Business.findById(businessId);
    if (!business) {
      throw new NotFoundError('Business not found');
    }

    const { start, end } = this.parseDateRange(startDate, endDate);

    // Filter for QueueEntries
    const entryFilter = {
      businessId: new mongoose.Types.ObjectId(businessId),
      joinedAt: { $gte: start, $lte: end },
    };
    if (queueId) entryFilter.queueId = new mongoose.Types.ObjectId(queueId);
    if (serviceId) entryFilter.serviceId = new mongoose.Types.ObjectId(serviceId);

    const entries = await QueueEntry.find(entryFilter)
      .select('status joinedAt calledAt servedAt completedAt cancelledAt priority source')
      .lean();

    // Filter for Appointments
    const appointmentFilter = {
      businessId: new mongoose.Types.ObjectId(businessId),
      scheduledStartTime: { $gte: start, $lte: end },
    };
    if (serviceId) appointmentFilter.serviceId = new mongoose.Types.ObjectId(serviceId);

    const appointments = await Appointment.find(appointmentFilter)
      .select('status scheduledStartTime completedAt')
      .lean();

    // Compute Queue Metrics
    const totalEntries = entries.length;
    let servedEntries = 0;
    let cancelledEntries = 0;
    let abandonedEntries = 0; // Cancelled while waiting
    let noShowEntries = 0;
    let calledEntries = 0;

    const waitTimes = []; // in minutes: calledAt - joinedAt
    const serviceDurations = []; // in minutes: completedAt - servedAt

    for (const e of entries) {
      if (e.status === 'completed') servedEntries++;
      if (e.status === 'cancelled') {
        cancelledEntries++;
        if (!e.calledAt) abandonedEntries++;
      }
      if (e.status === 'no_show') noShowEntries++;
      if (e.calledAt) {
        calledEntries++;
        const waitMs = new Date(e.calledAt) - new Date(e.joinedAt);
        const waitMin = Math.max(0, Math.round(waitMs / 60000));
        waitTimes.push(waitMin);
      }
      if (e.status === 'completed' && e.servedAt && e.completedAt) {
        const servMs = new Date(e.completedAt) - new Date(e.servedAt);
        const servMin = Math.max(0, Math.round(servMs / 60000));
        serviceDurations.push(servMin);
      }
    }

    const avgWaitMinutes = calculateAverage(waitTimes);
    const medianWaitMinutes = calculateMedian(waitTimes);

    const avgServiceMinutes = calculateAverage(serviceDurations);
    const medianServiceMinutes = calculateMedian(serviceDurations);

    const abandonmentRate = totalEntries > 0
      ? Math.round((abandonedEntries / totalEntries) * 1000) / 10
      : 0;
    const cancellationRate = totalEntries > 0
      ? Math.round((cancelledEntries / totalEntries) * 1000) / 10
      : 0;
    const noShowRate = calledEntries > 0
      ? Math.round((noShowEntries / calledEntries) * 1000) / 10
      : 0;

    // Compute Appointment Metrics
    const totalAppointments = appointments.length;
    let completedAppointments = 0;
    let cancelledAppointments = 0;
    let noShowAppointments = 0;

    for (const a of appointments) {
      if (a.status === 'completed') completedAppointments++;
      if (a.status === 'cancelled') cancelledAppointments++;
      if (a.status === 'no_show') noShowAppointments++;
    }

    const appointmentCompletionRate = totalAppointments > 0
      ? Math.round((completedAppointments / totalAppointments) * 1000) / 10
      : 0;
    const appointmentCancellationRate = totalAppointments > 0
      ? Math.round((cancelledAppointments / totalAppointments) * 1000) / 10
      : 0;

    // Safeguards for Small Samples (ANA-3 / PRD Section 18)
    const sampleSize = totalEntries + totalAppointments;
    const hasSmallSampleWarning = sampleSize < 20;
    const hideSuggestions = sampleSize < 50;

    return {
      dateRange: {
        startDate: start.toISOString(),
        endDate: end.toISOString(),
      },
      sampleSize,
      safeguards: {
        hasSmallSampleWarning,
        hideSuggestions,
        warningMessage: hasSmallSampleWarning
          ? 'Fewer than 20 observations in this period. Wait times and rates are indicative only.'
          : null,
      },
      queues: {
        totalEntries,
        servedEntries,
        cancelledEntries,
        abandonedEntries,
        calledEntries,
        noShowEntries,
        waitTimes: {
          averageMinutes: avgWaitMinutes,
          medianMinutes: medianWaitMinutes,
          count: waitTimes.length,
        },
        serviceDurations: {
          averageMinutes: avgServiceMinutes,
          medianMinutes: medianServiceMinutes,
          count: serviceDurations.length,
        },
        abandonmentRatePercent: abandonmentRate,
        cancellationRatePercent: cancellationRate,
        noShowRatePercent: noShowRate,
      },
      appointments: {
        totalAppointments,
        completedAppointments,
        cancelledAppointments,
        noShowAppointments,
        completionRatePercent: appointmentCompletionRate,
        cancellationRatePercent: appointmentCancellationRate,
      },
    };
  },

  /**
   * GET /api/v1/businesses/:businessId/analytics/timeseries
   * Daily bucketing for trends in entries, served, and wait times
   */
  async getTimeSeries({ businessId, startDate, endDate, queueId }) {
    const { start, end } = this.parseDateRange(startDate, endDate);

    const filter = {
      businessId: new mongoose.Types.ObjectId(businessId),
      joinedAt: { $gte: start, $lte: end },
    };
    if (queueId) filter.queueId = new mongoose.Types.ObjectId(queueId);

    const entries = await QueueEntry.find(filter)
      .select('status joinedAt calledAt')
      .lean();

    // Group by Date string (YYYY-MM-DD)
    const dayMap = {};
    const curr = new Date(start);
    while (curr <= end) {
      const key = curr.toISOString().slice(0, 10);
      dayMap[key] = { date: key, entries: 0, served: 0, waitTimes: [] };
      curr.setDate(curr.getDate() + 1);
    }

    for (const e of entries) {
      const dateKey = new Date(e.joinedAt).toISOString().slice(0, 10);
      if (!dayMap[dateKey]) {
        dayMap[dateKey] = { date: dateKey, entries: 0, served: 0, waitTimes: [] };
      }
      dayMap[dateKey].entries++;
      if (e.status === 'completed') dayMap[dateKey].served++;
      if (e.calledAt) {
        const waitMin = Math.max(0, Math.round((new Date(e.calledAt) - new Date(e.joinedAt)) / 60000));
        dayMap[dateKey].waitTimes.push(waitMin);
      }
    }

    const series = Object.values(dayMap).map((d) => ({
      date: d.date,
      entries: d.entries,
      served: d.served,
      medianWaitMinutes: calculateMedian(d.waitTimes),
      avgWaitMinutes: calculateAverage(d.waitTimes),
    }));

    return series;
  },

  /**
   * GET /api/v1/businesses/:businessId/analytics/demand
   * Demand by hour and weekday (Heatmap 7 x 24)
   */
  async getDemandHeatmap({ businessId, startDate, endDate }) {
    const { start, end } = this.parseDateRange(startDate, endDate);

    const [entries, appointments] = await Promise.all([
      QueueEntry.find({
        businessId,
        joinedAt: { $gte: start, $lte: end },
      }).select('joinedAt').lean(),
      Appointment.find({
        businessId,
        scheduledStartTime: { $gte: start, $lte: end },
      }).select('scheduledStartTime').lean(),
    ]);

    // Matrix: 7 weekdays (0 = Sunday ... 6 = Saturday) x 24 hours
    const matrix = Array.from({ length: 7 }, () => Array(24).fill(0));

    for (const e of entries) {
      const d = new Date(e.joinedAt);
      matrix[d.getDay()][d.getHours()]++;
    }

    for (const a of appointments) {
      const d = new Date(a.scheduledStartTime);
      matrix[d.getDay()][d.getHours()]++;
    }

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const heatmap = [];

    for (let day = 0; day < 7; day++) {
      for (let hour = 0; hour < 24; hour++) {
        heatmap.push({
          dayIndex: day,
          dayName: days[day],
          hour,
          count: matrix[day][hour],
        });
      }
    }

    return heatmap;
  },

  /**
   * GET /api/v1/businesses/:businessId/analytics/predictions
   * Evaluated prediction accuracy (MAE, bias, source breakdown) (PRD Section 16 & 18)
   */
  async getPredictionAccuracy({ businessId, startDate, endDate }) {
    const { start, end } = this.parseDateRange(startDate, endDate);

    const logs = await PredictionLog.find({
      businessId,
      predictedAt: { $gte: start, $lte: end },
      actualWaitMinutes: { $ne: null },
    }).lean();

    if (logs.length === 0) {
      return {
        totalEvaluated: 0,
        overallMae: 0,
        overallBias: 0,
        bySource: {
          model: { count: 0, mae: 0, bias: 0 },
          baseline: { count: 0, mae: 0, bias: 0 },
        },
      };
    }

    let totalError = 0;
    let totalSignedDiff = 0;

    const sourceStats = {
      model: { count: 0, errorSum: 0, signedDiffSum: 0 },
      baseline: { count: 0, errorSum: 0, signedDiffSum: 0 },
    };

    for (const log of logs) {
      const diff = log.predictedWaitMinutes - log.actualWaitMinutes;
      const absDiff = Math.abs(diff);

      totalError += absDiff;
      totalSignedDiff += diff;

      const src = log.source === 'model' ? 'model' : 'baseline';
      sourceStats[src].count++;
      sourceStats[src].errorSum += absDiff;
      sourceStats[src].signedDiffSum += diff;
    }

    return {
      totalEvaluated: logs.length,
      overallMae: Math.round((totalError / logs.length) * 10) / 10,
      overallBias: Math.round((totalSignedDiff / logs.length) * 10) / 10,
      bySource: {
        model: {
          count: sourceStats.model.count,
          mae: sourceStats.model.count > 0 ? Math.round((sourceStats.model.errorSum / sourceStats.model.count) * 10) / 10 : 0,
          bias: sourceStats.model.count > 0 ? Math.round((sourceStats.model.signedDiffSum / sourceStats.model.count) * 10) / 10 : 0,
        },
        baseline: {
          count: sourceStats.baseline.count,
          mae: sourceStats.baseline.count > 0 ? Math.round((sourceStats.baseline.errorSum / sourceStats.baseline.count) * 10) / 10 : 0,
          bias: sourceStats.baseline.count > 0 ? Math.round((sourceStats.baseline.signedDiffSum / sourceStats.baseline.count) * 10) / 10 : 0,
        },
      },
    };
  },

  /**
   * GET /api/v1/businesses/:businessId/analytics/export.csv
   * Generates streamed RFC 4180 CSV export (PRD ANA-4)
   */
  async exportCsv({ businessId, startDate, endDate, queueId }) {
    const business = await Business.findById(businessId);
    if (!business) {
      throw new NotFoundError('Business not found');
    }

    const { start, end } = this.parseDateRange(startDate, endDate);

    const filter = {
      businessId: new mongoose.Types.ObjectId(businessId),
      joinedAt: { $gte: start, $lte: end },
    };
    if (queueId) filter.queueId = new mongoose.Types.ObjectId(queueId);

    const entries = await QueueEntry.find(filter)
      .populate('serviceId', 'name')
      .populate('queueId', 'name')
      .sort({ joinedAt: 1 })
      .lean();

    // Build CSV
    const rows = [];
    rows.push('# Que Platform - Analytics & Records Export');
    rows.push(`# Business: "${business.name}" (Timezone: ${business.timezone || 'UTC'})`);
    rows.push(`# Export Generated: ${new Date().toISOString()}`);
    rows.push(`# Range: ${start.toISOString()} to ${end.toISOString()}`);
    rows.push('');
    rows.push('Ticket Number,Queue,Service,Status,Source,Joined At (UTC),Called At (UTC),Completed At (UTC),Wait Time (min),Estimated Wait (min),Prediction Source');

    for (const e of entries) {
      const waitMin = e.calledAt ? Math.max(0, Math.round((new Date(e.calledAt) - new Date(e.joinedAt)) / 60000)) : '';
      const queueName = e.queueId?.name || 'General';
      const serviceName = e.serviceId?.name || 'N/A';

      rows.push([
        `"${e.ticketNumber || ''}"`,
        `"${queueName.replace(/"/g, '""')}"`,
        `"${serviceName.replace(/"/g, '""')}"`,
        `"${e.status || ''}"`,
        `"${e.source || ''}"`,
        `"${e.joinedAt ? new Date(e.joinedAt).toISOString() : ''}"`,
        `"${e.calledAt ? new Date(e.calledAt).toISOString() : ''}"`,
        `"${e.completedAt ? new Date(e.completedAt).toISOString() : ''}"`,
        waitMin,
        e.estimatedWaitMinutes ?? '',
        `"${e.predictionSource || 'baseline'}"`,
      ].join(','));
    }

    return rows.join('\r\n');
  },
};
