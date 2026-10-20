import mongoose from 'mongoose';

const verificationTokenSchema = new mongoose.Schema(
  {
    purpose: {
      type: String,
      enum: ['verify_email', 'reset_password', 'invitation'],
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // Auto-clean via MongoDB TTL index
    },
    usedAt: {
      type: Date,
      default: null,
    },
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      default: null,
    },
    role: {
      type: String,
      default: null,
    },
    permissions: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const VerificationToken = mongoose.model('VerificationToken', verificationTokenSchema);

export default VerificationToken;
