import { z } from 'zod';

// ── Object ID Validation ──
export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

// ── Pagination & Sorting ──
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
  search: z.string().optional(),
});

// ── Date Range ──
export const dateRangeSchema = z.object({
  startDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  endDate: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
});

// ── Auth Schemas ──
export const registerSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must not exceed 128 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(100).trim(),
  phone: z.string().optional(),
  role: z.enum(['customer', 'business_owner']).default('customer'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must not exceed 128 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must not exceed 128 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

// ── Business Schemas ──
export const businessCategories = [
  'clinic',
  'salon_barber',
  'restaurant',
  'automotive',
  'government_university',
  'customer_service',
  'retail',
  'other',
];

export const operatingHoursDaySchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6), // 0 = Sunday
  open: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Format HH:mm'),
  close: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Format HH:mm'),
  isClosed: z.boolean().default(false),
});

export const createBusinessSchema = z.object({
  name: z.string().min(2, 'Business name is required').max(120).trim(),
  slug: z.string().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be URL-safe (lowercase letters, numbers, hyphens)'),
  category: z.enum(businessCategories),
  description: z.string().max(1000).optional(),
  phone: z.string().min(5, 'Valid phone number required').max(30),
  email: z.string().email('Invalid business email').toLowerCase().trim().optional(),
  contactEmail: z.string().email('Invalid business email').toLowerCase().trim().optional(),
  address: z.object({
    street: z.string().min(1, 'Street address is required'),
    city: z.string().min(1, 'City is required'),
    state: z.string().optional(),
    zipCode: z.string().optional(),
    country: z.string().default('US'),
  }),
  timeZone: z.string().default('America/New_York'),
  coordinates: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }).optional(),
});

// ── Queue Schemas ──
export const queueStatuses = ['open', 'paused', 'closed'];

export const createQueueSchema = z.object({
  businessId: objectIdSchema,
  name: z.string().min(2, 'Queue name is required').max(100).trim(),
  description: z.string().max(500).optional(),
  serviceId: objectIdSchema.optional(),
  capacity: z.number().int().min(0).default(0), // 0 = unlimited
  maxPartySize: z.number().int().min(1).max(50).default(10),
  isVirtualAllowed: z.boolean().default(true),
  isWalkInAllowed: z.boolean().default(true),
  averageServiceMinutes: z.number().int().min(1).max(480).default(15),
});

export const queueEntryStatuses = [
  'waiting',
  'called',
  'serving',
  'completed',
  'cancelled',
  'skipped',
  'no_show',
];

export const joinQueueSchema = z.object({
  queueId: objectIdSchema,
  customerName: z.string().min(1, 'Name is required').max(100).trim(),
  customerPhone: z.string().min(7, 'Phone number is required').max(30).optional(),
  partySize: z.number().int().min(1).max(20).default(1),
  serviceId: objectIdSchema.optional(),
  notes: z.string().max(500).optional(),
});

// ── Appointment Schemas ──
export const appointmentStatuses = [
  'confirmed',
  'checked_in',
  'completed',
  'cancelled',
  'no_show',
];

export const slotHoldSchema = z.object({
  businessId: objectIdSchema,
  serviceId: objectIdSchema,
  staffId: objectIdSchema.optional(),
  startTime: z.string().datetime({ offset: true }),
  endTime: z.string().datetime({ offset: true }),
});

export const bookAppointmentSchema = z.object({
  holdId: z.string().min(1, 'Hold ID is required'),
  customerName: z.string().min(1, 'Name is required').max(100).trim(),
  customerEmail: z.string().email('Valid email is required').toLowerCase().trim(),
  customerPhone: z.string().min(7, 'Phone is required').max(30),
  notes: z.string().max(500).optional(),
});

// ── Service Schemas ──
export const createServiceSchema = z.object({
  businessId: objectIdSchema,
  name: z.string().min(2, 'Service name is required').max(100).trim(),
  description: z.string().max(500).optional(),
  durationMinutes: z.number().int().min(5).max(480).default(30),
  price: z.number().min(0).optional(),
  bufferMinutes: z.number().int().min(0).max(60).default(5),
  isActive: z.boolean().default(true),
});
