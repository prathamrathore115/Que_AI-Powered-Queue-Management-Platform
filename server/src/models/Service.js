import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: '',
      maxlength: 500,
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 1,
      max: 480,
      default: 30,
    },
    bufferMinutes: {
      type: Number,
      min: 0,
      max: 60,
      default: 5,
    },
    price: {
      type: Number,
      min: 0,
      default: 0,
    },
    staffIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
    isBookable: {
      type: Boolean,
      default: true,
    },
    isQueueEnabled: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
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

serviceSchema.index({ businessId: 1, isActive: 1, sortOrder: 1 });

const Service = mongoose.model('Service', serviceSchema);

export default Service;
