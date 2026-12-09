import React, { useMemo, useState } from 'react';
import { useCafe } from '../../context/CafeContext';
import { formatRupiah, summarizeOrderItems } from '../../domain/cafeLogic';
import type { OrderStatus } from '../../domain/types';

type OrderFilter = 'Semua' | 'Diterima' | 'Diproses' | 'Siap diambil';

const FILTER_OPTIONS: OrderFilter[] = [
  'Semua',
  'Diterima',
  'Diproses',
  'Siap diambil',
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
  const { state, adminProcessOrder, adminCompleteOrder } = useCafe();
  const [filter, setFilter] = useState<OrderFilter>('Semua');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    state.orders[0]?.id ?? ''
  );

  const filteredOrders = useMemo(() => {
    if (filter === 'Semua') return state.orders;
    return state.orders.filter((order) => order.status === filter);
  }, [state.orders, filter]);

  const selectedOrder = useMemo(() => {
    return (
      state.orders.find((o) => o.id === selectedOrderId) ??
      filteredOrders[0] ??
      state.orders[0] ??
      null
    );
  }, [state.orders, filteredOrders, selectedOrderId]);

  return (
    <div className="space-y-6">
      {/* Header + Filter Controls matching Concept Page 5 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141E30]">
          Pesanan masuk
        </h1>

        <div
          role="tablist"
          aria-label="Filter status pesanan"
          className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0"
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
                className={`min-h-[40px] px-4 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-ring-admin ${
                  active
                    ? 'bg-[#141F33] text-white'
                    : 'bg-white text-[#475870] border border-[#D8E1EE] hover:border-[#294D9E] hover:text-[#294D9E]'
                }`}
              >
                {option}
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
                Tidak ada pesanan berstatus {filter}
              </p>
              <p className="mt-1 text-sm text-[#5B6B82]">
                Ubah filter ke Semua untuk melihat seluruh pesanan hari ini.
              </p>
              <button
                type="button"
                onClick={() => setFilter('Semua')}
                className="mt-4 h-10 px-4 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-sm font-semibold"
              >
                Tampilkan semua
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8EEF6] text-xs font-semibold text-[#5B6B82]">
                    <th className="py-3.5 px-5">Pesanan</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Slot</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3.5 px-5 text-right whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1F7]">
                  {filteredOrders.map((order) => {
                    const isSelected = selectedOrder?.id === order.id;
                    return (
                      <tr
                        key={order.id}
                        onClick={() => setSelectedOrderId(order.id)}
                        className={`transition-colors cursor-pointer ${
                          isSelected ? 'bg-[#F5F8FE]' : 'hover:bg-[#F9FBFE]'
                        }`}
                      >
                        <td className="py-4 px-5">
                          <div className="font-bold text-[15px] text-[#141E30]">
                            Pesanan {order.code}
                          </div>
                          <div className="mt-0.5 text-sm text-[#5B6B82] truncate max-w-[260px]">
                            {summarizeOrderItems(order)}
                          </div>
                        </td>

                        <td className="py-4 px-4 text-[15px] font-bold text-[#141E30] tabular-nums whitespace-nowrap">
                          {order.slotTime}
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-md text-xs font-semibold ${statusStyle(
                              order.status
                            )}`}
                          >
                            {order.status}
                          </span>
                        </td>

                        <td
                          className="py-4 px-5 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {order.status === 'Diterima' ? (
                            <button
                              type="button"
                              aria-label={`Proses Pesanan ${order.code}`}
                              onClick={() => {
                                adminProcessOrder(order.id);
                                setSelectedOrderId(order.id);
                              }}
                              className="min-h-[40px] px-4 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-sm font-semibold transition-colors whitespace-nowrap focus-ring-admin"
                            >
                              Proses
                            </button>
                          ) : order.status === 'Siap diambil' ? (
                            <button
                              type="button"
                              aria-label={`Selesaikan Pesanan ${order.code}`}
                              onClick={() => {
                                adminCompleteOrder(order.id);
                                setSelectedOrderId(order.id);
                              }}
                              className="min-h-[40px] px-4 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-sm font-semibold transition-colors whitespace-nowrap focus-ring-admin"
                            >
                              Selesaikan
                            </button>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Lihat riwayat Pesanan ${order.code}`}
                              onClick={() => setSelectedOrderId(order.id)}
                              className="min-h-[40px] px-4 rounded-xl bg-white border border-[#D4DFEE] hover:border-[#294D9E] hover:text-[#294D9E] text-[#1E2B42] text-sm font-semibold transition-colors whitespace-nowrap focus-ring-admin"
                            >
                              Lihat
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right Column: Riwayat Status Panel matching Concept Page 5 */}
        <aside className="xl:col-span-4 bg-white rounded-2xl border border-[#DFE6F0] p-6">
          {selectedOrder ? (
            <>
              <div className="pb-4 border-b border-[#EDF1F7]">
                <h2 className="text-base font-bold text-[#141E30]">
                  Riwayat status {selectedOrder.code}
                </h2>
                <p className="mt-1 text-xs text-[#5B6B82]">
                  {selectedOrder.customerName} · Slot {selectedOrder.slotTime} ·{' '}
                  <span className="font-semibold text-[#141E30] tabular-nums">
                    {formatRupiah(selectedOrder.total)}
                  </span>
                </p>
              </div>

              <ul className="mt-4 space-y-3">
                {selectedOrder.history.map((entry, idx) => (
                  <li
                    key={`${entry.status}-${idx}`}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="font-semibold text-[#141E30]">
                      {entry.status}
                    </span>
                    <span className="text-xs font-mono text-[#5B6B82] tabular-nums whitespace-nowrap">
                      {entry.time} · {entry.actor}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 pt-4 border-t border-[#EDF1F7]">
                <p className="text-xs font-semibold text-[#5B6B82] mb-2">
                  Detail item
                </p>
                <ul className="space-y-1.5 text-sm text-[#2B3B52]">
                  {selectedOrder.items.map((item) => (
                    <li
                      key={item.menuItemId}
                      className="flex items-center justify-between gap-2"
                    >
                      <span>
                        {item.quantity} × {item.name}
                      </span>
                      <span className="tabular-nums font-medium">
                        {formatRupiah(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-5 pt-4 border-t border-[#EDF1F7] text-xs text-[#64748B] leading-relaxed">
                Setiap perubahan tersimpan dengan waktu dan petugasnya.
              </p>
            </>
          ) : (
            <p className="text-sm text-[#5B6B82]">
              Pilih salah satu pesanan untuk melihat riwayat statusnya.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
