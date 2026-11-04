import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { TransactionProvider } from './app/TransactionContext';
import { SessionProvider } from './app/SessionContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <TransactionProvider>
          <AppRoutes />
        </TransactionProvider>
      </SessionProvider>
    </BrowserRouter>
  );
}
