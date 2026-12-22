import mongoose from 'mongoose';
import crypto from 'crypto';

const appointmentSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      index: true,
    },
    staffMemberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      maxlength: 100,
    },
    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      maxlength: 100,
    },
    customerPhone: {
      type: String,
      trim: true,
      default: '',
      maxlength: 30,
    },
    scheduledStartTime: {
      type: Date,
      required: true,
      index: true,
    },
    scheduledEndTime: {
      type: Date,
      required: true,
      index: true,
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 1,
    },
    bufferMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'checked_in', 'in_service', 'completed', 'cancelled', 'no_show'],
      default: 'confirmed',
      index: true,
    },
    confirmationCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      index: true,
      default: () => 'APT-' + crypto.randomBytes(16).toString('hex').toUpperCase(),
    },
    cancellationReason: {
      type: String,
      default: '',
      maxlength: 500,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    checkedInAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    queueEntryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QueueEntry',
      default: null,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    reminderSentAt: {
      type: Date,
      default: null,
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

// Reject concurrent confirmations for the same staff and start, including unassigned slots.
appointmentSchema.index({ businessId: 1, staffMemberId: 1, scheduledStartTime: 1 }, {
  unique: true,
  partialFilterExpression: { status: { $in: ['pending', 'confirmed', 'checked_in', 'in_service'] } },
});

// Compound index for fast conflict checking on staff or business
appointmentSchema.index({ businessId: 1, scheduledStartTime: 1, scheduledEndTime: 1, status: 1 });
appointmentSchema.index({ staffMemberId: 1, scheduledStartTime: 1, scheduledEndTime: 1, status: 1 });

const Appointment = mongoose.model('Appointment', appointmentSchema);

export default Appointment;
