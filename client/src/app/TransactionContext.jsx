import React, { createContext, useContext, useState, useCallback } from 'react';

const TransactionContext = createContext(null);

export function TransactionProvider({ children }) {
  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: 'expense', // 'expense' | 'income'
    editing: null, // transaction object when editing
  });
  // Incremented whenever data changes elsewhere; pages can use it to refetch.
  const [dataVersion, setDataVersion] = useState(0);
  const bumpDataVersion = useCallback(() => setDataVersion((v) => v + 1), []);

  const openExpenseModal = () => setModalState({ isOpen: true, mode: 'expense', editing: null });
  const openIncomeModal = () => setModalState({ isOpen: true, mode: 'income', editing: null });
  const openEditModal = (tx) => {
    setModalState({
      isOpen: true,
      mode: tx.type,
      editing: tx,
    });
  };
  const closeModal = () => setModalState((prev) => ({ ...prev, isOpen: false }));

  return (
    <TransactionContext.Provider
      value={{
        isOpen: modalState.isOpen,
        mode: modalState.mode,
        editingTransaction: modalState.editing,
        openExpenseModal,
        openIncomeModal,
        openEditModal,
        closeModal,
        dataVersion,
        bumpDataVersion,
      }}
    >
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransactionModal() {
  const context = useContext(TransactionContext);
  if (!context) {
    throw new Error('useTransactionModal must be used within a TransactionProvider');
  }
  return context;
}
