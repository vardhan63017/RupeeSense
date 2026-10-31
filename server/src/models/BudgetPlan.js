import mongoose from 'mongoose';
import { BUDGET_MODES } from '../config/constants.js';

const budgetPlanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mode: { type: String, enum: BUDGET_MODES, default: 'simple' },
    monthlyIncomePaise: { type: Number, required: true, min: 1 },
    fixedCommitmentsPaise: { type: Number, default: 0, min: 0 },
    plannedSavingsPaise: { type: Number, default: 0, min: 0 },
    cycleStartDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    cycleDays: { type: Number, required: true, min: 1, max: 366 },
    isActive: { type: Boolean, default: true },
    timezone: { type: String, default: 'Asia/Kolkata' },
  },
  { timestamps: true },
);

budgetPlanSchema.index({ userId: 1, isActive: 1 });

export const BudgetPlan = mongoose.model('BudgetPlan', budgetPlanSchema);
