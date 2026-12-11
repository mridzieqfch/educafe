import React, { useMemo, useState } from 'react';
import { BellRing, Coffee, PauseCircle } from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import { calculateCartItemCount, canPickUpEarlyNow } from '../../domain/cafeLogic';
import { DEFAULT_CUSTOMER_ORDER_ID } from '../../domain/seedData';
import { RoleMenuButton } from '../RoleMenuButton';
import { CustomerCartView } from './CustomerCartView';
import { CustomerMenuView } from './CustomerMenuView';
import { CustomerOrderStatusView } from './CustomerOrderStatusView';

type CustomerPage = 'menu' | 'cart' | 'status';

export function CustomerShell() {
  const {
    state,
    serverTime,
    currentUser,
    activeCustomerOrderId,
    setActiveCustomerOrderId,
    cart,
  } = useCafe();
  const [page, setPage] = useState<CustomerPage>('menu');
  const itemCount = calculateCartItemCount(cart);
  const email = currentUser?.email.toLowerCase();

  const customerOrders = useMemo(() => {
    return state.orders.filter(
      (o) =>
        (email && o.customerEmail.toLowerCase() === email) ||
        o.id === activeCustomerOrderId ||
        o.id === DEFAULT_CUSTOMER_ORDER_ID
    );
  }, [state.orders, email, activeCustomerOrderId]);

  const customerActiveCount = useMemo(
    () =>
      customerOrders.filter(
        (o) => o.status !== 'Selesai' && o.status !== 'Dibatalkan'
      ).length,
    [customerOrders]
  );

  const readyCustomerOrders = useMemo(
    () => customerOrders.filter((o) => o.status === 'Siap diambil'),
    [customerOrders]
  );

  const primaryReadyOrder = readyCustomerOrders[0] ?? null;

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
              className={`relative py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 tabular-nums focus-ring-green inline-flex items-center gap-1.5 ${
                page === 'status'
                  ? 'border-[#0F6B54] text-[#0F6B54]'
                  : 'border-transparent text-[#52665E] hover:text-[#12211B]'
              }`}
            >
              <span>
                Pesanan saya{customerActiveCount > 0 ? ` (${customerActiveCount})` : ''}
              </span>
              {readyCustomerOrders.length > 0 && (
                <span
                  aria-label="Ada pesanan siap diambil"
                  className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse"
                />
              )}
            </button>
          </nav>

          {/* Zone 3: Account / Role Menu */}
          <RoleMenuButton variant="pelanggan" />
        </div>
      </header>

      {/* Store Temporarily Closed Banner */}
      {!state.storeStatus.isOpen && (
        <div
          role="status"
          className="bg-[#FEF3C7] border-b border-[#FCD34D] text-[#78350F]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
            <PauseCircle className="w-4 h-4 shrink-0 text-[#B45309]" aria-hidden="true" />
            <span>
              Pemesanan online dijeda sementara: {state.storeStatus.closedMessage}
            </span>
          </div>
        </div>
      )}

      {/* In-web Ready Notification Banner when browsing Menu or Cart */}
      {primaryReadyOrder && page !== 'status' && (
        <div
          role="status"
          aria-live="polite"
          className="bg-[#0B5643] text-white border-b border-[#094737]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <BellRing className="w-4 h-4 text-[#A7F3D0]" aria-hidden="true" />
              </span>
              <div className="min-w-0 text-sm">
                <p className="font-bold leading-snug">
                  Pesanan No.{' '}
                  <span className="font-mono px-1.5 py-0.5 rounded bg-white text-[#0B5643] tabular-nums">
                    {primaryReadyOrder.code}
                  </span>{' '}
                  sudah siap diambil!
                  {readyCustomerOrders.length > 1 && (
                    <span className="ml-1.5 text-xs font-medium text-[#D1FAE5]">
                      (+{readyCustomerOrders.length - 1} lainnya)
                    </span>
                  )}
                </p>
                <p className="text-xs text-[#D1FAE5] mt-0.5">
                  {canPickUpEarlyNow(primaryReadyOrder, serverTime.minutes)
                    ? `Siap lebih awal dari slot ${primaryReadyOrder.slotTime} — boleh langsung diambil sekarang (PIN ${primaryReadyOrder.pickupPin}).`
                    : `Tunjukkan Nomor Order ${primaryReadyOrder.code} · PIN ${primaryReadyOrder.pickupPin} di counter EduCafe.`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveCustomerOrderId(primaryReadyOrder.id);
                setPage('status');
              }}
              className="h-9 px-4 rounded-xl bg-white hover:bg-[#ECFDF5] text-[#0B5643] text-xs font-bold whitespace-nowrap shrink-0 transition-colors focus-ring-green"
            >
              Lihat tiket pickup
            </button>
          </div>
        </div>
      )}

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
          <CustomerOrderStatusView
            onBack={() => setPage('menu')}
            onOpenCart={() => setPage('cart')}
          />
        )}
      </main>
    </div>
  );
}
