import React, { useMemo } from 'react';
import {
  ArrowRight,
  Clock,
  DollarSign,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  formatRupiah,
  generateUpcomingPickupSlots,
  SLOT_CAPACITY,
  summarizeOrderItems,
} from '../../domain/cafeLogic';

interface AdminOverviewViewProps {
  onGoToOrders: () => void;
}

export function AdminOverviewView({ onGoToOrders }: AdminOverviewViewProps) {
  const { state, now } = useCafe();

  const liveSlots = useMemo(
    () => generateUpcomingPickupSlots(state.orders, now, 6, state.slotBaselineLoads),
    [state.orders, now, state.slotBaselineLoads]
  );

  const metrics = useMemo(() => {
    const validOrders = state.orders.filter((o) => o.status !== 'Dibatalkan');
    const activeOrders = validOrders.filter((o) => o.status !== 'Selesai');
    const revenue = validOrders.reduce((sum, o) => sum + o.total, 0);
    const avgWebWait =
      validOrders.length > 0
        ? validOrders.reduce((sum, o) => sum + o.estimatedWaitMinutes, 0) / validOrders.length
        : 4.5;
    const baseline = state.manualBaselineMinutes;
    const savedMins = Math.max(0, baseline - avgWebWait);
    const efficiencyPct = Math.round((savedMins / baseline) * 100);

    // Top selling menu items
    const itemSales = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const order of validOrders) {
      for (const item of order.items) {
        const prev = itemSales.get(item.menuItemId) ?? {
          name: item.name,
          qty: 0,
          revenue: 0,
        };
        prev.qty += item.quantity;
        prev.revenue += item.price * item.quantity;
        itemSales.set(item.menuItemId, prev);
      }
    }
    const topItems = [...itemSales.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);

    return {
      totalOrders: validOrders.length,
      activeCount: activeOrders.length,
      revenue,
      avgWebWait: Number(avgWebWait.toFixed(1)),
      baseline,
      savedMins: Number(savedMins.toFixed(1)),
      efficiencyPct,
      topItems,
    };
  }, [state.orders, state.manualBaselineMinutes]);

  const webBarWidth = Math.min(100, Math.round((metrics.avgWebWait / metrics.baseline) * 100));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141E30]">
          Ringkasan Operasional &amp; Efisiensi
        </h1>
        <p className="mt-1 text-sm text-[#5B6B82]">
          Pantau performa pesanan real-time dan perbandingan waktu tunggu sebelum vs sesudah
          menggunakan web.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-[#DFE6F0] p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#5B6B82]">
            <span>Total Pesanan</span>
            <ShoppingBag className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#141E30] tabular-nums">
            {metrics.totalOrders}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">{metrics.activeCount} sedang berjalan</p>
        </div>

        <div className="rounded-2xl bg-white border border-[#DFE6F0] p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#5B6B82]">
            <span>Omzet Hari Ini</span>
            <DollarSign className="w-4 h-4 text-[#0F6B54]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#141E30] tabular-nums">
            {formatRupiah(metrics.revenue)}
          </p>
          <p className="mt-1 text-xs text-[#0E6A4C] font-semibold">Online &amp; kasir</p>
        </div>

        <div className="rounded-2xl bg-white border border-[#DFE6F0] p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#5B6B82]">
            <span>Rata-Rata Tunggu Web</span>
            <Clock className="w-4 h-4 text-[#0F6B54]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F6B54] tabular-nums">
            {metrics.avgWebWait} mnt
          </p>
          <p className="mt-1 text-xs text-[#64748B]">vs {metrics.baseline} mnt manual</p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#0F6B54] to-[#0B4D3C] text-white p-5">
          <div className="flex items-center justify-between text-xs font-bold text-[#B6EBD7]">
            <span>Efisiensi Waktu</span>
            <TrendingDown className="w-4 h-4 text-[#FCD34D]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">-{metrics.efficiencyPct}%</p>
          <p className="mt-1 text-xs text-[#D1FAE5]">
            Hemat {metrics.savedMins} mnt / pelanggan
          </p>
        </div>
      </div>

      {/* Live 15-Minute Slot Quota Monitor (Max 10 / Slot) */}
      <section className="rounded-3xl bg-white border border-[#DFE6F0] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#141E30]">
              Monitor Kuota Slot 15 Menit (Maks. {SLOT_CAPACITY} Antrean / Slot)
            </h2>
            <p className="text-xs text-[#5B6B82] mt-0.5">
              Slot yang mencapai {SLOT_CAPACITY}/{SLOT_CAPACITY} otomatis dikunci dan dialihkan ke 15 menit berikutnya.
            </p>
          </div>
          <span className="text-xs font-bold text-[#0F6B54] bg-[#E9F7F1] px-3 py-1 rounded-full self-start sm:self-auto">
            Lead time min. 15 menit
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {liveSlots.map((slot) => {
            const pct = Math.min(100, Math.round((slot.used / slot.capacity) * 100));
            const almostFull = !slot.isFull && slot.used >= 8;
            return (
              <div
                key={slot.id}
                className={`rounded-2xl border p-3.5 ${
                  slot.isFull
                    ? 'border-[#FECACA] bg-[#FEF2F2]'
                    : almostFull
                      ? 'border-[#FDE68A] bg-[#FFFBEB]'
                      : 'border-[#DFE6F0] bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold text-[#141E30] tabular-nums">
                    {slot.rangeLabel}
                  </span>
                  <span
                    className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shrink-0 ${
                      slot.isFull
                        ? 'bg-[#DC2626] text-white'
                        : almostFull
                          ? 'bg-[#F59E0B] text-white'
                          : 'bg-[#E2F5EC] text-[#0E6A4C]'
                    }`}
                  >
                    {slot.isFull ? 'Penuh' : `Sisa ${slot.remaining}`}
                  </span>
                </div>
                <p className="mt-2 text-xs font-bold text-[#475569] tabular-nums">
                  {slot.used} / {slot.capacity} antrean
                </p>
                <div className="mt-1.5 h-1.5 rounded-full bg-black/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      slot.isFull
                        ? 'bg-[#DC2626]'
                        : almostFull
                          ? 'bg-[#F59E0B]'
                          : 'bg-[#0F6B54]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Before vs After FlexSim Efficiency Comparison Card */}
      <section className="rounded-3xl bg-white border border-[#DFE6F0] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] bg-[#EBF2FE] px-2.5 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Perbandingan Efisiensi Antrean (Observasi &amp; FlexSim)
            </span>
            <h2 className="mt-2 text-lg font-extrabold text-[#141E30]">
              Sebelum vs Sesudah Web EduCafe ITPLN
            </h2>
          </div>
          <span className="text-xs font-semibold text-[#5B6B82]">
            Data diperbarui otomatis dari antrean aktif
          </span>
        </div>

        <div className="space-y-4">
          {/* Before (Manual) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-[#334155]">
                Sebelum Web (Antre Manual di Kasir — Observasi)
              </span>
              <span className="font-extrabold text-[#DC2626] tabular-nums">
                {metrics.baseline}.0 menit
              </span>
            </div>
            <div className="h-3.5 rounded-full bg-[#FEE2E2] overflow-hidden">
              <div className="h-full w-full rounded-full bg-[#EF4444]" />
            </div>
          </div>

          {/* After (Web Ordering) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-[#0B4D3C] inline-flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-[#0F6B54]" aria-hidden="true" />
                Sesudah Web (Pre-Order &amp; Cashless QRIS — Real-Time)
              </span>
              <span className="font-extrabold text-[#0F6B54] tabular-nums">
                {metrics.avgWebWait} menit
              </span>
            </div>
            <div className="h-3.5 rounded-full bg-[#E2F5EC] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0F6B54] transition-all duration-500"
                style={{ width: `${webBarWidth}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Bottom 2 Columns: Recent Orders & Top Menu */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-3xl bg-white border border-[#DFE6F0] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#141E30]">Pesanan Terbaru</h2>
            <button
              type="button"
              onClick={onGoToOrders}
              className="text-xs font-bold text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
            >
              Lihat semua
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-[#EDF1F7]">
            {state.orders.slice(0, 5).map((order) => (
              <div key={order.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#1D4ED8] bg-[#EBF2FE] px-2 py-0.5 rounded-md tabular-nums">
                      {order.code}
                    </span>
                    <span className="text-sm font-bold text-[#141E30] truncate">
                      {order.customerName}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] truncate mt-0.5">
                    {summarizeOrderItems(order)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="block text-sm font-extrabold text-[#141E30] tabular-nums">
                    {formatRupiah(order.total)}
                  </span>
                  <span className="text-[11px] font-semibold text-[#5B6B82]">{order.status}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-3xl bg-white border border-[#DFE6F0] p-5 space-y-4">
          <h2 className="text-base font-extrabold text-[#141E30]">Menu Terlaris Hari Ini</h2>
          {metrics.topItems.length === 0 ? (
            <p className="text-xs text-[#64748B]">Belum ada data penjualan.</p>
          ) : (
            <div className="space-y-3">
              {metrics.topItems.map((item, idx) => (
                <div key={item.name} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-[#F1F5F9] text-xs font-extrabold text-[#334155] flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#141E30] truncate">{item.name}</p>
                      <p className="text-[11px] text-[#64748B] tabular-nums">
                        {formatRupiah(item.revenue)}
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#E9F7F1] text-[#0E6A4C] text-xs font-extrabold tabular-nums shrink-0">
                    {item.qty} terjual
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
