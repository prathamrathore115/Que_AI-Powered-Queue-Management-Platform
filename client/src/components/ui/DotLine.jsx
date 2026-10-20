import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { User, CheckCircle2 } from 'lucide-react';

/**
 * DotLine — Que's signature queue visualization.
 *
 * Shows a horizontal row of dots representing queue positions.
 * The user's dot is highlighted in brand color.
 * When people ahead decreases, dots animate out smoothly.
 *
 * Props:
 *   totalAhead - number of people ahead in queue
 *   userPosition - position of the user (0-based from service point)
 *   maxDots - maximum dots to display (default 8)
 *   size - 'sm' | 'md' | 'lg'
 *   showServicePoint - show the service point icon
 *   animated - enable entrance/exit animations
 *   className - additional classes
 */
export function DotLine({
  totalAhead = 0,
  userPosition,
  maxDots = 8,
  size = 'md',
  showServicePoint = true,
  animated = true,
  className,
}) {
  const effectiveAhead = userPosition !== undefined ? Math.max(0, userPosition - 1) : totalAhead;
  const dotSizes = {
    sm: 'h-2.5 w-2.5',
    md: 'h-4 w-4',
    lg: 'h-6 w-6',
  };

  const gapSizes = {
    sm: 'gap-1.5',
    md: 'gap-2.5',
    lg: 'gap-3.5',
  };

  const iconSizes = {
    sm: 12,
    md: 16,
    lg: 22,
  };

  const displayCount = Math.min(effectiveAhead + 1, maxDots);
  const hasOverflow = effectiveAhead + 1 > maxDots;

  const dots = [];
  for (let i = 0; i < displayCount; i++) {
    const isUser = !hasOverflow ? i === effectiveAhead : i === displayCount - 1;
    const isAhead = !isUser;
    dots.push({ id: `dot-${i}`, isUser, isAhead, index: i });
  }

  const Dot = animated ? motion.div : 'div';

  return (
    <div className={cn('flex items-center', gapSizes[size], className)}>
      {/* Service point */}
      {showServicePoint && (
        <div className={cn(
          'flex items-center justify-center rounded-full bg-[hsl(var(--success)/0.15)] text-[hsl(var(--success))]',
          size === 'sm' && 'h-5 w-5',
          size === 'md' && 'h-8 w-8',
          size === 'lg' && 'h-11 w-11',
        )}>
          <CheckCircle2 size={iconSizes[size]} />
        </div>
      )}

      {/* Connector line */}
      {showServicePoint && (
        <div className={cn(
          'bg-[hsl(var(--border))] rounded-full',
          size === 'sm' && 'w-3 h-0.5',
          size === 'md' && 'w-5 h-0.5',
          size === 'lg' && 'w-8 h-1',
        )} />
      )}

      {/* Overflow indicator */}
      {hasOverflow && (
        <span className={cn(
          'text-[hsl(var(--foreground-subtle))] font-mono font-medium',
          size === 'sm' && 'text-[10px]',
          size === 'md' && 'text-xs',
          size === 'lg' && 'text-sm',
        )}>
          +{effectiveAhead + 1 - maxDots}
        </span>
      )}

      {/* Dots */}
      <AnimatePresence mode="popLayout">
        {dots.map(({ id, isUser, index }) => (
          <Dot
            key={id}
            layout
            initial={animated ? { scale: 0, opacity: 0 } : false}
            animate={animated ? {
              scale: 1,
              opacity: 1,
              transition: {
                type: 'spring',
                stiffness: 500,
                damping: 30,
                delay: index * 0.05,
              },
            } : false}
            exit={animated ? {
              scale: 0,
              opacity: 0,
              x: -20,
              transition: { duration: 0.2, ease: 'easeIn' },
            } : false}
            className={cn(
              'rounded-full transition-colors duration-300',
              dotSizes[size],
              isUser
                ? 'bg-[hsl(var(--primary))] shadow-[var(--shadow-glow)] ring-2 ring-[hsl(var(--primary)/0.3)] ring-offset-1 ring-offset-[hsl(var(--background))]'
                : 'bg-[hsl(var(--border-hover))]'
            )}
          />
        ))}
      </AnimatePresence>

      {/* User label */}
      {size !== 'sm' && (
        <div className={cn(
          'flex items-center gap-1 text-[hsl(var(--primary))] font-medium',
          size === 'md' && 'text-xs',
          size === 'lg' && 'text-sm',
        )}>
          <User size={iconSizes[size] - 2} />
          <span>You</span>
        </div>
      )}
    </div>
  );
}

/**
 * DotLineLoop — Animated looping version for the landing page hero.
 * Dots continuously flow from right to left, simulating queue movement.
 */
export function DotLineLoop({ className, size = 'md' }) {
  const dotSizes = {
    sm: 'h-2 w-2',
    md: 'h-3 w-3',
    lg: 'h-4 w-4',
  };

  const dots = Array.from({ length: 6 }, (_, i) => i);

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className={cn(
        'flex items-center justify-center rounded-full bg-[hsl(var(--success)/0.15)] text-[hsl(var(--success))] h-7 w-7',
      )}>
        <CheckCircle2 size={14} />
      </div>
      <div className="w-4 h-0.5 bg-[hsl(var(--border))] rounded-full" />
      {dots.map((i) => (
        <motion.div
          key={i}
          className={cn(
            'rounded-full',
            dotSizes[size],
            i === dots.length - 1
              ? 'bg-[hsl(var(--primary))]'
              : 'bg-[hsl(var(--border-hover))]'
          )}
          animate={{
            opacity: [0.4, 1, 0.4],
            scale: [0.9, 1, 0.9],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            delay: i * 0.15,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}
