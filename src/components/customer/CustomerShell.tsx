import React, { useMemo, useState } from 'react';
import {
  BellRing,
  ClipboardList,
  Coffee,
  PauseCircle,
  ShoppingBag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  calculateCartItemCount,
  generateUpcomingPickupSlots,
  getEarlyPickupInfo,
} from '../../domain/cafeLogic';
import { CustomerCartView } from './CustomerCartView';
import { CustomerMenuView } from './CustomerMenuView';
import { CustomerOrderStatusView } from './CustomerOrderStatusView';

type CustomerPage = 'menu' | 'cart' | 'status';

export function CustomerShell() {
  const { state, now, cart, myOrderIds, setActiveOrderId, soundEnabled, toggleSound } = useCafe();
  const [page, setPage] = useState<CustomerPage>('menu');

  const cartCount = calculateCartItemCount(cart);
  const myOrderIdSet = useMemo(() => new Set(myOrderIds), [myOrderIds]);

  const myOrders = useMemo(
    () => state.orders.filter((o) => myOrderIdSet.has(o.id)),
    [state.orders, myOrderIdSet]
  );

  const activeMyOrders = useMemo(
    () => myOrders.filter((o) => o.status !== 'Selesai' && o.status !== 'Dibatalkan'),
    [myOrders]
  );

  const readyOrder = useMemo(
    () => myOrders.find((o) => o.status === 'Siap diambil') ?? null,
    [myOrders]
  );

  const readyEarlyInfo = useMemo(
    () => (readyOrder ? getEarlyPickupInfo(readyOrder, now) : { isEarly: false, minutesEarlier: 0 }),
    [readyOrder, now]
  );

  const nextSlot = useMemo(() => {
    const slots = generateUpcomingPickupSlots(state.orders, now, 8, state.slotBaselineLoads);
    return slots.find((s) => !s.isFull) ?? slots[0] ?? null;
  }, [state.orders, now, state.slotBaselineLoads]);

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#111F19]">
      {/* Sticky Public Customer Header — Strictly Customer-Only */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E3EBE6]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand + Live Queue Status */}
          <button
            type="button"
            onClick={() => setPage('menu')}
            className="inline-flex items-center gap-2.5 text-left group focus-ring-green rounded-xl"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0F6B54] to-[#084536] text-white flex items-center justify-center shadow-xs shrink-0">
              <Coffee className="w-4.5 h-4.5" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <span className="block text-[15px] sm:text-lg font-extrabold tracking-tight text-[#111F19] whitespace-nowrap">
                EduCafe ITPLN
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0F6B54]">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    state.storeStatus.isOpen ? 'bg-[#16A34A]' : 'bg-[#D97706]'
                  }`}
                />
                {state.storeStatus.isOpen
                  ? nextSlot
                    ? `Buka · Slot tercepat ${nextSlot.timeLabel} WIB`
                    : 'Buka · Pesan Online'
                  : 'Order Online Dijeda'}
              </span>
            </div>
          </button>

          {/* Desktop Center Navigation */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-1 bg-[#F1F5F3] p-1 rounded-xl"
          >
            <button
              type="button"
              onClick={() => setPage('menu')}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all focus-ring-green ${
                page === 'menu'
                  ? 'bg-white text-[#0F6B54] shadow-xs'
                  : 'text-[#4F635B] hover:text-[#111F19]'
              }`}
            >
              Menu
            </button>
            <button
              type="button"
              onClick={() => setPage('cart')}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all tabular-nums inline-flex items-center gap-1.5 focus-ring-green ${
                page === 'cart'
                  ? 'bg-white text-[#0F6B54] shadow-xs'
                  : 'text-[#4F635B] hover:text-[#111F19]'
              }`}
            >
              <span>Keranjang</span>
              {cartCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-md bg-[#0F6B54] text-white text-[11px] font-bold">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setPage('status')}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all tabular-nums inline-flex items-center gap-1.5 focus-ring-green ${
                page === 'status'
                  ? 'bg-white text-[#0F6B54] shadow-xs'
                  : 'text-[#4F635B] hover:text-[#111F19]'
              }`}
            >
              <span>Pesanan Saya</span>
              {activeMyOrders.length > 0 && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-md bg-[#E0F2EB] text-[#0F6B54] text-[11px] font-bold">
                  {readyOrder && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-pulse" />
                  )}
                  {activeMyOrders.length}
                </span>
              )}
            </button>
          </nav>

          {/* Right: Sound Notification Toggle + Cart / Orders Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              title={soundEnabled ? 'Suara notifikasi aktif' : 'Suara notifikasi mati'}
              aria-label={soundEnabled ? 'Matikan suara notifikasi' : 'Aktifkan suara notifikasi'}
              className="w-9 h-9 rounded-xl bg-[#F3F7F5] hover:bg-[#E5EFEA] text-[#3E554C] flex items-center justify-center transition-colors focus-ring-green"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#0F6B54]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#7D9189]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setPage('status')}
              aria-label="Pesanan saya"
              className="md:hidden relative h-9 px-2.5 rounded-xl bg-[#EEF5F1] text-[#0F6B54] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ClipboardList className="w-4 h-4" aria-hidden="true" />
              <span>Pesanan</span>
              {activeMyOrders.length > 0 && (
                <span className="tabular-nums">({activeMyOrders.length})</span>
              )}
              {readyOrder && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#16A34A] ring-2 ring-white animate-pulse" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setPage('cart')}
              aria-label="Buka keranjang"
              className="h-9 sm:h-10 px-3 sm:px-3.5 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-xs"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Keranjang</span>
              <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-[11px] font-extrabold tabular-nums">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Store Paused Banner */}
      {!state.storeStatus.isOpen && (
        <div role="status" className="bg-[#FEF3C7] border-b border-[#FCD34D] text-[#78350F]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
            <PauseCircle className="w-4 h-4 shrink-0 text-[#B45309]" aria-hidden="true" />
            <span>{state.storeStatus.closedMessage}</span>
          </div>
        </div>
      )}

      {/* Live Ready-for-Pickup Banner */}
      {readyOrder && page !== 'status' && (
        <div role="status" aria-live="polite" className="bg-[#0B5643] text-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <BellRing className="w-4.5 h-4.5 text-[#A7F3D0]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold leading-snug">
                  Pesanan{' '}
                  <span className="px-1.5 py-0.5 rounded bg-white text-[#0B5643] font-extrabold tabular-nums">
                    {readyOrder.code}
                  </span>{' '}
                  {readyEarlyInfo.isEarly
                    ? 'selesai lebih awal & siap diambil!'
                    : 'sudah siap diambil!'}
                </p>
                <p className="text-xs text-[#D1FAE5] mt-0.5 truncate">
                  {readyEarlyInfo.isEarly
                    ? `Lebih cepat ${readyEarlyInfo.minutesEarlier} mnt dari jadwal ${readyOrder.pickupTime} WIB · Tunjukkan PIN ${readyOrder.pickupPin} di counter.`
                    : `Tunjukkan nomor antrean & PIN ${readyOrder.pickupPin} di counter EduCafe.`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveOrderId(readyOrder.id);
                setPage('status');
              }}
              className="h-9 px-4 rounded-xl bg-white hover:bg-[#ECFDF5] text-[#0B5643] text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              Lihat Tiket Pickup
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 md:pb-12">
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
