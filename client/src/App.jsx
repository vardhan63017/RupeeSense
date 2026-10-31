import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { TransactionProvider } from './app/TransactionContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <TransactionProvider>
        <AppRoutes />
      </TransactionProvider>
    </BrowserRouter>
  );
}
