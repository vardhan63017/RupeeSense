import mongoose from 'mongoose';
import { DEFAULT_CATEGORY_COLORS } from '../config/constants.js';

const categorySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    color: {
      type: String,
      default: '#0F5132',
      match: /^#[0-9a-fA-F]{6}$/,
    },
    icon: { type: String, trim: true, maxlength: 40 },
    isArchived: { type: Boolean, default: false },
    nameLower: { type: String, index: true },
  },
  { timestamps: true },
);

categorySchema.index({ userId: 1, nameLower: 1 }, { unique: true });

categorySchema.pre('validate', function setColorAndLowerName(next) {
  if (this.isNew && !this.color) {
    this.color = DEFAULT_CATEGORY_COLORS[this.name] || '#0F5132';
  }
  if (this.name) this.nameLower = this.name.toLowerCase();
  next();
});

export const Category = mongoose.model('Category', categorySchema);

export const DEFAULT_CATEGORIES = ['Transport', 'Food', 'Snacks', 'Education', 'Bills', 'Personal'];

export async function seedDefaultCategories(userId) {
  const docs = DEFAULT_CATEGORIES.map((name) => ({
    userId,
    name,
    color: DEFAULT_CATEGORY_COLORS[name],
  }));
  await Category.insertMany(docs, { ordered: false }).catch(() => {});
}
