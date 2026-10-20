import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false, // Never return passwordHash in queries by default
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    globalRole: {
      type: String,
      enum: ['customer', 'business_owner', 'admin'],
      default: 'customer',
      index: true,
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    notificationPreferences: {
      email: { type: Boolean, default: true },
      inApp: { type: Boolean, default: true },
      sms: { type: Boolean, default: false },
      whenCalled: { type: Boolean, default: true },
      statusChanges: { type: Boolean, default: true },
      reminders: { type: Boolean, default: true },
    },
    timezone: {
      type: String,
      default: 'UTC',
    },
    uiPrefs: {
      theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
      reduceMotion: { type: Boolean, default: false },
      sound: { type: Boolean, default: false },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

// Method to verify password
userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  obj.id = obj._id.toString();
  delete obj._id;
  delete obj.__v;
  delete obj.passwordHash;
  return obj;
};

const User = mongoose.model('User', userSchema);

export default User;
