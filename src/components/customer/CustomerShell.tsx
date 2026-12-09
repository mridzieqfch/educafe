import React, { useState } from 'react';
import { Coffee } from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import { calculateCartItemCount } from '../../domain/cafeLogic';
import { RoleMenuButton } from '../RoleMenuButton';
import { CustomerCartView } from './CustomerCartView';
import { CustomerMenuView } from './CustomerMenuView';
import { CustomerOrderStatusView } from './CustomerOrderStatusView';

type CustomerPage = 'menu' | 'cart' | 'status';

export function CustomerShell() {
  const { state, currentUser, activeCustomerOrderId, cart } = useCafe();
  const [page, setPage] = useState<CustomerPage>('menu');
  const itemCount = calculateCartItemCount(cart);
  const email = currentUser?.email.toLowerCase();
  const customerActiveCount = state.orders.filter(
    (o) =>
      o.status !== 'Selesai' &&
      o.status !== 'Dibatalkan' &&
      ((email && o.customerEmail.toLowerCase() === email) ||
        o.id === activeCustomerOrderId ||
        o.id === 'order-a')
  ).length;

  return (
    <div className="min-h-screen bg-[#F5F8F6] text-[#12211B]">
      {/* Clean 3-Zone Top Bar (Friendly Green Theme) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E2EAE5]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Title */}
          <button
            type="button"
            onClick={() => setPage('menu')}
            className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#12211B] whitespace-nowrap shrink-0 focus-ring-green rounded-lg"
          >
            <span className="w-8 h-8 rounded-lg bg-[#0F6B54] text-white flex items-center justify-center shrink-0">
              <Coffee className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>EduCafe ITPLN</span>
          </button>

          {/* Zone 2: Concise Single-Line Nav Links */}
          <nav
            aria-label="Navigasi pelanggan"
            className="hidden md:flex items-center gap-7 text-sm font-semibold"
          >
            <button
              type="button"
              onClick={() => setPage('menu')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-ring-green ${
                page === 'menu'
                  ? 'border-[#0F6B54] text-[#0F6B54]'
                  : 'border-transparent text-[#52665E] hover:text-[#12211B]'
              }`}
            >
              Menu
            </button>
            <button
              type="button"
              onClick={() => setPage('cart')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 tabular-nums focus-ring-green ${
                page === 'cart'
                  ? 'border-[#0F6B54] text-[#0F6B54]'
                  : 'border-transparent text-[#52665E] hover:text-[#12211B]'
              }`}
            >
              Keranjang{itemCount > 0 ? ` (${itemCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setPage('status')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 tabular-nums focus-ring-green ${
                page === 'status'
                  ? 'border-[#0F6B54] text-[#0F6B54]'
                  : 'border-transparent text-[#52665E] hover:text-[#12211B]'
              }`}
            >
              Status pesanan{customerActiveCount > 0 ? ` (${customerActiveCount})` : ''}
            </button>
          </nav>

          {/* Zone 3: Account / Role Menu */}
          <RoleMenuButton variant="pelanggan" />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        {page === 'menu' && (
          <CustomerMenuView
            onOpenCart={() => setPage('cart')}
            onOpenStatus={() => setPage('status')}
          />
        )}
        {page === 'cart' && (
          <CustomerCartView
            onBack={() => setPage('menu')}
            onOrderConfirmed={() => setPage('status')}
          />
        )}
        {page === 'status' && (
          <CustomerOrderStatusView onBack={() => setPage('menu')} />
        )}
      </main>
    </div>
  );
}
