import React, { createContext, useContext, useState } from 'react';

const TransactionContext = createContext(null);

export function TransactionProvider({ children }) {
  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: 'expense', // 'expense' | 'income'
  });

  const openExpenseModal = () => setModalState({ isOpen: true, mode: 'expense' });
  const openIncomeModal = () => setModalState({ isOpen: true, mode: 'income' });
  const closeModal = () => setModalState((prev) => ({ ...prev, isOpen: false }));

  return (
    <TransactionContext.Provider
      value={{
        isOpen: modalState.isOpen,
        mode: modalState.mode,
        openExpenseModal,
        openIncomeModal,
        closeModal,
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
