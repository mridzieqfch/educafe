import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  buildCartItemKey,
  formatRupiah,
  getDefaultCustomization,
  getPaymentMethodLabel,
  summarizeOrderItems,
} from '../../domain/cafeLogic';
import type { OrderStatus, PaymentMethod } from '../../domain/types';

const STATUS_FILTERS: Array<'Semua' | OrderStatus> = [
  'Semua',
  'Diterima',
  'Diproses',
  'Siap diambil',
  'Selesai',
  'Dibatalkan',
];

export function AdminOrdersView() {
  const { state, updateOrderStatus, createWalkInOrder } = useCafe();
  const [statusFilter, setStatusFilter] = useState<'Semua' | OrderStatus>('Semua');
  const [query, setQuery] = useState('');
  const [walkInOpen, setWalkInOpen] = useState(false);

  // Simple Walk-In Form State
  const [walkInName, setWalkInName] = useState('');
  const [walkInMenuId, setWalkInMenuId] = useState(state.menuItems[0]?.id ?? '');
  const [walkInQty, setWalkInQty] = useState(1);
  const [walkInPayment, setWalkInPayment] = useState<PaymentMethod>('qris');
  const [walkInError, setWalkInError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.orders.filter((order) => {
      if (statusFilter !== 'Semua' && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        order.code.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        summarizeOrderItems(order).toLowerCase().includes(q)
      );
    });
  }, [state.orders, statusFilter, query]);

  const availableMenus = useMemo(
    () => state.menuItems.filter((m) => m.isActive && m.stock > 0),
    [state.menuItems]
  );

  const handleWalkInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWalkInError(null);
    const product = state.menuItems.find((m) => m.id === walkInMenuId);
    if (!product) {
      setWalkInError('Pilih menu yang tersedia.');
      return;
    }
    const custom = getDefaultCustomization(product);
    const res = createWalkInOrder({
      customerName: walkInName.trim() || 'Pelanggan Kasir',
      items: [
        {
          key: buildCartItemKey(product.id, custom),
          menuItemId: product.id,
          quantity: walkInQty,
          ...custom,
        },
      ],
      paymentMethod: walkInPayment,
    });
    if (res.error) {
      setWalkInError(res.error);
      return;
    }
    setWalkInName('');
    setWalkInQty(1);
    setWalkInOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#141E30]">Kelola Pesanan</h1>
          <p className="text-sm text-[#5B6B82]">
            Perbarui status pesanan secara langsung atau catat pesanan walk-in di kasir.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setWalkInOpen(true)}
          className="h-10 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Catat Pesanan Kasir</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kode antrean, nama pelanggan, atau menu..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-white border border-[#D8E1EE] text-sm focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`h-10 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                statusFilter === st
                  ? 'bg-[#141E30] text-white'
                  : 'bg-white border border-[#D8E1EE] text-[#475569] hover:border-[#1D4ED8]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#DFE6F0] p-10 text-center text-sm text-[#64748B]">
            Tidak ada pesanan sesuai filter.
          </div>
        ) : (
          filtered.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl bg-white border border-[#DFE6F0] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold bg-[#EBF2FE] text-[#1D4ED8] px-2 py-0.5 rounded-md tabular-nums">
                    {order.code}
                  </span>
                  <span className="text-sm font-extrabold text-[#141E30]">
                    {order.customerName}
                  </span>
                  <span className="text-xs text-[#64748B]">· {order.pickupLabel}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      order.paymentStatus === 'Lunas'
                        ? 'bg-[#E2F5EC] text-[#0E6A4C]'
                        : order.paymentStatus === 'Refund'
                          ? 'bg-[#FEE2E2] text-[#B91C1C]'
                          : 'bg-[#FEF3C7] text-[#92400E]'
                    }`}
                  >
                    {order.paymentStatus} ({getPaymentMethodLabel(order.paymentMethod, order.ewalletProvider)})
                  </span>
                </div>
                <p className="text-xs text-[#475569]">{summarizeOrderItems(order)}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <span className="text-sm font-extrabold text-[#141E30] tabular-nums mr-1">
                  {formatRupiah(order.total)}
                </span>

                <select
                  aria-label={`Ubah status pesanan ${order.code}`}
                  value={order.status}
                  onChange={(e) =>
                    updateOrderStatus(order.id, e.target.value as OrderStatus, 'Admin')
                  }
                  className="h-9 px-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-xs font-bold text-[#141E30] focus:outline-none focus:border-[#1D4ED8]"
                >
                  <option value="Diterima">Diterima</option>
                  <option value="Diproses">Diproses</option>
                  <option value="Siap diambil">Siap diambil</option>
                  <option value="Selesai">Selesai</option>
                  <option value="Dibatalkan">Dibatalkan</option>
                </select>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Walk-In Order Modal */}
      {walkInOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleWalkInSubmit}
            className="w-full max-w-md rounded-3xl bg-white shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#141E30]">Catat Pesanan Kasir</h2>
              <button
                type="button"
                onClick={() => setWalkInOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-[#F1F5F9] flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">Nama Pelanggan</label>
              <input
                type="text"
                required
                value={walkInName}
                onChange={(e) => setWalkInName(e.target.value)}
                placeholder="Mis. Andi (Walk-in)"
                className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-xs font-bold text-[#334155] mb-1">Menu</label>
                <select
                  value={walkInMenuId}
                  onChange={(e) => setWalkInMenuId(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl border border-[#CBD5E1] text-sm bg-white"
                >
                  {availableMenus.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({formatRupiah(m.price)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">Qty</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={walkInQty}
                  onChange={(e) => setWalkInQty(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                Pembayaran (Non-Tunai)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['qris', 'ewallet'] as const).map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setWalkInPayment(pm)}
                    className={`h-10 rounded-xl border text-xs font-bold ${
                      walkInPayment === pm
                        ? 'border-[#1D4ED8] bg-[#EBF2FE] text-[#1D4ED8]'
                        : 'border-[#CBD5E1] text-[#475569]'
                    }`}
                  >
                    {pm === 'qris' ? 'QRIS' : 'E-Wallet'}
                  </button>
                ))}
              </div>
            </div>

            {walkInError && (
              <p className="text-xs font-semibold text-[#DC2626]">{walkInError}</p>
            )}

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-bold"
            >
              Masukkan ke Antrean Barista
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
