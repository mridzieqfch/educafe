/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AdminShell } from './components/admin/AdminShell';
import { AuthScreen } from './components/AuthScreen';
import { BaristaQueueView } from './components/barista/BaristaQueueView';
import { CustomerShell } from './components/customer/CustomerShell';
import { ToastViewport } from './components/ToastViewport';
import { CafeProvider, useCafe } from './context/CafeContext';

function RoleRouter() {
  const { currentUser } = useCafe();

  if (!currentUser) {
    return <AuthScreen />;
  }

  switch (currentUser.role) {
    case 'admin':
      return <AdminShell />;
    case 'barista':
      return <BaristaQueueView />;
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
