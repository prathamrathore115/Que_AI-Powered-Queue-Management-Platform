import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

const Input = forwardRef(({ className, type = 'text', error, icon: Icon, ...props }, ref) => {
  return (
    <div className="relative">
      {Icon && (
        <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--foreground-subtle))] pointer-events-none" />
      )}
      <input
        type={type}
        className={cn(
          'flex h-10 w-full rounded-[var(--radius-md)] border bg-[hsl(var(--background))] px-3 py-2 text-sm transition-all duration-[var(--duration-fast)]',
          'border-[hsl(var(--input))]',
          'placeholder:text-[hsl(var(--foreground-subtle))]',
          'focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))] focus:ring-offset-1 focus:ring-offset-[hsl(var(--background))] focus:border-[hsl(var(--input-focus))]',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'file:border-0 file:bg-transparent file:text-sm file:font-medium',
          error && 'border-[hsl(var(--destructive))] focus:ring-[hsl(var(--destructive))]',
          Icon && 'pl-10',
          className
        )}
        ref={ref}
        {...props}
      />
    </div>
  );
});
Input.displayName = 'Input';

export { Input };
