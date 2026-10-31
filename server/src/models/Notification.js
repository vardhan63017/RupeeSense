import mongoose from 'mongoose';
const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true, enum: ['daily_summary', 'info', 'alert'], default: 'daily_summary' },
    title: { type: String, required: true, maxlength: 120 },
    body: { type: String, required: true, maxlength: 1000 },
    refDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, type: 1, refDate: 1 }, { unique: true, sparse: true });

export default mongoose.model('Notification', notificationSchema);
