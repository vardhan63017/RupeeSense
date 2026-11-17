import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const settingsSchema = new mongoose.Schema(
  {
    timezone: { type: String, default: 'Asia/Kolkata' },
    notificationTime: { type: String, default: '21:00', match: /^([01]?\d|2[0-3]):([0-5]\d)$/ },
    notificationsEnabled: { type: Boolean, default: true },
    currency: { type: String, default: 'INR' },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    isVerified: { type: Boolean, default: false },
    verificationCodeHash: { type: String, default: null },
    verificationExpires: { type: Date, default: null },
    verificationAttempts: { type: Number, default: 0 },
    verificationSentAt: { type: Date, default: null },
    resetCodeHash: { type: String, default: null },
    resetExpires: { type: Date, default: null },
    resetAttempts: { type: Number, default: 0 },
    resetSentAt: { type: Date, default: null },
    welcomeEmailSentAt: { type: Date, default: null },
    settings: { type: settingsSchema, default: () => ({}) },
  },
  { timestamps: true },
);

userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

export const User = mongoose.model('User', userSchema);
