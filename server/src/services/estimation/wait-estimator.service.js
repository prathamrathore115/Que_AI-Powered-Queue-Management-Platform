import mongoose from 'mongoose';
import QueueEntry from '../../models/QueueEntry.js';
import PredictionLog from '../../models/PredictionLog.js';
import env from '../../config/env.js';

import { readFileSync } from 'node:fs';

// Single-service hosting uses the same model artifact as ml-service/app/model_loader.py.
let embedded;
export function predictEmbedded(ahead, duration, hour, day) {
  embedded ??= JSON.parse(readFileSync(new URL('../../../../ml-service/models/wait_time_model.json', import.meta.url), 'utf8'));
  const raw = (embedded.intercept + ahead * duration * embedded.coefficients.people_ahead)
    * (embedded.hour_adjustments[hour] ?? 1) * (embedded.day_adjustments[day] ?? 1)
    * (1 + 0.02 * Math.max(0, ahead - 5));
  if (!Number.isFinite(raw)) throw new Error('Invalid prediction');
  return { minutes: Math.max(0, Number(raw.toFixed(1))), version: embedded.model_version };
}

export const waitEstimatorService = {
  /**
   * Helper to format wait time for UI presentation according to PRD 16.4:
   * - Under 10 min: nearest minute
   * - 10 min or above: rounded to nearest 5 min
   * - Example: "about 15 min"
   */
  formatWaitTime(minutes) {
    if (!minutes || minutes <= 0) return '0 min';
    if (minutes < 10) {
      const rounded = Math.round(minutes);
      return rounded <= 1 ? 'about 1 min' : `about ${rounded} min`;
    }
    const rounded5 = Math.round(minutes / 5) * 5;
    return `about ${rounded5} min`;
  },

  /**
   * Calculate median of a numeric array
   */
  calculateMedian(values) {
    if (!values || values.length === 0) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0
      ? sorted[mid]
      : (sorted[mid - 1] + sorted[mid]) / 2;
  },

  /**
   * Computes estimated wait time using baseline formula or ML service with fallback
   */
  async estimateWaitTime({
    queueId,
    businessId,
    serviceId = null,
    peopleAhead = 0,
    queueAverageServiceMinutes = 15,
    serviceDurationMinutes = null,
  }) {
    const defaultDuration = serviceDurationMinutes || queueAverageServiceMinutes || 15;
    const now = new Date();
    const dayOfWeek = now.getDay();
    const hourOfDay = now.getHours();

    // 1. Gather historical completed entries in the last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const historyQuery = {
      businessId,
      status: 'completed',
      completedAt: { $gte: thirtyDaysAgo },
      servedAt: { $exists: true, $ne: null },
    };
    if (serviceId) {
      historyQuery.serviceId = serviceId;
    } else if (queueId) {
      historyQuery.queueId = queueId;
    }

    let historyRecords = [];
    if (mongoose.connection?.readyState === 1 || QueueEntry.find?._isMockFunction) {
      try {
        historyRecords = await QueueEntry.find(historyQuery)
          .select('servedAt completedAt')
          .limit(100)
          .lean();
      } catch {
        historyRecords = [];
      }
    }

    // Calculate recent service durations in minutes
    const recentDurations = historyRecords
      .map((r) => {
        if (!r.servedAt || !r.completedAt) return null;
        const diffMs = new Date(r.completedAt) - new Date(r.servedAt);
        const diffMin = Math.round(diffMs / 60000);
        return diffMin > 0 && diffMin < 300 ? diffMin : null;
      })
      .filter((d) => d !== null);

    const medianServiceDuration = this.calculateMedian(recentDurations) || defaultDuration;

    // 2. Baseline calculation (PRD 16.1 Step 3)
    const baselineWait = Math.max(0, Math.round(peopleAhead * medianServiceDuration));

    let predictedWaitMinutes = baselineWait;
    let source = 'baseline';
    let modelVersion = 'baseline-v1';

    // 3. If history >= 30, try ML Service call (PRD 16.1 Step 4)
    if (recentDurations.length >= 30 && env.ML_SERVICE_URL === 'embedded') {
      try {
        const result = predictEmbedded(peopleAhead, medianServiceDuration, hourOfDay, dayOfWeek);
        predictedWaitMinutes = Math.round(result.minutes);
        source = 'model';
        modelVersion = result.version;
      } catch {
        // Retain the baseline when the optional artifact is missing or invalid.
      }
    } else if (recentDurations.length >= 30 && env.ML_SERVICE_URL) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 600); // 600ms strict timeout

        const response = await fetch(`${env.ML_SERVICE_URL}/predict`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(env.ML_SERVICE_TOKEN ? { Authorization: `Bearer ${env.ML_SERVICE_TOKEN}` } : {}),
          },
          body: JSON.stringify({
            people_ahead: peopleAhead,
            day_of_week: dayOfWeek,
            hour_of_day: hourOfDay,
            recent_median_duration: medianServiceDuration,
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          const mlData = await response.json();
          if (typeof mlData.predicted_wait_minutes === 'number') {
            predictedWaitMinutes = Math.max(0, Math.round(mlData.predicted_wait_minutes));
            source = 'model';
            modelVersion = mlData.model_version || 'que-ml-ridge-v1';
          }
        }
      } catch {
        // Graceful fallback to baseline on failure/timeout
        predictedWaitMinutes = baselineWait;
        source = 'baseline';
        modelVersion = 'baseline-v1';
      }
    }

    const formattedEstimate = this.formatWaitTime(predictedWaitMinutes);

    return {
      estimatedWaitMinutes: predictedWaitMinutes,
      formattedEstimate,
      source,
      modelVersion,
      inputFeatures: {
        peopleAhead,
        serviceId,
        dayOfWeek,
        hourOfDay,
        recentMedianDuration: medianServiceDuration,
      },
    };
  },

  /**
   * Log prediction when ticket is created
   */
  async logPrediction({
    queueEntryId,
    businessId,
    predictionData,
  }) {
    if (!queueEntryId || !businessId || !predictionData) return null;

    try {
      return await PredictionLog.create({
        queueEntryId,
        businessId,
        modelVersion: predictionData.modelVersion || 'baseline-v1',
        inputFeatures: predictionData.inputFeatures || {},
        predictedWaitMinutes: predictionData.estimatedWaitMinutes || 0,
        source: predictionData.source || 'baseline',
        predictedAt: new Date(),
      });
    } catch {
      return null;
    }
  },

  /**
   * Evaluate prediction on ticket completion (PRD 16.1 Step 7)
   */
  async recordActualWait({ queueEntryId, calledAt, joinedAt }) {
    if (!queueEntryId || !calledAt || !joinedAt) return null;

    const actualWaitMinutes = Math.max(0, Math.round((new Date(calledAt) - new Date(joinedAt)) / 60000));

    try {
      return await PredictionLog.findOneAndUpdate(
        { queueEntryId },
        {
          $set: {
            actualWaitMinutes,
            evaluatedAt: new Date(),
          },
        },
        { new: true }
      );
    } catch {
      return null;
    }
  },
};
