import { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import * as LabelPrimitive from '@radix-ui/react-label';

const Label = forwardRef(({ className, required, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(
      'text-sm font-medium leading-none text-[hsl(var(--foreground))] peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
      className
    )}
    {...props}
  >
    {props.children}
    {required && <span className="text-[hsl(var(--destructive))] ml-0.5">*</span>}
  </LabelPrimitive.Root>
));
Label.displayName = 'Label';

export { Label };
