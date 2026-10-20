import mongoose from 'mongoose';

const openingHourSchema = new mongoose.Schema(
  {
    dayOfWeek: {
      type: Number,
      required: true,
      min: 0,
      max: 6, // 0 = Sunday, 1 = Monday, ...
    },
    open: {
      type: String,
      default: '09:00',
    },
    close: {
      type: String,
      default: '17:00',
    },
    isClosed: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const holidayDateSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true, // YYYY-MM-DD
    },
    reason: {
      type: String,
      default: 'Holiday',
    },
  },
  { _id: false }
);

const businessSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    category: {
      type: String,
      enum: [
        'clinic',
        'salon_barber',
        'restaurant',
        'automotive',
        'government_university',
        'customer_service',
        'retail',
        'other',
      ],
      required: true,
      index: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    contactEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, default: '' },
      zipCode: { type: String, default: '' },
      country: { type: String, default: 'US' },
    },
    coordinates: {
      lat: { type: Number, default: 0 },
      lng: { type: Number, default: 0 },
    },
    timezone: {
      type: String,
      default: 'America/New_York',
    },
    openingHours: {
      type: [openingHourSchema],
      default: () => [
        { dayOfWeek: 0, open: '09:00', close: '17:00', isClosed: true }, // Sun
        { dayOfWeek: 1, open: '09:00', close: '17:00', isClosed: false }, // Mon
        { dayOfWeek: 2, open: '09:00', close: '17:00', isClosed: false }, // Tue
        { dayOfWeek: 3, open: '09:00', close: '17:00', isClosed: false }, // Wed
        { dayOfWeek: 4, open: '09:00', close: '17:00', isClosed: false }, // Thu
        { dayOfWeek: 5, open: '09:00', close: '17:00', isClosed: false }, // Fri
        { dayOfWeek: 6, open: '10:00', close: '16:00', isClosed: false }, // Sat
      ],
    },
    holidayDates: {
      type: [holidayDateSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['pending', 'active', 'suspended', 'closed'],
      default: 'active',
      index: true,
    },
    settings: {
      defaultQueueCapacity: { type: Number, default: 0 }, // 0 = unlimited
      gracePeriodMinutes: { type: Number, default: 5 },
      allowGuestJoin: { type: Boolean, default: false },
      autoNoShow: { type: Boolean, default: false },
    },
    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Business = mongoose.model('Business', businessSchema);

export default Business;
