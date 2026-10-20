import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

const STATUS_CONFIG = {
  waiting: {
    label: 'Waiting',
    className: 'status-waiting',
  },
  called: {
    label: 'Called',
    className: 'status-called',
  },
  serving: {
    label: 'Serving',
    className: 'status-serving',
  },
  completed: {
    label: 'Completed',
    className: 'status-completed',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'status-cancelled',
  },
  no_show: {
    label: 'No-show',
    className: 'status-noshow',
  },
  skipped: {
    label: 'Skipped',
    className: 'status-skipped',
  },
  // Queue statuses
  open: {
    label: 'Open',
    className: 'status-completed',
  },
  paused: {
    label: 'Paused',
    className: 'status-called',
  },
  closed: {
    label: 'Closed',
    className: 'status-cancelled',
  },
  draft: {
    label: 'Draft',
    className: 'status-cancelled',
  },
  // Business statuses
  pending: {
    label: 'Pending',
    className: 'status-called',
  },
  active: {
    label: 'Active',
    className: 'status-completed',
  },
  suspended: {
    label: 'Suspended',
    className: 'status-noshow',
  },
  // Appointment statuses
  confirmed: {
    label: 'Confirmed',
    className: 'status-serving',
  },
  checked_in: {
    label: 'Checked In',
    className: 'status-called',
  },
};

/**
 * StatusPill — Animated status indicator that morphs color on change.
 *
 * Props:
 *   status - One of the status keys above
 *   label - Override the default label
 *   pulse - Add pulse animation (for 'called' state)
 *   size - 'sm' | 'md' (default 'md')
 */
export function StatusPill({ status, label, pulse, size = 'md', className }) {
  const config = STATUS_CONFIG[status] || {
    label: status,
    className: 'status-cancelled',
  };

  return (
    <motion.span
      layout
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={cn(
        'inline-flex items-center gap-1 rounded-[var(--radius-full)] font-semibold select-none',
        size === 'sm' && 'px-2 py-0.5 text-[10px]',
        size === 'md' && 'px-2.5 py-1 text-xs',
        config.className,
        pulse && 'animate-pulse',
        className
      )}
    >
      <span className={cn(
        'rounded-full',
        size === 'sm' ? 'h-1.5 w-1.5' : 'h-2 w-2',
        'bg-current opacity-80'
      )} />
      {label || config.label}
    </motion.span>
  );
}

export { STATUS_CONFIG };
