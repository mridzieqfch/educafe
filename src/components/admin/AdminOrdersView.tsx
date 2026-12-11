import React, { useMemo, useState } from 'react';
import {
  Clock,
  Minus,
  Plus,
  Printer,
  Search,
  Sparkles,
  Store,
  X,
  XCircle,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  addItemToCart,
  calculateCartTotal,
  canAdminCancelOrder,
  canPickUpEarlyNow,
  formatCustomizationSummary,
  formatRupiah,
  getPaymentMethodLabel,
  sortPickupSlots,
  summarizeOrderItems,
  updateCartItemQuantity,
} from '../../domain/cafeLogic';
import type { CartItem, OrderStatus, PaymentMethod } from '../../domain/types';

type OrderFilter =
  | 'Semua'
  | 'Diterima'
  | 'Diproses'
  | 'Siap diambil'
  | 'Selesai'
  | 'Dibatalkan';

const FILTER_OPTIONS: OrderFilter[] = [
  'Semua',
  'Diterima',
  'Diproses',
  'Siap diambil',
  'Selesai',
  'Dibatalkan',
];

function statusStyle(status: OrderStatus): string {
  switch (status) {
    case 'Diterima':
      return 'bg-[#E9F0FC] text-[#224391]';
    case 'Diproses':
      return 'bg-[#FEF4DF] text-[#9A5B06]';
    case 'Siap diambil':
      return 'bg-[#E2F5EC] text-[#0E6A4C]';
    case 'Selesai':
      return 'bg-[#EDF1F7] text-[#475569]';
    case 'Dibatalkan':
      return 'bg-[#FCEAEA] text-[#A6222B]';
  }
}

