import { cn } from '@/lib/utils';

function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn('skeleton', className)}
      {...props}
    />
  );
}

function SkeletonText({ lines = 3, className }) {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn(
            'h-4',
            i === lines - 1 ? 'w-3/4' : 'w-full'
          )}
        />
      ))}
    </div>
  );
}

function SkeletonCard({ className }) {
  return (
    <div className={cn('rounded-[var(--radius-xl)] border border-[hsl(var(--border))] p-6 space-y-4', className)}>
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="space-y-2 flex-1">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <SkeletonText lines={2} />
      <div className="flex gap-2">
        <Skeleton className="h-8 w-20 rounded-[var(--radius-md)]" />
        <Skeleton className="h-8 w-20 rounded-[var(--radius-md)]" />
      </div>
    </div>
  );
}

const DEFAULT_CHART_BAR_HEIGHTS = [45, 75, 55, 90, 60, 85, 40];

function SkeletonChart({ className }) {
  return (
    <div className={cn('rounded-[var(--radius-xl)] border border-[hsl(var(--border))] p-6 space-y-4', className)}>
      <Skeleton className="h-5 w-1/4" />
      <div className="flex items-end gap-2 h-32">
        {DEFAULT_CHART_BAR_HEIGHTS.map((height, i) => (
          <Skeleton
            key={i}
            className="flex-1 rounded-t-[var(--radius-sm)]"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    </div>
  );
}

export { Skeleton, SkeletonText, SkeletonCard, SkeletonChart };
