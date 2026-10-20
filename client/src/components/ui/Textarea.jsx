import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

const Textarea = forwardRef(({ className, error, ...props }, ref) => (
  <textarea
    className={cn(
      'flex min-h-[80px] w-full rounded-[var(--radius-md)] border bg-[hsl(var(--background))] px-3 py-2 text-sm transition-all duration-[var(--duration-fast)]',
      'border-[hsl(var(--input))]',
      'placeholder:text-[hsl(var(--foreground-subtle))]',
      'focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))] focus:ring-offset-1 focus:ring-offset-[hsl(var(--background))] focus:border-[hsl(var(--input-focus))]',
      'disabled:cursor-not-allowed disabled:opacity-50',
      'resize-y',
      error && 'border-[hsl(var(--destructive))] focus:ring-[hsl(var(--destructive))]',
      className
    )}
    ref={ref}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export { Textarea };
