import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import MobileDrawer from './MobileDrawer';
import Topbar from './Topbar';
import TransactionModal from '../../features/transactions/TransactionModal';
import { useTransactionModal } from '../../app/TransactionContext';

export default function AppShell() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { isOpen, mode, closeModal, openExpenseModal, openIncomeModal } = useTransactionModal();

  const handleOpenTransaction = (selectedMode) => {
    if (selectedMode === 'income') {
      openIncomeModal();
    } else {
      openExpenseModal();
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-surface-subtle text-slate-900 font-sans selection:bg-violet-500/20">
      {/* Desktop Sidebar (persistent on large screens) */}
      <div className="hidden lg:flex shrink-0">
        <Sidebar />
      </div>

      {/* Mobile Navigation Drawer */}
      <MobileDrawer
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Topbar */}
        <Topbar
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onOpenTransactionModal={handleOpenTransaction}
        />

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 min-w-0">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Reusable Transaction Modal */}
      <TransactionModal
        isOpen={isOpen}
        onClose={closeModal}
        initialType={mode}
      />
    </div>
  );
}
