import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, Home } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[hsl(var(--background))] p-4 gradient-mesh text-[hsl(var(--foreground))]">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="text-center space-y-6 max-w-md w-full p-8 rounded-[var(--radius-3xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card)/0.8)] backdrop-blur-xl shadow-[var(--shadow-xl)]"
      >
        <div className="relative flex justify-center">
          <span className="text-8xl font-black text-[hsl(var(--primary)/0.2)] tracking-tighter select-none">
            404
          </span>
          <div className="absolute inset-0 flex items-center justify-center font-bold text-xl text-[hsl(var(--foreground))]">
            Page Not Found
          </div>
        </div>

        <p className="text-sm text-[hsl(var(--muted-foreground))]">
          The queue, ticket, or page you are looking for has been moved or doesn't exist.
        </p>

        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
          <Button
            variant="outline"
            onClick={() => window.history.back()}
            className="gap-2"
          >
            <ArrowLeft size={16} /> Go Back
          </Button>
          <Link to="/">
            <Button className="w-full sm:w-auto gap-2">
              <Home size={16} /> Return Home
            </Button>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
