import { describe, it, expect, vi, beforeEach } from 'vitest';
import { waitEstimatorService } from '../../src/services/estimation/wait-estimator.service.js';
import QueueEntry from '../../src/models/QueueEntry.js';
import PredictionLog from '../../src/models/PredictionLog.js';

describe('Wait Time Estimator & ML Fallback (Milestone 8 / PRED)', () => {
  const businessId = '507f1f77bcf86cd7994390aa';
  const queueId = '507f1f77bcf86cd7994390c1';

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('PRED-1: formats wait time for UI presentation according to PRD 16.4 rules', () => {
    // Under 10 minutes: nearest minute
    expect(waitEstimatorService.formatWaitTime(0)).toBe('0 min');
    expect(waitEstimatorService.formatWaitTime(1)).toBe('about 1 min');
    expect(waitEstimatorService.formatWaitTime(4.2)).toBe('about 4 min');
    expect(waitEstimatorService.formatWaitTime(8.8)).toBe('about 9 min');

    // 10 minutes or above: rounded to nearest 5 minutes
    expect(waitEstimatorService.formatWaitTime(11)).toBe('about 10 min');
    expect(waitEstimatorService.formatWaitTime(13)).toBe('about 15 min');
    expect(waitEstimatorService.formatWaitTime(23)).toBe('about 25 min');
    expect(waitEstimatorService.formatWaitTime(47)).toBe('about 45 min');
  });

  it('PRED-2: computes baseline estimate when business has insufficient history (< 30 completed entries)', async () => {
    // Return only 5 historical records
    const mockHistory = [
      { servedAt: new Date('2026-10-20T10:00:00Z'), completedAt: new Date('2026-10-20T10:15:00Z') }, // 15m
      { servedAt: new Date('2026-10-20T10:30:00Z'), completedAt: new Date('2026-10-20T10:45:00Z') }, // 15m
    ];

    vi.spyOn(QueueEntry, 'find').mockImplementation(() => ({
      select: () => ({
        limit: () => ({
          lean: async () => mockHistory,
        }),
      }),
    }));

    const result = await waitEstimatorService.estimateWaitTime({
      queueId,
      businessId,
      peopleAhead: 3,
      queueAverageServiceMinutes: 15,
    });

    expect(result.source).toBe('baseline');
    expect(result.modelVersion).toBe('baseline-v1');
    expect(result.estimatedWaitMinutes).toBe(45); // 3 * 15m
    expect(result.formattedEstimate).toBe('about 45 min');
  });

  it('PRED-3: falls back gracefully to baseline when ML service call fails or times out', async () => {
    // 35 records (> 30 threshold)
    const mockHistory = Array.from({ length: 35 }, () => ({
      servedAt: new Date('2026-10-20T10:00:00Z'),
      completedAt: new Date('2026-10-20T10:15:00Z'),
    }));

    vi.spyOn(QueueEntry, 'find').mockImplementation(() => ({
      select: () => ({
        limit: () => ({
          lean: async () => mockHistory,
        }),
      }),
    }));

    // Mock global fetch to simulate network error
    const originalFetch = global.fetch;
    global.fetch = vi.fn().mockRejectedValue(new Error('ML Service Offline / Timeout'));

    const result = await waitEstimatorService.estimateWaitTime({
      queueId,
      businessId,
      peopleAhead: 2,
      queueAverageServiceMinutes: 15,
    });

    expect(result.source).toBe('baseline');
    expect(result.estimatedWaitMinutes).toBe(30); // 2 * 15m
    expect(result.formattedEstimate).toBe('about 30 min');

    global.fetch = originalFetch;
  });

  it('PRED-4: evaluates actual wait and updates PredictionLog on ticket completion', async () => {
    const queueEntryId = '507f1f77bcf86cd7994390e1';
    const joinedAt = new Date('2026-10-20T10:00:00Z');
    const calledAt = new Date('2026-10-20T10:18:00Z'); // 18 min wait

    let updatedLog = null;
    vi.spyOn(PredictionLog, 'findOneAndUpdate').mockImplementation(async (filter, update) => {
      updatedLog = {
        queueEntryId: filter.queueEntryId,
        actualWaitMinutes: update.$set.actualWaitMinutes,
        evaluatedAt: update.$set.evaluatedAt,
      };
      return updatedLog;
    });

    await waitEstimatorService.recordActualWait({
      queueEntryId,
      calledAt,
      joinedAt,
    });

    expect(updatedLog).toBeDefined();
    expect(updatedLog.actualWaitMinutes).toBe(18);
    expect(updatedLog.evaluatedAt).toBeInstanceOf(Date);
  });
});