export function AdminOrdersView() {
  const {
    state,
    serverTime,
    adminProcessOrder,
    adminMarkReady,
    adminCompleteOrder,
    adminCancelOrder,
    adminCreateWalkInOrder,
  } = useCafe();

  const [filter, setFilter] = useState<OrderFilter>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [slotFilter, setSlotFilter] = useState<string>('ALL');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    state.orders[0]?.id ?? ''
  );

  // Admin Cancel Reason Modal
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);

  // Digital Receipt Modal
  const [receiptOpen, setReceiptOpen] = useState(false);

  // Walk-in POS Modal
  const [posOpen, setPosOpen] = useState(false);
  const [posCustomerName, setPosCustomerName] = useState('');
  const [posPayment, setPosPayment] = useState<PaymentMethod>('kasir');
  const [posSlotId, setPosSlotId] = useState(state.slots[0]?.id ?? '');
  const [posNote, setPosNote] = useState('');
  const [posCart, setPosCart] = useState<CartItem[]>([]);
  const [posError, setPosError] = useState<string | null>(null);

  const sortedSlots = useMemo(() => sortPickupSlots(state.slots), [state.slots]);

  const countsByStatus = useMemo(() => {
    const counts: Record<OrderFilter, number> = {
      Semua: state.orders.length,
      Diterima: 0,
      Diproses: 0,
      'Siap diambil': 0,
      Selesai: 0,
      Dibatalkan: 0,
    };
    for (const o of state.orders) {
      counts[o.status] += 1;
    }
    return counts;
  }, [state.orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.orders.filter((order) => {
      if (filter !== 'Semua' && order.status !== filter) return false;
      if (slotFilter !== 'ALL' && order.slotId !== slotFilter) return false;
      if (q.length > 0) {
        const matchesCode = order.code.toLowerCase().includes(q);
        const matchesPin = order.pickupPin.includes(q);
        const matchesName = order.customerName.toLowerCase().includes(q);
        const matchesItem = order.items.some((i) =>
          i.name.toLowerCase().includes(q)
        );
        if (!matchesCode && !matchesPin && !matchesName && !matchesItem) {
          return false;
        }
      }
      return true;
    });
  }, [state.orders, filter, slotFilter, searchQuery]);

  const selectedOrder = useMemo(() => {
    return (
      state.orders.find((o) => o.id === selectedOrderId) ??
      filteredOrders[0] ??
      state.orders[0] ??
      null
    );
  }, [state.orders, filteredOrders, selectedOrderId]);

  const cancelTargetOrder = useMemo(
    () => state.orders.find((o) => o.id === cancelTargetId) ?? null,
    [state.orders, cancelTargetId]
  );

  const handleConfirmAdminCancel = (event: React.FormEvent) => {
    event.preventDefault();
    if (!cancelTargetId) return;
    const res = adminCancelOrder(cancelTargetId, cancelReason);
    if (res.error) {
      setCancelError(res.error);
      return;
    }
    setCancelTargetId(null);
    setCancelReason('');
    setCancelError(null);
  };

  const openPosModal = () => {
    setPosCustomerName('');
    setPosPayment('kasir');
    setPosSlotId(sortedSlots[0]?.id ?? '');
    setPosNote('');
    setPosCart([]);
    setPosError(null);
    setPosOpen(true);
  };

  const handlePosSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (posCart.length === 0) {
      setPosError('Pilih minimal 1 menu terlebih dahulu.');
      return;
    }
    const res = adminCreateWalkInOrder({
      customerName: posCustomerName || 'Pelanggan Kasir',
      items: posCart,
      slotId: posSlotId || sortedSlots[0]?.id || '',
      paymentMethod: posPayment,
      orderNote: posNote,
    });
    if (res.error) {
      setPosError(res.error);
      return;
    }
    if (res.order) {
      setSelectedOrderId(res.order.id);
    }
    setPosOpen(false);
  };

  const posTotal = calculateCartTotal(posCart, state.menuItems);

  return (
    <div className="space-y-6">
      {/* Header + POS Walk-in CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141E30]">
            Pesanan masuk
          </h1>
          <p className="mt-1 text-xs font-mono text-[#5B6B82] inline-flex items-center gap-1.5 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-[#294D9E]" aria-hidden="true" />
            Jam server {serverTime.timeLabel} · {serverTime.date}
          </p>
        </div>

        <button
          type="button"
          onClick={openPosModal}
          className="h-11 px-4 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-ring-admin"
        >
          <Store className="w-4 h-4" aria-hidden="true" />
          <span>+ Pesanan Kasir (Walk-in)</span>
        </button>
      </div>

      {/* Search, Slot Filter & Status Filter Tabs */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Cari pesanan"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nomor order, PIN, nama pelanggan, atau menu..."
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-[#D8E1EE] text-sm text-[#141E30] placeholder:text-[#7A8BA3] focus:outline-none focus:border-[#294D9E]"
            />
          </div>

          <select
            aria-label="Filter slot pickup"
            value={slotFilter}
            onChange={(e) => setSlotFilter(e.target.value)}
            className="h-11 px-3.5 rounded-xl bg-white border border-[#D8E1EE] text-sm font-semibold text-[#1E2B42] focus:outline-none focus:border-[#294D9E]"
          >
            <option value="ALL">Semua slot pickup</option>
            {sortedSlots.map((slot) => (
              <option key={slot.id} value={slot.id}>
                {slot.dateLabel} · {slot.startTime}
              </option>
            ))}
          </select>
        </div>

        <div
          role="tablist"
          aria-label="Filter status pesanan"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option;
            return (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(option)}
                className={`min-h-[38px] px-3.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-ring-admin inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#141F33] text-white'
                    : 'bg-white text-[#475870] border border-[#D8E1EE] hover:border-[#294D9E] hover:text-[#294D9E]'
                }`}
              >
                <span>{option}</span>
                <span
                  className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-white/20 text-white' : 'bg-[#EEF2F8] text-[#475870]'
                  }`}
                >
                  {countsByStatus[option]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2-Column Workspace: Orders Table + Riwayat Status Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section
          aria-label="Tabel pesanan masuk"
          className="xl:col-span-8 bg-white rounded-2xl border border-[#DFE6F0] overflow-hidden"
        >
          {filteredOrders.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-base font-bold text-[#141E30]">
                Tidak ada pesanan sesuai filter
              </p>
              <p className="mt-1 text-sm text-[#5B6B82]">
                Ubah kata kunci pencarian atau pilih filter Semua.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter('Semua');
                  setSlotFilter('ALL');
                  setSearchQuery('');
                }}
                className="mt-4 h-10 px-4 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-sm font-semibold"
              >
                Reset filter
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8EEF6] text-xs font-semibold text-[#5B6B82]">
                    <th className="py-3.5 px-5 whitespace-nowrap">No. Order</th>
                    <th className="py-3.5 px-4">Pesanan</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Slot</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3.5 px-5 text-right whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F7]">
                  {filteredOrders.map((order) => {
                    const isSelected = selectedOrder?.id === order.id;
                    const readyEarly = canPickUpEarlyNow(order, serverTime.minutes);
                    const unpaidKasir = order.paymentStatus === 'Bayar di Kasir';

                    return (
                      <tr
                        key={order.id}
                        onClick={() => setSelectedOrderId(order.id)}
                        className={`transition-colors cursor-pointer ${
                          isSelected ? 'bg-[#F5F8FE]' : 'hover:bg-[#F9FBFE]'
                        }`}
                      >
                        <td className="py-4 px-5 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <span className="inline-flex items-center justify-center min-w-[54px] px-2.5 py-1 rounded-xl bg-[#EEF3FC] border border-[#D4E0F7] font-mono text-base font-extrabold text-[#1E3A8A] tabular-nums">
                              {order.code}
                            </span>
                            {order.source === 'kasir' && (
                              <span className="text-[10px] font-bold uppercase tracking-wide text-[#5B6B82]">
                                Walk-in
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <div className="font-bold text-[15px] text-[#141E30]">
                            {order.customerName}
                          </div>
                          <div className="mt-0.5 text-sm text-[#5B6B82] truncate max-w-[230px]">
                            {summarizeOrderItems(order)}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-xs">
                            <span className="font-semibold text-[#141E30] tabular-nums">
                              {formatRupiah(order.total)}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                unpaidKasir
                                  ? 'bg-[#FEF3C7] text-[#92400E]'
                                  : order.paymentStatus === 'Refund'
                                    ? 'bg-[#FCEAEA] text-[#A6222B]'
                                    : 'bg-[#E2F5EC] text-[#0E6A4C]'
                              }`}
                            >
                              {order.paymentStatus}
                            </span>
                          </div>
                        </td>

                        <td className="py-4 px-4 text-[15px] font-bold text-[#141E30] tabular-nums whitespace-nowrap">
                          <div>{order.slotTime}</div>
                          {order.slotDateLabel !== 'Hari ini' && (
                            <div className="text-[11px] font-medium text-[#5B6B82]">
                              {order.slotDateLabel}
                            </div>
                          )}
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-md text-xs font-semibold ${statusStyle(
                                order.status
                              )}`}
                            >
                              {order.status}
                            </span>
                            {readyEarly && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A5B06]">
                                <Sparkles className="w-3 h-3" aria-hidden="true" />
                                Boleh ambil awal
                              </span>
                            )}
                          </div>
                        </td>

                        <td
                          className="py-4 px-5 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            {order.status === 'Diterima' ? (
                              <button
                                type="button"
                                aria-label={`Proses Pesanan No. ${order.code}`}
                                onClick={() => {
                                  adminProcessOrder(order.id);
                                  setSelectedOrderId(order.id);
                                }}
                                className="min-h-[38px] px-3.5 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap focus-ring-admin"
                              >
                                Proses
                              </button>
                            ) : order.status === 'Diproses' ? (
                              <button
                                type="button"
                                aria-label={`Tandai Pesanan No. ${order.code} siap diambil`}
                                onClick={() => {
                                  adminMarkReady(order.id);
                                  setSelectedOrderId(order.id);
                                }}
                                className="min-h-[38px] px-3.5 rounded-xl bg-[#0E6A4C] hover:bg-[#0A533B] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap focus-ring-admin"
                              >
                                Siap diambil
                              </button>
                            ) : order.status === 'Siap diambil' ? (
                              <button
                                type="button"
                                aria-label={`Selesaikan Pesanan No. ${order.code}`}
                                onClick={() => {
                                  adminCompleteOrder(order.id);
                                  setSelectedOrderId(order.id);
                                }}
                                className="min-h-[38px] px-3.5 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap focus-ring-admin"
                              >
                                {unpaidKasir ? 'Lunasi & Selesai' : 'Selesaikan'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                aria-label={`Lihat riwayat Pesanan No. ${order.code}`}
                                onClick={() => setSelectedOrderId(order.id)}
                                className="min-h-[38px] px-3.5 rounded-xl bg-white border border-[#D4DFEE] hover:border-[#294D9E] hover:text-[#294D9E] text-[#1E2B42] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap focus-ring-admin"
                              >
                                Lihat
                              </button>
                            )}

                            {canAdminCancelOrder(order.status) && (
                              <button
                                type="button"
                                title="Batalkan pesanan"
                                aria-label={`Batalkan Pesanan No. ${order.code}`}
                                onClick={() => {
                                  setCancelTargetId(order.id);
                                  setCancelReason('');
                                  setCancelError(null);
                                }}
                                className="w-9 h-9 rounded-xl border border-[#F3D1D1] text-[#B91C1C] hover:bg-[#FCEAEA] flex items-center justify-center transition-colors"
                              >
                                <XCircle className="w-4 h-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right Column: Order Detail + Riwayat Status Panel */}
        <aside className="xl:col-span-4 bg-white rounded-2xl border border-[#DFE6F0] p-6">
          {selectedOrder ? (
            <>
              <div className="pb-4 border-b border-[#EDF1F7]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-[#141E30]">
                      Order{' '}
                      <span className="font-mono text-[#224391] tabular-nums">
                        #{selectedOrder.code}
                      </span>
                    </h2>
                    <span className="px-2 py-0.5 rounded-md bg-[#F3F6FA] border border-[#DCE4F0] font-mono text-xs font-bold text-[#141E30]">
                      PIN {selectedOrder.pickupPin}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReceiptOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#294D9E] hover:underline"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    Struk
                  </button>
                </div>

                <p className="mt-1.5 text-xs text-[#5B6B82]">
                  {selectedOrder.customerName}
                  {selectedOrder.customerUnit ? ` · ${selectedOrder.customerUnit}` : ''}
                </p>
                <p className="mt-0.5 text-xs text-[#5B6B82]">
                  Slot {selectedOrder.slotDateLabel}, {selectedOrder.slotTime} ·{' '}
                  {getPaymentMethodLabel(selectedOrder.paymentMethod)} ({selectedOrder.paymentStatus})
                </p>

                {selectedOrder.orderNote && (
                  <p className="mt-2 rounded-lg bg-[#F5F8FE] px-2.5 py-1.5 text-xs italic text-[#224391]">
                    Catatan: “{selectedOrder.orderNote}”
                  </p>
                )}

                {canPickUpEarlyNow(selectedOrder, serverTime.minutes) && (
                  <div className="mt-3 rounded-xl bg-[#FEF9EC] border border-[#F6DF9F] px-3 py-2 text-xs font-semibold text-[#854D0E]">
                    Siap sebelum jam slot ({selectedOrder.slotTime}) — pelanggan boleh mengambilnya sekarang.
                  </div>
                )}
              </div>

              {/* Detail Items with Customizations */}
              <div className="py-4 border-b border-[#EDF1F7]">
                <p className="text-xs font-semibold text-[#5B6B82] mb-2">
                  Detail item
                </p>
                <ul className="space-y-2 text-sm text-[#2B3B52]">
                  {selectedOrder.items.map((item) => {
                    const summary = formatCustomizationSummary(item);
                    return (
                      <li
                        key={item.lineKey || item.menuItemId}
                        className="flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#141E30]">
                            {item.quantity} × {item.name}
                          </span>
                          {summary && (
                            <p className="text-[11px] text-[#5B6B82]">{summary}</p>
                          )}
                          {item.note && (
                            <p className="text-[11px] italic text-[#294D9E]">
                              “{item.note}”
                            </p>
                          )}
                        </div>
                        <span className="tabular-nums font-semibold shrink-0">
                          {formatRupiah(item.price * item.quantity)}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-3 pt-2.5 border-t border-[#EDF1F7] space-y-1 text-xs">
                  {selectedOrder.discount > 0 && (
                    <div className="flex justify-between text-[#0E6A4C] font-semibold">
                      <span>Promo ({selectedOrder.voucherCode})</span>
                      <span className="tabular-nums">-{formatRupiah(selectedOrder.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-extrabold text-[#141E30]">
                    <span>Total</span>
                    <span className="tabular-nums">{formatRupiah(selectedOrder.total)}</span>
                  </div>
                </div>
              </div>

              {/* Audit Trail History */}
              <div className="pt-4">
                <p className="text-xs font-semibold text-[#5B6B82] mb-2.5">
                  Riwayat status (Audit trail)
                </p>
                <ul className="space-y-3">
                  {selectedOrder.history.map((entry, idx) => (
                    <li
                      key={`${entry.status}-${idx}`}
                      className="flex items-start justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-[#141E30]">
                          {entry.status}
                        </span>
                        {entry.note && (
                          <p className="text-[11px] text-[#5B6B82] mt-0.5 leading-snug">
                            {entry.note}
                          </p>
                        )}
                      </div>
                      <span className="text-xs font-mono text-[#5B6B82] tabular-nums whitespace-nowrap shrink-0">
                        {entry.time} · {entry.actor}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#5B6B82]">
              Pilih salah satu pesanan untuk melihat detail &amp; riwayat statusnya.
            </p>
          )}
        </aside>
      </div>

      {/* Admin Cancel / Reject Modal */}
      {cancelTargetOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-cancel-title"
          className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#DFE6F0] p-6 shadow-xl">
            <h2
              id="admin-cancel-title"
              className="text-lg font-bold text-[#141E30]"
            >
              Batalkan Order #{cancelTargetOrder.code}?
            </h2>
            <p className="mt-1 text-xs text-[#5B6B82]">
              Stok menu dan kapasitas slot pickup akan otomatis dikembalikan.
              {cancelTargetOrder.paymentStatus === 'Lunas'
                ? ' Pembayaran Lunas akan ditandai Refund.'
                : ''}
            </p>

            <form onSubmit={handleConfirmAdminCancel} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="admin-cancel-reason"
                  className="block text-sm font-semibold text-[#1E2B42] mb-1.5"
                >
                  Alasan pembatalan
                </label>
                <input
                  id="admin-cancel-reason"
                  type="text"
                  value={cancelReason}
                  onChange={(e) => {
                    setCancelReason(e.target.value);
                    setCancelError(null);
                  }}
                  placeholder="Contoh: Bahan baku habis mendadak / permintaan pelanggan"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] text-sm text-[#141E30] focus:outline-none focus:border-[#294D9E]"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[
                    'Bahan baku habis mendadak',
                    'Permintaan pelanggan',
                    'Mesin espresso sedang perawatan',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCancelReason(preset)}
                      className="px-2.5 py-1 rounded-lg bg-[#F3F6FA] hover:bg-[#E9F0FC] text-[11px] font-semibold text-[#33435B]"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {cancelError && (
                <p role="alert" className="text-xs font-semibold text-[#A6222B]">
                  {cancelError}
                </p>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCancelTargetId(null)}
                  className="h-10 px-4 rounded-xl border border-[#D4DFEE] text-sm font-semibold text-[#475870]"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl bg-[#B42318] hover:bg-[#912018] text-white text-sm font-semibold"
                >
                  Konfirmasi Batalkan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Digital Receipt Preview Modal */}
      {receiptOpen && selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-modal-title"
          className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setReceiptOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-[#DFE6F0] p-6 shadow-2xl font-mono text-xs text-[#141E30]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center pb-3 border-b border-dashed border-[#CBD5E1]">
              <h2 id="receipt-modal-title" className="text-base font-extrabold">
                EDUCAFE ITPLN
              </h2>
              <p className="text-[11px] text-[#5B6B82]">
                Menara PLN, Jl. Lingkar Luar Barat, Jakarta
              </p>
              <p className="mt-2 text-lg font-extrabold">
                ORDER #{selectedOrder.code}
              </p>
              <p className="text-[11px]">PIN PICKUP: {selectedOrder.pickupPin}</p>
            </div>

            <div className="py-3 border-b border-dashed border-[#CBD5E1] space-y-1">
              <div className="flex justify-between">
                <span>Tanggal</span>
                <span>{selectedOrder.orderDate}</span>
              </div>
              <div className="flex justify-between">
                <span>Pelanggan</span>
                <span className="truncate max-w-[160px]">{selectedOrder.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span>Slot</span>
                <span>
                  {selectedOrder.slotDateLabel} {selectedOrder.slotTime}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Bayar</span>
                <span>
                  {getPaymentMethodLabel(selectedOrder.paymentMethod)} ({selectedOrder.paymentStatus})
                </span>
              </div>
            </div>

            <div className="py-3 border-b border-dashed border-[#CBD5E1] space-y-1.5">
              {selectedOrder.items.map((item) => (
                <div key={item.lineKey || item.menuItemId}>
                  <div className="flex justify-between">
                    <span>
                      {item.quantity}x {item.name}
                    </span>
                    <span>{formatRupiah(item.price * item.quantity)}</span>
                  </div>
                  {formatCustomizationSummary(item) && (
                    <div className="text-[10px] text-[#5B6B82] pl-3">
                      {formatCustomizationSummary(item)}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="py-3 space-y-1">
              {selectedOrder.discount > 0 && (
                <div className="flex justify-between text-[#0E6A4C]">
                  <span>Promo {selectedOrder.voucherCode}</span>
                  <span>-{formatRupiah(selectedOrder.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-extrabold">
                <span>TOTAL</span>
                <span>{formatRupiah(selectedOrder.total)}</span>
              </div>
            </div>

            <div className="mt-4 flex gap-2 font-sans">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 h-10 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-xs font-bold"
              >
                Cetak Struk
              </button>
              <button
                type="button"
                onClick={() => setReceiptOpen(false)}
                className="h-10 px-4 rounded-xl border border-[#D4DFEE] text-xs font-bold text-[#475870]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POS Walk-In Order Modal */}
      {posOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pos-modal-title"
          className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-white rounded-2xl border border-[#DFE6F0] p-6 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#EDF1F7]">
              <div>
                <h2 id="pos-modal-title" className="text-lg font-bold text-[#141E30]">
                  Input Pesanan Kasir (Walk-in)
                </h2>
                <p className="text-xs text-[#5B6B82]">
                  Otomatis memotong stok &amp; masuk ke antrian layar Barista.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup kasir"
                onClick={() => setPosOpen(false)}
                className="w-9 h-9 rounded-lg text-[#5B6B82] hover:bg-[#F3F6FA] flex items-center justify-center"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handlePosSubmit} className="mt-4 overflow-y-auto space-y-4 pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pos-customer-name"
                    className="block text-xs font-bold text-[#1E2B42] mb-1"
                  >
                    Nama pelanggan
                  </label>
                  <input
                    id="pos-customer-name"
                    type="text"
                    value={posCustomerName}
                    onChange={(e) => setPosCustomerName(e.target.value)}
                    placeholder="Contoh: Bintang (Walk-in)"
                    className="w-full h-10 px-3 rounded-xl border border-[#D4DFEE] text-sm text-[#141E30]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pos-slot"
                    className="block text-xs font-bold text-[#1E2B42] mb-1"
                  >
                    Slot antrian
                  </label>
                  <select
                    id="pos-slot"
                    value={posSlotId}
                    onChange={(e) => setPosSlotId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#D4DFEE] bg-white text-sm text-[#141E30]"
                  >
                    {sortedSlots.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {slot.dateLabel} · {slot.startTime}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-[#1E2B42] mb-2">Pilih menu</p>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {state.menuItems
                    .filter((m) => m.isActive !== false)
                    .map((item) => {
                      const entry = posCart.find((c) => c.menuItemId === item.id);
                      const qty = entry?.quantity ?? 0;
                      const outOfStock = item.stock <= 0;
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border border-[#E6ECF5]"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#141E30] truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-[#5B6B82] tabular-nums">
                              {formatRupiah(item.price)} · Stok {item.stock}
                            </p>
                          </div>
                          {outOfStock ? (
                            <span className="text-xs font-semibold text-[#A6222B]">
                              Habis
                            </span>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              {qty > 0 && entry && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPosCart((prev) =>
                                        updateCartItemQuantity(prev, entry.key, -1, item.stock)
                                      )
                                    }
                                    className="w-8 h-8 rounded-lg border border-[#D4DFEE] flex items-center justify-center"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="w-5 text-center text-sm font-bold tabular-nums">
                                    {qty}
                                  </span>
                                </>
                              )}
                              <button
                                type="button"
                                disabled={qty >= item.stock}
                                onClick={() =>
                                  setPosCart((prev) => addItemToCart(prev, item))
                                }
                                className="w-8 h-8 rounded-lg bg-[#294D9E] disabled:opacity-40 text-white flex items-center justify-center"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pos-payment"
                    className="block text-xs font-bold text-[#1E2B42] mb-1"
                  >
                    Pembayaran (Lunas)
                  </label>
                  <select
                    id="pos-payment"
                    value={posPayment}
                    onChange={(e) => setPosPayment(e.target.value as PaymentMethod)}
                    className="w-full h-10 px-3 rounded-xl border border-[#D4DFEE] bg-white text-sm text-[#141E30]"
                  >
                    <option value="kasir">Tunai Kasir</option>
                    <option value="qris">QRIS Counter</option>
                    <option value="ewallet">E-Wallet</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pos-note"
                    className="block text-xs font-bold text-[#1E2B42] mb-1"
                  >
                    Catatan (opsional)
                  </label>
                  <input
                    id="pos-note"
                    type="text"
                    value={posNote}
                    onChange={(e) => setPosNote(e.target.value)}
                    placeholder="Contoh: Less ice"
                    className="w-full h-10 px-3 rounded-xl border border-[#D4DFEE] text-sm text-[#141E30]"
                  />
                </div>
              </div>

              {posError && (
                <p role="alert" className="text-xs font-semibold text-[#A6222B]">
                  {posError}
                </p>
              )}

              <div className="pt-3 border-t border-[#EDF1F7] flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#5B6B82]">Total tagihan</p>
                  <p className="text-lg font-extrabold text-[#141E30] tabular-nums">
                    {formatRupiah(posTotal)}
                  </p>
                </div>
                <button
                  type="submit"
                  className="h-11 px-5 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-sm font-semibold"
                >
                  Simpan &amp; Kirim ke Barista
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
