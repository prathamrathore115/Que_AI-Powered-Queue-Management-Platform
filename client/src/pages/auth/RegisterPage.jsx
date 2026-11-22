import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, User, Eye, EyeOff, Check, X, CheckCircle2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuthStore } from '@/stores/authStore';

export default function RegisterPage() {
  const register = useAuthStore((state) => state.register);

  const [role, setRole] = useState('customer');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);

  // Live password validation checks
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const strengthScore = [hasMinLength, hasUppercase, hasNumber, password.length >= 12].filter(Boolean).length;
  const strengthColors = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-emerald-500'];
  const strengthLabels = ['Too weak', 'Fair', 'Good', 'Strong'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!hasMinLength || !hasUppercase || !hasNumber) {
      setError('Please ensure your password satisfies all security criteria');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (!agreeTerms) {
      setError('You must agree to the Terms of Service to create an account');
      return;
    }

    setIsSubmitting(true);
    const result = await register({
      fullName,
      email,
      password,
      role,
    });
    setIsSubmitting(false);

    if (result.success) {
      setIsRegistered(true);
    } else {
      setError(result.error);
    }
  };

  if (isRegistered) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[hsl(var(--background))] p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full text-center space-y-6 rounded-[var(--radius-2xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-8 shadow-[var(--shadow-xl)]"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[hsl(var(--success)/0.15)] text-[hsl(var(--success))]">
            <CheckCircle2 size={36} />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold">Verification email sent!</h2>
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              We have sent an activation link to <strong className="text-[hsl(var(--foreground))]">{email}</strong>.
              Please click the link in your email to activate your account.
            </p>
          </div>

          <div className="p-4 rounded-[var(--radius-lg)] bg-[hsl(var(--muted))] border border-[hsl(var(--border))] text-xs text-left space-y-2">
            <p className="font-semibold text-[hsl(var(--foreground))]">Local Development Quick-Access:</p>
            <p className="text-[hsl(var(--muted-foreground))]">
              Emails are sent via the local dev transport and captured in the Dev Mailbox.
            </p>
            <Link
              to="/dev/mailbox"
              className="inline-flex items-center gap-1.5 font-medium text-[hsl(var(--primary))] hover:underline"
            >
              Go to Dev Mailbox <ArrowRight size={14} />
            </Link>
          </div>

          <div className="pt-2">
            <Link to="/login">
              <Button variant="outline" className="w-full">
                Return to Login
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[hsl(var(--background))]">
      {/* ── Left Branding Panel (Desktop) ── */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-[hsl(var(--que-brand-dark))] via-[hsl(var(--que-brand))] to-[hsl(var(--palette-rose))] p-12 text-white flex-col justify-between">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-white via-transparent to-transparent pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center font-bold text-xl text-white shadow-lg">
              Q
            </div>
            <span className="text-2xl font-bold tracking-tight">Que</span>
          </Link>
          <ThemeToggle />
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
              Join Que today.
            </h1>
            <p className="mt-4 text-white/80 text-lg">
              {role === 'customer'
                ? 'Discover local businesses, reserve your spot virtually, and arrive right on time.'
                : 'Orchestrate walk-ins, appointments, queues, and staff with real-time analytics.'}
            </p>
          </motion.div>

          <div className="rounded-2xl bg-white/10 backdrop-blur-md p-6 border border-white/20 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-white/20 flex items-center justify-center font-bold text-white">
                ✓
              </div>
              <div>
                <h4 className="font-semibold text-sm">Real-time Wait Estimation</h4>
                <p className="text-xs text-white/70">Calculated from true service records & baseline estimators.</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-white/20 flex items-center justify-center font-bold text-white">
                ✓
              </div>
              <div>
                <h4 className="font-semibold text-sm">Double-Booking Guard</h4>
                <p className="text-xs text-white/70">Concurrency-safe slot holds and atomic ticket allocation.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-white/60">
          © {new Date().getFullYear()} Que Platform. Designed for modern service commerce.
        </div>
      </div>

      {/* ── Right Form Panel ── */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-12 lg:p-16 overflow-y-auto">
        <div className="flex items-center justify-between lg:hidden mb-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[hsl(var(--primary))] flex items-center justify-center font-bold text-white">
              Q
            </div>
            <span className="text-xl font-bold">Que</span>
          </Link>
          <ThemeToggle />
        </div>

        <div className="max-w-md w-full mx-auto my-auto space-y-6">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">Create an account</h2>
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              Get started in seconds. No credit card required.
            </p>
          </div>

          {/* Account Type Toggle */}
          <div className="grid grid-cols-2 p-1 rounded-[var(--radius-xl)] bg-[hsl(var(--muted))] border border-[hsl(var(--border))]">
            <button
              type="button"
              onClick={() => setRole('customer')}
              className={`py-2 px-3 text-xs font-semibold rounded-[var(--radius-lg)] transition-all ${
                role === 'customer'
                  ? 'bg-[hsl(var(--card))] text-[hsl(var(--foreground))] shadow-sm'
                  : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]'
              }`}
            >
              Customer
            </button>
            <button
              type="button"
              onClick={() => setRole('business_owner')}
              className={`py-2 px-3 text-xs font-semibold rounded-[var(--radius-lg)] transition-all ${
                role === 'business_owner'
                  ? 'bg-[hsl(var(--card))] text-[hsl(var(--foreground))] shadow-sm'
                  : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]'
              }`}
            >
              Business Owner
            </button>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-[var(--radius-lg)] bg-[hsl(var(--destructive)/0.1)] border border-[hsl(var(--destructive)/0.3)] text-[hsl(var(--destructive))] text-sm"
            >
              {error}
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--foreground-subtle))]" />
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Jane Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--foreground-subtle))]" />
                <Input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--foreground-subtle))]" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[hsl(var(--foreground-subtle))] hover:text-[hsl(var(--foreground))]"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Password Strength Indicator */}
              {password.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[hsl(var(--muted-foreground))]">Strength:</span>
                    <span className="font-semibold text-[hsl(var(--foreground))]">
                      {strengthLabels[strengthScore - 1] || 'Too weak'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 h-1.5">
                    {Array.from({ length: 4 }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`rounded-full transition-colors ${
                          idx < strengthScore ? strengthColors[strengthScore - 1] : 'bg-[hsl(var(--border))]'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-xs text-[hsl(var(--muted-foreground))] pt-1">
                    <span className={`flex items-center gap-1 ${hasMinLength ? 'text-emerald-500 font-medium' : ''}`}>
                      {hasMinLength ? <Check size={12} /> : <X size={12} />} 8+ characters
                    </span>
                    <span className={`flex items-center gap-1 ${hasUppercase ? 'text-emerald-500 font-medium' : ''}`}>
                      {hasUppercase ? <Check size={12} /> : <X size={12} />} Uppercase letter
                    </span>
                    <span className={`flex items-center gap-1 ${hasNumber ? 'text-emerald-500 font-medium' : ''}`}>
                      {hasNumber ? <Check size={12} /> : <X size={12} />} Number
                    </span>
                    <span className={`flex items-center gap-1 ${passwordsMatch ? 'text-emerald-500 font-medium' : ''}`}>
                      {passwordsMatch ? <Check size={12} /> : <X size={12} />} Passwords match
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--foreground-subtle))]" />
                <Input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div className="flex items-start gap-2 pt-1 text-sm">
              <input
                id="terms"
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-1 rounded border-[hsl(var(--border))] text-[hsl(var(--primary))] focus:ring-[hsl(var(--ring))]"
                required
              />
              <label htmlFor="terms" className="text-xs text-[hsl(var(--muted-foreground))] leading-normal cursor-pointer">
                I agree to the <Link to="/terms" className="text-[hsl(var(--primary))] hover:underline">Terms of Service</Link> and <Link to="/privacy" className="text-[hsl(var(--primary))] hover:underline">Privacy Policy</Link>.
              </label>
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              loading={isSubmitting}
            >
              Create {role === 'customer' ? 'Customer' : 'Business'} Account
            </Button>
          </form>

          <div className="text-center text-sm text-[hsl(var(--muted-foreground))]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[hsl(var(--primary))] hover:underline">
              Sign in
            </Link>
          </div>
        </div>

        <div className="text-center text-xs text-[hsl(var(--foreground-subtle))] mt-6">
          Que protects your data with end-to-end encryption and zero external tracking.
        </div>
      </div>
    </div>
  );
}
