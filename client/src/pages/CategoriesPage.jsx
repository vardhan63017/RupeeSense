import React, { useEffect, useState } from 'react';
import { Tags, PlusCircle, Archive, Edit2, Check, AlertCircle } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import PrimaryButton from '../components/ui/PrimaryButton';
import SecondaryButton from '../components/ui/SecondaryButton';
import EmptyState from '../components/ui/EmptyState';
import LoadingSkeleton from '../components/ui/LoadingSkeleton';
import ErrorState from '../components/ui/ErrorState';
import { api, ApiRequestError } from '../lib/api';
import { useTransactionModal } from '../app/TransactionContext';
import { rupees } from '../lib/money';

export default function CategoriesPage() {
  const { bumpDataVersion, dataVersion } = useTransactionModal();
  const [showArchived, setShowArchived] = useState(false);
  const [categories, setCategories] = useState([]);
  const [spending, setSpending] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#6A00F4');
  const [modalError, setModalError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([
      api.get(`/categories?includeArchived=${showArchived}`),
      api.get('/dashboard/summary').catch(() => null),
    ])
      .then(([cats, summary]) => {
        setCategories(cats.categories || []);
        if (summary?.breakdown?.items) {
          setSpending(Object.fromEntries(summary.breakdown.items.map((i) => [i.categoryId, { totalPaise: i.totalPaise, share: i.share }])));
        }
      })
      .catch((err) => setError(err instanceof ApiRequestError ? err.message : 'Failed to load categories'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [showArchived, dataVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  const openAdd = () => {
    setEditTarget(null);
    setNewCatName('');
    setNewCatColor('#6A00F4');
    setModalError('');
    setIsAddModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditTarget(cat);
    setNewCatName(cat.name);
    setNewCatColor(cat.color);
    setModalError('');
    setIsAddModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setBusy(true);
    setModalError('');
    try {
      if (editTarget) {
        await api.patch(`/categories/${editTarget.id}`, { name: newCatName.trim(), color: newCatColor });
      } else {
        await api.post('/categories', { name: newCatName.trim(), color: newCatColor });
      }
      setIsAddModalOpen(false);
      bumpDataVersion();
    } catch (err) {
      setModalError(err instanceof ApiRequestError ? err.message : 'Could not save the category');
    } finally {
      setBusy(false);
    }
  };

  const handleArchive = async (cat) => {
    setBusy(true);
    try {
      await api.post(`/categories/${cat.id}/archive`);
      bumpDataVersion();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not archive category');
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async (cat) => {
    setBusy(true);
    try {
      await api.patch(`/categories/${cat.id}`, { isArchived: false });
      bumpDataVersion();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not restore category');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expense Categories"
        subtitle="Organise your spending with financial categories — archived categories keep their history"
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowArchived(!showArchived)}
              className={`text-xs px-2.5 py-1.5 rounded-lg border font-medium transition-colors flex items-center gap-1.5 ${
                showArchived
                  ? 'bg-[#6A00F4] text-white border-violet-500'
                  : 'border-slate-200 bg-surface hover:bg-slate-50 text-slate-700'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>{showArchived ? 'Hiding active only' : 'Show archived'}</span>
            </button>
            <PrimaryButton icon={PlusCircle} onClick={openAdd}>
              Add Category
            </PrimaryButton>
          </>
        }
      />

      {error && <ErrorState title="Something went wrong" description={error} onRetry={load} />}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="card" />
        </div>
      ) : categories.length === 0 ? (
        <EmptyState
          icon={Tags}
          title={showArchived ? 'No categories yet' : 'No active categories'}
          description="Categories group your expense entries. The six starter categories (Transport, Food, Snacks, Education, Bills, Personal) are created automatically with your account."
          actionLabel="Add Custom Category"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => {
            const stats = spending[cat.id] || { totalPaise: 0, share: 0 };
            return (
              <div
                key={cat.id}
                className={`bg-surface rounded-card p-5 border shadow-subtle hover:shadow-card transition-all duration-200 flex flex-col justify-between ${
                  cat.isArchived ? 'border-slate-200 opacity-75' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-xs" style={{ backgroundColor: cat.color }}>
                      <Tags className="w-5 h-5 stroke-[2]" />
                    </div>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                        cat.isArchived ? 'bg-slate-200 text-slate-500' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {cat.isArchived ? 'Archived' : `${stats.share}% of cycle`}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 tracking-tight">{cat.name}</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {cat.isArchived ? 'Not available for new expenses. Past records keep this category.' : 'Available for new expenses.'}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-200/70 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-slate-500 block">
                      {cat.isArchived ? 'Spent (cycle)' : 'Spent this cycle'}
                    </span>
                    <span className="text-sm font-bold text-slate-900">{rupees(stats.totalPaise)}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Edit category"
                      onClick={() => openEdit(cat)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {cat.isArchived ? (
                      <button
                        type="button"
                        title="Restore category"
                        onClick={() => handleRestore(cat)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#6A00F4] hover:bg-violet-500/10 transition-colors text-[11px] font-semibold"
                      >
                        Restore
                      </button>
                    ) : (
                      <button
                        type="button"
                        title="Archive category (never deletes historical transactions)"
                        onClick={() => handleArchive(cat)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Category Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface rounded-card-lg border border-slate-200 shadow-elevated w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">{editTarget ? 'Edit Category' : 'Create New Category'}</h3>
            <form onSubmit={handleSave} className="space-y-4" noValidate>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Healthcare, Fitness"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-sm text-slate-900 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Theme Colour</label>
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

              {modalError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-500" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200/70">
                <SecondaryButton onClick={() => setIsAddModalOpen(false)}>Cancel</SecondaryButton>
                <PrimaryButton type="submit" disabled={busy || !newCatName.trim()}>
                  {busy ? 'Saving…' : editTarget ? 'Save Changes' : 'Save Category'}
                </PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
