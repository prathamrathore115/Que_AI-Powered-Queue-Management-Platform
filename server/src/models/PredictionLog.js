import mongoose from 'mongoose';

const predictionLogSchema = new mongoose.Schema(
  {
    queueEntryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QueueEntry',
      required: true,
      index: true,
    },
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    modelVersion: {
      type: String,
      default: 'baseline-v1',
    },
    inputFeatures: {
      peopleAhead: { type: Number, default: 0 },
      serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', default: null },
      dayOfWeek: { type: Number, default: 0 },
      hourOfDay: { type: Number, default: 0 },
      recentMedianDuration: { type: Number, default: 15 },
    },
    predictedWaitMinutes: {
      type: Number,
      required: true,
      min: 0,
    },
    actualWaitMinutes: {
      type: Number,
      default: null,
      min: 0,
    },
    source: {
      type: String,
      enum: ['model', 'baseline'],
      default: 'baseline',
    },
    predictedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    evaluatedAt: {
      type: Date,
      default: null,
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

// Compound index for querying prediction history and accuracy by business
predictionLogSchema.index({ businessId: 1, evaluatedAt: 1, predictedAt: -1 });

const PredictionLog = mongoose.model('PredictionLog', predictionLogSchema);

export default PredictionLog;
