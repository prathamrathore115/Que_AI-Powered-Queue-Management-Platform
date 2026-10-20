import { describe, it, expect } from 'vitest';
import { cn } from './utils.js';

describe('cn utility', () => {
  it('combines simple class names', () => {
    expect(cn('btn', 'btn-primary')).toBe('btn btn-primary');
  });

  it('handles conditional class names properly', () => {
    const isHidden = false;
    const isVisible = true;
    expect(cn('btn', isHidden && 'hidden', isVisible && 'visible')).toBe('btn visible');
  });

  it('resolves conflicting tailwind classes with last-one-wins', () => {
    expect(cn('p-4', 'p-6')).toBe('p-6');
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500');
  });

  it('handles undefined and null inputs gracefully', () => {
    expect(cn('base', undefined, null, 'extra')).toBe('base extra');
  });
});
