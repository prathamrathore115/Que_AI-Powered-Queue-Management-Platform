import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import api from '@/lib/api';

export default function VerifyEmailPage() {
  const { token } = useParams();
  const [status, setStatus] = useState('verifying'); // 'verifying' | 'success' | 'error'
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function verify() {
      try {
        await api.post('/auth/verify-email', { token });
        if (isMounted) setStatus('success');
      } catch (err) {
        if (isMounted) {
          setStatus('error');
          setErrorMessage(err.message || 'Invalid or expired email verification link');
        }
      }
    }

    if (token) {
      verify();
    } else {
      setStatus('error');
      setErrorMessage('Missing verification token');
    }

    return () => {
      isMounted = false;
    };
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[hsl(var(--background))] p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full text-center space-y-6 rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-8 shadow-[var(--shadow-xl)]"
      >
        {status === 'verifying' && (
          <div className="space-y-4">
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-[hsl(var(--primary))]" />
            <h2 className="text-xl font-bold">Verifying your email...</h2>
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              Please wait while we confirm your email address.
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[hsl(var(--success)/0.15)] text-[hsl(var(--success))]">
              <CheckCircle2 size={36} />
            </div>
            <h2 className="text-2xl font-bold">Email Verified!</h2>
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              Your Que account is now active and ready. You can now join queues, book appointments, or configure your business.
            </p>
            <div className="pt-2">
              <Link to="/login">
                <Button className="w-full" size="lg">
                  Sign In to Your Account
                </Button>
              </Link>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[hsl(var(--destructive)/0.15)] text-[hsl(var(--destructive))]">
              <AlertCircle size={36} />
            </div>
            <h2 className="text-2xl font-bold">Verification Failed</h2>
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              {errorMessage}
            </p>
            <div className="pt-2 space-y-2">
              <Link to="/login">
                <Button variant="outline" className="w-full">
                  Go to Login
                </Button>
              </Link>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
