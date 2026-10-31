import mongoose from 'mongoose';
import { Category } from '../models/Category.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';

function serialize(cat) {
  return {
    id: cat._id,
    name: cat.name,
    color: cat.color,
    icon: cat.icon || null,
    isArchived: cat.isArchived,
    createdAt: cat.createdAt,
    updatedAt: cat.updatedAt,
  };
}

export const list = asyncHandler(async (req, res) => {
  const filter = { userId: req.user.id };
  if (req.query.includeArchived !== 'true') filter.isArchived = false;
  const categories = await Category.find(filter).sort({ name: 1 });
  res.json({ success: true, data: { categories: categories.map(serialize) } });
});

export const create = asyncHandler(async (req, res) => {
  const name = (req.body?.name || '').trim();
  if (!name || name.length > 40) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Category name is required (max 40 characters)');
  }
  let color = req.body?.color;
  if (color !== undefined && !/^#[0-9a-fA-F]{6}$/.test(color)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'color must be a hex value like #16A34A');
  }
  const exists = await Category.findOne({ userId: req.user.id, nameLower: name.toLowerCase() });
  if (exists) {
    throw new ApiError(409, 'DUPLICATE', `Category "${exists.name}" already exists`);
  }
  const category = await Category.create({ userId: req.user.id, name, color });
  res.status(201).json({ success: true, data: { category: serialize(category) } });
});

export const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'INVALID_ID', 'Invalid category id');
  const category = await Category.findById(id);
  if (!category || String(category.userId) !== String(req.user.id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Category not found');
  }
  if (req.body?.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name || name.length > 40) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Category name is required (max 40 characters)');
    }
    const clash = await Category.findOne({
      userId: req.user.id,
      nameLower: name.toLowerCase(),
      _id: { $ne: category.id },
    });
    if (clash) throw new ApiError(409, 'DUPLICATE', `Category "${clash.name}" already exists`);
    category.name = name;
    category.nameLower = name.toLowerCase();
  }
  if (req.body?.color !== undefined) {
    if (!/^#[0-9a-fA-F]{6}$/.test(req.body.color)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'color must be a hex value like #16A34A');
    }
    category.color = req.body.color;
  }
  if (req.body?.isArchived !== undefined) {
    if (typeof req.body.isArchived !== 'boolean') {
      throw new ApiError(400, 'VALIDATION_ERROR', 'isArchived must be true or false');
    }
    category.isArchived = req.body.isArchived;
  }
  await category.save();
  res.json({ success: true, data: { category: serialize(category) } });
});

export const archive = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'INVALID_ID', 'Invalid category id');
  const category = await Category.findById(id);
  if (!category || String(category.userId) !== String(req.user.id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Category not found');
  }
  category.isArchived = true;
  await category.save();
  res.json({ success: true, data: { category: serialize(category) } });
});
