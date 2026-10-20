import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[var(--radius-full)] px-2.5 py-0.5 text-xs font-semibold transition-colors duration-[var(--duration-fast)] select-none',
  {
    variants: {
      variant: {
        default: 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]',
        secondary: 'bg-[hsl(var(--secondary))] text-[hsl(var(--secondary-foreground))]',
        destructive: 'bg-[hsl(var(--destructive))] text-[hsl(var(--destructive-foreground))]',
        outline: 'border border-[hsl(var(--border))] text-[hsl(var(--foreground))]',
        success: 'bg-[hsl(var(--success)/0.12)] text-[hsl(var(--success))] border border-[hsl(var(--success)/0.2)]',
        warning: 'bg-[hsl(var(--warning)/0.12)] text-[hsl(var(--warning))] border border-[hsl(var(--warning)/0.2)]',
        info: 'bg-[hsl(var(--info)/0.12)] text-[hsl(var(--info))] border border-[hsl(var(--info)/0.2)]',
        // Queue status badges
        waiting: 'status-waiting font-semibold',
        called: 'status-called font-semibold',
        serving: 'status-serving font-semibold',
        completed: 'status-completed font-semibold',
        cancelled: 'status-cancelled font-semibold',
        noshow: 'status-noshow font-semibold',
        skipped: 'status-skipped font-semibold',
        // Special
        que: 'bg-[hsl(var(--primary)/0.12)] text-[hsl(var(--primary))] border border-[hsl(var(--primary)/0.2)] font-bold',
        demo: 'demo-badge',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function Badge({ className, variant, children, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {children}
    </span>
  );
}

export { Badge, badgeVariants };
