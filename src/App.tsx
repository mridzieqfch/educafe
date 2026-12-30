import React, { useEffect, useState } from 'react';
import { AdminShell } from './components/admin/AdminShell';
import { BaristaQueueView } from './components/barista/BaristaQueueView';
import { CustomerShell } from './components/customer/CustomerShell';
import { StaffLoginScreen } from './components/StaffLoginScreen';
import { ToastViewport } from './components/ToastViewport';
import { CafeProvider, useCafe } from './context/CafeContext';
import type { StaffRole } from './domain/types';

type RouteTarget =
  | { kind: 'customer' }
  | { kind: 'staff'; requiredRole?: StaffRole };

function parseHashRoute(hash: string): RouteTarget {
  const clean = hash.replace(/^#\/?/, '').toLowerCase().split('?')[0];
  if (clean === 'staff') return { kind: 'staff' };
  if (clean === 'barista') return { kind: 'staff', requiredRole: 'barista' };
  if (clean === 'admin') return { kind: 'staff', requiredRole: 'admin' };
  return { kind: 'customer' };
}

function AppRouter() {
  const { staffRole } = useCafe();
  const [route, setRoute] = useState<RouteTarget>(() =>
    typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : { kind: 'customer' }
  );

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Public customer storefront — strictly isolated, zero access to Staff/Barista/Admin
  if (route.kind === 'customer') {
    return <CustomerShell />;
  }

  // Protected Staff Portal (#/staff, #/barista, #/admin)
  if (!staffRole || (route.requiredRole && staffRole !== route.requiredRole)) {
    return <StaffLoginScreen requiredRole={route.requiredRole} />;
  }

  if (staffRole === 'admin') {
    return <AdminShell />;
  }

  return <BaristaQueueView />;
}

export default function App() {
  return (
    <CafeProvider>
      <AppRouter />
      <ToastViewport />
    </CafeProvider>
  );
}
