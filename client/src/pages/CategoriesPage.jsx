import React, { useState } from 'react';
import {
  Tags,
  PlusCircle,
  Bus,
  Utensils,
  Coffee,
  BookOpen,
  Zap,
  ShoppingBag,
  Layers,
  Archive,
  Edit2,
  Check,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import PrimaryButton from '../components/ui/PrimaryButton';
import SecondaryButton from '../components/ui/SecondaryButton';
import EmptyState from '../components/ui/EmptyState';

export default function CategoriesPage() {
  const [viewMode, setViewMode] = useState('fixture'); // 'fixture' | 'empty'
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#0F5132');
  const [feedback, setFeedback] = useState('');

  const starterCategories = [
    {
      id: 'cat_1',
      name: 'Transport',
      subcategories: 'bus, metro, fuel, cab',
      color: '#0F5132',
      icon: Bus,
      transactionCount: 1,
      totalSpent: 80,
      isArchived: false,
    },
    {
      id: 'cat_2',
      name: 'Food',
      subcategories: 'breakfast, lunch, dinner',
      color: '#16A34A',
      icon: Utensils,
      transactionCount: 1,
      totalSpent: 60,
      isArchived: false,
    },
    {
      id: 'cat_3',
      name: 'Snacks',
      subcategories: 'tea, coffee, snacks',
      color: '#EA580C',
      icon: Coffee,
      transactionCount: 1,
      totalSpent: 20,
      isArchived: false,
    },
    {
      id: 'cat_4',
      name: 'Education',
      subcategories: 'books, courses, fees',
      color: '#2563EB',
      icon: BookOpen,
      transactionCount: 0,
      totalSpent: 0,
      isArchived: false,
    },
    {
      id: 'cat_5',
      name: 'Bills',
      subcategories: 'mobile, internet, electricity',
      color: '#7C3AED',
      icon: Zap,
      transactionCount: 0,
      totalSpent: 0,
      isArchived: false,
    },
    {
      id: 'cat_6',
      name: 'Personal',
      subcategories: 'shopping, grooming, other',
      color: '#DB2777',
      icon: ShoppingBag,
      transactionCount: 0,
      totalSpent: 0,
      isArchived: false,
    },
  ];

  const handleAddCategorySubmit = (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setFeedback(`Category "${newCatName.trim()}" created (preview mode).`);
    setTimeout(() => {
      setIsAddModalOpen(false);
      setNewCatName('');
      setFeedback('');
    }, 1200);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expense Categories"
        subtitle="Organise your spending with starter and custom financial categories"
        actions={
          <>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'fixture' ? 'empty' : 'fixture')}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-medium transition-colors flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <span>Preview: {viewMode === 'fixture' ? 'Starter Categories' : 'Empty State'}</span>
            </button>
            <PrimaryButton
              icon={PlusCircle}
              onClick={() => setIsAddModalOpen(true)}
            >
              Add Category
            </PrimaryButton>
          </>
        }
      />

      {viewMode === 'empty' ? (
        <EmptyState
          icon={Tags}
          title="No categories configured"
          description="Categories group your expense entries. You can seed standard starter categories or create custom ones."
          actionLabel="Seed Starter Categories"
          onAction={() => setViewMode('fixture')}
          secondaryActionLabel="Add Custom Category"
          onSecondaryAction={() => setIsAddModalOpen(true)}
        />
      ) : (
        /* Categories Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {starterCategories.map((cat) => {
            const Icon = cat.icon;
            return (
              <div
                key={cat.id}
                className="bg-white rounded-card p-5 border border-slate-200/90 shadow-subtle hover:shadow-card transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm"
                      style={{ backgroundColor: cat.color }}
                    >
                      <Icon className="w-5 h-5 stroke-[2]" />
                    </div>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {cat.transactionCount} entries
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 tracking-tight">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                    {cat.subcategories}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                      Spent this month
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      ₹{cat.totalSpent.toFixed(2)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Edit category"
                      onClick={() => alert(`Edit category "${cat.name}" (Stage 3)`)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Archive category (never deletes historical transactions)"
                      onClick={() => alert(`Archive category "${cat.name}" (Stage 3)`)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Category Modal (Frontend Preview) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-card-lg border border-slate-200 shadow-elevated w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">Create New Category</h3>
            <form onSubmit={handleAddCategorySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Healthcare, Fitness"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/20 text-sm text-slate-900 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Theme Colour
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={newCatColor}
                    onChange={(e) => setNewCatColor(e.target.value)}
                    className="w-9 h-9 rounded-lg border border-slate-200 cursor-pointer p-0.5"
                  />
                  <span className="text-xs font-mono text-slate-500">{newCatColor}</span>
                </div>
              </div>

              {feedback && (
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>{feedback}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <SecondaryButton onClick={() => setIsAddModalOpen(false)}>
                  Cancel
                </SecondaryButton>
                <PrimaryButton type="submit">
                  Save Category
                </PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
