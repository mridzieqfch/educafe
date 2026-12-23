import React from 'react';
import { AdminShell } from './components/admin/AdminShell';
import { BaristaQueueView } from './components/barista/BaristaQueueView';
import { CustomerShell } from './components/customer/CustomerShell';
import { ToastViewport } from './components/ToastViewport';
import { CafeProvider, useCafe } from './context/CafeContext';

function RoleRouter() {
  const { role } = useCafe();

  switch (role) {
    case 'barista':
      return <BaristaQueueView />;
    case 'admin':
      return <AdminShell />;
    case 'pelanggan':
    default:
      return <CustomerShell />;
  }
}

export default function App() {
  return (
    <CafeProvider>
      <RoleRouter />
      <ToastViewport />
    </CafeProvider>
  );
}
