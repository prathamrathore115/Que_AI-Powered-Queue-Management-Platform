import { describe, it, expect } from 'vitest';
import { STATUS_CONFIG } from './StatusPill.jsx';

describe('STATUS_CONFIG', () => {
  it('defines labels and styling classes for all queue entry statuses', () => {
    const requiredStatuses = [
      'waiting',
      'called',
      'serving',
      'completed',
      'cancelled',
      'no_show',
      'skipped',
    ];

    for (const status of requiredStatuses) {
      expect(STATUS_CONFIG[status]).toBeDefined();
      expect(STATUS_CONFIG[status].label).toBeTruthy();
      expect(STATUS_CONFIG[status].className).toMatch(/status-/);
    }
  });

  it('defines labels and styling for queue state transitions', () => {
    expect(STATUS_CONFIG.open.label).toBe('Open');
    expect(STATUS_CONFIG.paused.label).toBe('Paused');
    expect(STATUS_CONFIG.closed.label).toBe('Closed');
  });

  it('provides sensible human-readable labels', () => {
    expect(STATUS_CONFIG.no_show.label).toBe('No-show');
    expect(STATUS_CONFIG.waiting.label).toBe('Waiting');
  });
});
