import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Building2, Clock, Scissors, CheckCircle2, ArrowRight, ArrowLeft,
  Sparkles, Check, Plus, Trash2, MapPin
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import api from '@/lib/api';

const STEPS = [
  { id: 1, title: 'Basics', icon: Building2 },
  { id: 2, title: 'Hours', icon: Clock },
  { id: 3, title: 'Services', icon: Scissors },
  { id: 4, title: 'Review', icon: CheckCircle2 },
];

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function BusinessOnboardingPage() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // ── Step 1: Basics ──
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('clinic');
  const [description, setDescription] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [timezone, setTimezone] = useState('America/New_York');

  // Auto-generate slug from name
  const handleNameChange = (val) => {
    setName(val);
    const autoSlug = val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-');
    setSlug(autoSlug);
  };

  // ── Step 2: Hours ──
  const [openingHours, setOpeningHours] = useState([
    { dayOfWeek: 0, open: '09:00', close: '17:00', isClosed: true }, // Sun
    { dayOfWeek: 1, open: '09:00', close: '17:00', isClosed: false }, // Mon
    { dayOfWeek: 2, open: '09:00', close: '17:00', isClosed: false }, // Tue
    { dayOfWeek: 3, open: '09:00', close: '17:00', isClosed: false }, // Wed
    { dayOfWeek: 4, open: '09:00', close: '17:00', isClosed: false }, // Thu
    { dayOfWeek: 5, open: '09:00', close: '17:00', isClosed: false }, // Fri
    { dayOfWeek: 6, open: '10:00', close: '16:00', isClosed: false }, // Sat
  ]);

  const updateDayHour = (dayIdx, field, val) => {
    setOpeningHours((prev) =>
      prev.map((item, idx) => (idx === dayIdx ? { ...item, [field]: val } : item))
    );
  };

  // ── Step 3: Initial Services ──
  const [services, setServices] = useState([
    { name: 'General Consultation', durationMinutes: 20, bufferMinutes: 5, price: 50 },
  ]);

  const addServiceRow = () => {
    setServices((prev) => [
      ...prev,
      { name: '', durationMinutes: 30, bufferMinutes: 5, price: 0 },
    ]);
  };

  const removeServiceRow = (idx) => {
    if (services.length > 1) {
      setServices((prev) => prev.filter((_, i) => i !== idx));
    }
  };

  const updateServiceRow = (idx, field, val) => {
    setServices((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    );
  };

  // ── Step 4: Submission ──
  const handleComplete = async () => {
    setError('');
    setIsSubmitting(true);

    try {
      // 1. Create Business
      const response = await api.post('/businesses', {
        name,
        slug,
        category,
        description,
        contactEmail,
        phone,
        address: {
          street,
          city,
          state,
          zipCode,
          country: 'US',
        },
        timezone,
        openingHours,
      });

      const newBusiness = response.data?.business;
      const businessId = newBusiness?.id || newBusiness?._id;

      // 2. Create initial services if defined
      if (businessId && services.length > 0) {
        for (const s of services) {
          if (s.name.trim()) {
            await api.post(`/businesses/${businessId}/services`, {
              name: s.name.trim(),
              durationMinutes: Number(s.durationMinutes) || 30,
              bufferMinutes: Number(s.bufferMinutes) || 5,
              price: Number(s.price) || 0,
            });
          }
        }
      }

      navigate(`/biz/${businessId}`);
    } catch (err) {
      setError(err.message || 'Failed to complete business registration');
      setIsSubmitting(false);
    }
  };

  const canGoNextFromStep1 = name.trim() && slug.trim() && contactEmail.trim() && phone.trim() && street.trim() && city.trim();

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] text-[hsl(var(--foreground))] flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-[hsl(var(--border))] bg-[hsl(var(--card)/0.8)] backdrop-blur-xl px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/biz" className="text-xs text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] flex items-center gap-1">
            <ArrowLeft size={14} /> Back to Portal
          </Link>
          <div className="h-4 w-px bg-[hsl(var(--border))]" />
          <span className="font-extrabold text-base tracking-tight">Business Setup Wizard</span>
        </div>
        <ThemeToggle />
      </header>

      {/* Stepper Header */}
      <div className="max-w-4xl w-full mx-auto px-4 pt-8 pb-4">
        <div className="grid grid-cols-4 gap-2">
          {STEPS.map((step) => {
            const isCompleted = currentStep > step.id;
            const isCurrent = currentStep === step.id;

            return (
              <div key={step.id} className="space-y-2">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    isCompleted || isCurrent ? 'bg-[hsl(var(--primary))]' : 'bg-[hsl(var(--muted))]'
                  }`}
                />
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <div
                    className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] ${
                      isCompleted
                        ? 'bg-[hsl(var(--primary))] text-white'
                        : isCurrent
                        ? 'bg-[hsl(var(--primary)/0.2)] text-[hsl(var(--primary))]'
                        : 'bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]'
                    }`}
                  >
                    {isCompleted ? <Check size={10} /> : step.id}
                  </div>
                  <span className={isCurrent ? 'text-[hsl(var(--foreground))]' : 'text-[hsl(var(--muted-foreground))]'}>
                    {step.title}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Wizard Form Body */}
      <main className="max-w-2xl w-full mx-auto px-4 py-6 flex-1 flex flex-col justify-between">
        <div className="rounded-[var(--radius-3xl)] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 sm:p-10 shadow-[var(--shadow-xl)] space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-[hsl(var(--destructive)/0.1)] border border-[hsl(var(--destructive)/0.3)] text-[hsl(var(--destructive))] text-xs">
              {error}
            </div>
          )}

          {/* ── STEP 1: BASICS ── */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Business Essentials</h2>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  Tell us about your organization and location.
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="biz-name">Business Name</Label>
                  <Input
                    id="biz-name"
                    placeholder="e.g. Apex Dental & Aesthetics"
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="biz-slug">Public URL Handle (Slug)</Label>
                  <div className="flex items-center gap-1 text-xs text-[hsl(var(--muted-foreground))]">
                    <span>que.local/b/</span>
                    <Input
                      id="biz-slug"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                      className="font-mono text-xs"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="biz-description">Short Description</Label>
                  <Input
                    id="biz-description"
                    placeholder="Brief description of your business and services..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="biz-category">Category</Label>
                    <select
                      id="biz-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full h-10 px-3 rounded-[var(--radius-md)] border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-sm outline-none focus:ring-2 focus:ring-[hsl(var(--ring))]"
                    >
                      <option value="clinic">Clinic & Healthcare</option>
                      <option value="salon_barber">Salon & Barbershop</option>
                      <option value="restaurant">Restaurant & Food</option>
                      <option value="automotive">Automotive Services</option>
                      <option value="government_university">Government & Education</option>
                      <option value="customer_service">Customer Service Center</option>
                      <option value="retail">Retail Store</option>
                      <option value="other">Other Service Business</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="biz-timezone">Timezone</Label>
                    <select
                      id="biz-timezone"
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="w-full h-10 px-3 rounded-[var(--radius-md)] border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-sm outline-none focus:ring-2 focus:ring-[hsl(var(--ring))]"
                    >
                      <option value="America/New_York">Eastern Time (US)</option>
                      <option value="America/Chicago">Central Time (US)</option>
                      <option value="America/Denver">Mountain Time (US)</option>
                      <option value="America/Los_Angeles">Pacific Time (US)</option>
                      <option value="Europe/London">London (UK)</option>
                      <option value="UTC">UTC</option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="biz-email">Contact Email</Label>
                    <Input
                      id="biz-email"
                      type="email"
                      placeholder="hello@apexdental.com"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="biz-phone">Phone Number</Label>
                    <Input
                      id="biz-phone"
                      type="tel"
                      placeholder="+1 (555) 234-5678"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="biz-street">Street Address</Label>
                  <Input
                    id="biz-street"
                    placeholder="124 Commonwealth Ave"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="biz-city">City</Label>
                    <Input
                      id="biz-city"
                      placeholder="Boston"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="biz-state">State</Label>
                    <Input
                      id="biz-state"
                      placeholder="MA"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="biz-zip">Zip Code</Label>
                    <Input
                      id="biz-zip"
                      placeholder="02116"
                      value={zipCode}
                      onChange={(e) => setZipCode(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 2: HOURS ── */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Weekly Operating Hours</h2>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                  Define when queues are open and appointments can be scheduled.
                </p>
              </div>

              <div className="space-y-2.5 divide-y divide-[hsl(var(--border))]">
                {openingHours.map((hour, idx) => (
                  <div key={idx} className="flex items-center justify-between pt-2.5 gap-4">
                    <span className="w-24 text-xs font-semibold">{DAYS[hour.dayOfWeek]}</span>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id={`closed-${idx}`}
                        checked={hour.isClosed}
                        onChange={(e) => updateDayHour(idx, 'isClosed', e.target.checked)}
                        className="rounded border-[hsl(var(--border))] text-[hsl(var(--primary))]"
                      />
                      <label htmlFor={`closed-${idx}`} className="text-xs text-[hsl(var(--muted-foreground))] cursor-pointer">
                        Closed
                      </label>
                    </div>

                    {!hour.isClosed ? (
                      <div className="flex items-center gap-2">
                        <Input
                          type="time"
                          value={hour.open}
                          onChange={(e) => updateDayHour(idx, 'open', e.target.value)}
                          className="h-8 text-xs w-28"
                        />
                        <span className="text-xs text-[hsl(var(--muted-foreground))]">to</span>
                        <Input
                          type="time"
                          value={hour.close}
                          onChange={(e) => updateDayHour(idx, 'close', e.target.value)}
                          className="h-8 text-xs w-28"
                        />
                      </div>
                    ) : (
                      <span className="text-xs font-mono text-[hsl(var(--foreground-subtle))] w-60 text-center">
                        Closed All Day
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── STEP 3: INITIAL SERVICES ── */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">Initial Services</h2>
                  <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
                    Add at least one service offered at this location.
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={addServiceRow} className="gap-1.5 text-xs">
                  <Plus size={14} /> Add Service
                </Button>
              </div>

              <div className="space-y-3">
                {services.map((service, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted)/0.3)] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <Input
                        placeholder="Service name (e.g. Consultation, Haircut)"
                        value={service.name}
                        onChange={(e) => updateServiceRow(idx, 'name', e.target.value)}
                        className="font-medium text-sm"
                        required
                      />
                      {services.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeServiceRow(idx)}
                          className="text-[hsl(var(--foreground-subtle))] hover:text-[hsl(var(--destructive))] p-1"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label className="text-[10px]">Duration (min)</Label>
                        <Input
                          type="number"
                          min="1"
                          max="480"
                          value={service.durationMinutes}
                          onChange={(e) => updateServiceRow(idx, 'durationMinutes', e.target.value)}
                          className="h-8 text-xs"
                        />
                      </div>
                      <div>
                        <Label className="text-[10px]">Buffer (min)</Label>
                        <Input
                          type="number"
                          min="0"
                          max="60"
                          value={service.bufferMinutes}
                          onChange={(e) => updateServiceRow(idx, 'bufferMinutes', e.target.value)}
                          className="h-8 text-xs"
                        />
                      </div>
                      <div>
                        <Label className="text-[10px]">Price ($)</Label>
                        <Input
                          type="number"
                          min="0"
                          value={service.price}
                          onChange={(e) => updateServiceRow(idx, 'price', e.target.value)}
                          className="h-8 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── STEP 4: REVIEW & LAUNCH ── */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))]">
                  <Sparkles size={28} />
                </div>
                <h2 className="text-2xl font-bold tracking-tight">Review & Launch</h2>
                <p className="text-xs text-[hsl(var(--muted-foreground))] max-w-sm mx-auto">
                  You are all set to activate your Que management console.
                </p>
              </div>

              <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--muted)/0.3)] p-5 space-y-3 text-sm">
                <div className="flex justify-between items-center border-b border-[hsl(var(--border))] pb-2">
                  <span className="font-semibold">{name}</span>
                  <span className="text-xs uppercase font-mono text-[hsl(var(--primary))] font-bold">{category}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))]">
                  <MapPin size={14} />
                  <span>{street}, {city}, {state} {zipCode}</span>
                </div>
                <div className="text-xs text-[hsl(var(--muted-foreground))]">
                  Public profile: <strong className="text-[hsl(var(--foreground))]">que.local/b/{slug}</strong>
                </div>
                <div className="text-xs text-[hsl(var(--muted-foreground))]">
                  Services configured: <strong className="text-[hsl(var(--foreground))]">{services.filter(s => s.name.trim()).length} service(s)</strong>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="pt-4 border-t border-[hsl(var(--border))] flex items-center justify-between">
            {currentStep > 1 ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentStep((prev) => prev - 1)}
                className="gap-1.5"
              >
                <ArrowLeft size={14} /> Back
              </Button>
            ) : (
              <div />
            )}

            {currentStep < 4 ? (
              <Button
                size="sm"
                onClick={() => setCurrentStep((prev) => prev + 1)}
                disabled={currentStep === 1 && !canGoNextFromStep1}
                className="gap-1.5"
              >
                Next <ArrowRight size={14} />
              </Button>
            ) : (
              <Button
                size="lg"
                onClick={handleComplete}
                loading={isSubmitting}
                className="gap-2 font-bold"
              >
                Launch Business Portal <Sparkles size={16} />
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
