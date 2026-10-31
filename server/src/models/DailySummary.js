import mongoose from 'mongoose';

const dailySummarySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    timezone: { type: String, default: 'Asia/Kolkata' },
    mode: { type: String, enum: ['simple', 'smart'], default: 'simple' },
    allowancePaise: { type: Number, required: true, min: 0 },
    spentPaise: { type: Number, required: true, min: 0 },
    // positive = unspent allowance; negative = overspent amount
    variancePaise: { type: Number, required: true },
    plannedCumulativePaise: { type: Number, required: true, min: 0 },
    actualCumulativePaise: { type: Number, required: true, min: 0 },
    cumulativeVariancePaise: { type: Number, required: true },
    status: { type: String, enum: ['within_budget', 'on_track', 'exceeded', 'no_plan'], default: 'no_plan' },
    message: { type: String, required: true },
  },
  { timestamps: true },
);

// Guarantees one summary per user per day (duplicate prevention).
dailySummarySchema.index({ userId: 1, date: 1 }, { unique: true });

export const DailySummary = mongoose.model('DailySummary', dailySummarySchema);
