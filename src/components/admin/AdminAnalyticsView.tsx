import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Download,
  ReceiptText,
  Star,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  computeDailyAnalytics,
  exportOrdersToCsv,
  formatRupiah,
} from '../../domain/cafeLogic';

export function AdminAnalyticsView() {
  const { state, serverTime, pushToast } = useCafe();

  const analytics = useMemo(
    () => computeDailyAnalytics(state.orders, state.slots),
    [state.orders, state.slots]
  );

  const ratedOrders = useMemo(
    () => state.orders.filter((o) => Boolean(o.rating)),
    [state.orders]
  );

  const handleExportCsv = () => {
    const csv = exportOrdersToCsv(state.orders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-educafe-${serverTime.date}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Laporan CSV berhasil diunduh',
      description: `laporan-educafe-${serverTime.date}.csv`,
      tone: 'success',
    });
  };

  const maxItemQty = Math.max(1, ...analytics.topItems.map((i) => i.quantity));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141E30]">
            Laporan &amp; Ringkasan Harian
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            Rekap real-time omzet, metode pembayaran, performa menu, dan beban slot pickup ({serverTime.date}).
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="h-11 px-5 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-ring-admin"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Unduh CSV</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#DFE6F0] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5B6B82]">
            <span>Omzet aktif &amp; selesai</span>
            <TrendingUp className="w-4 h-4 text-[#294D9E]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#141E30] tabular-nums">
            {formatRupiah(analytics.grossRevenue)}
          </p>
          <p className="mt-1 text-xs text-[#5B6B82] tabular-nums">
            Rata-rata {formatRupiah(analytics.averageOrderValue)} / order
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DFE6F0] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5B6B82]">
            <span>Sudah lunas</span>
            <Wallet className="w-4 h-4 text-[#0E6A4C]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0E6A4C] tabular-nums">
            {formatRupiah(analytics.paidRevenue)}
          </p>
          <p className="mt-1 text-xs text-[#9A5B06] tabular-nums">
            Menunggu kasir: {formatRupiah(analytics.pendingKasirRevenue)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DFE6F0] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5B6B82]">
            <span>Volume pesanan</span>
            <ReceiptText className="w-4 h-4 text-[#294D9E]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#141E30] tabular-nums">
            {analytics.totalOrders} pesanan
          </p>
          <p className="mt-1 text-xs text-[#5B6B82] tabular-nums">
            {analytics.activeOrders} aktif · {analytics.completedOrders} selesai ·{' '}
            {analytics.cancelledOrders} batal
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#DFE6F0] p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5B6B82]">
            <span>Kepuasan &amp; Promo</span>
            <Star className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#141E30] tabular-nums">
            {analytics.averageRating !== null ? `${analytics.averageRating} / 5.0` : 'Belum ada'}
          </p>
          <p className="mt-1 text-xs text-[#5B6B82] tabular-nums">
            {analytics.ratingCount} ulasan · Diskon {formatRupiah(analytics.totalDiscountGiven)}
          </p>
        </div>
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Top Selling Products */}
        <section className="xl:col-span-7 bg-white rounded-2xl border border-[#DFE6F0] p-6">
          <h2 className="text-base font-bold text-[#141E30]">Menu terlaris hari ini</h2>
          <p className="mt-0.5 text-xs text-[#5B6B82]">
            Dihitung dari seluruh pesanan aktif dan selesai (tidak termasuk yang dibatalkan).
          </p>

          {analytics.topItems.length === 0 ? (
            <p className="mt-6 text-sm text-[#5B6B82]">Belum ada data penjualan.</p>
          ) : (
            <div className="mt-5 space-y-4">
              {analytics.topItems.map((item) => {
                const widthPct = Math.max(12, Math.round((item.quantity / maxItemQty) * 100));
                return (
                  <div key={item.name}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="font-bold text-[#141E30]">{item.name}</span>
                      <span className="text-xs font-semibold text-[#5B6B82] tabular-nums">
                        {item.quantity} terjual · {formatRupiah(item.revenue)}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#EDF1F7] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#294D9E] transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Payment Method Breakdown + Slot Load */}
        <div className="xl:col-span-5 space-y-6">
          <section className="bg-white rounded-2xl border border-[#DFE6F0] p-6">
            <h2 className="text-base font-bold text-[#141E30]">
              Komposisi metode pembayaran
            </h2>
            <div className="mt-4 space-y-3">
              {[
                { label: 'QRIS EduCafe', data: analytics.paymentBreakdown.qris },
                { label: 'E-Wallet', data: analytics.paymentBreakdown.ewallet },
                { label: 'Bayar di Kasir', data: analytics.paymentBreakdown.kasir },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between py-2.5 px-3.5 rounded-xl bg-[#F6F8FB] text-sm"
                >
                  <div>
                    <p className="font-bold text-[#141E30]">{row.label}</p>
                    <p className="text-xs text-[#5B6B82] tabular-nums">
                      {row.data.count} transaksi
                    </p>
                  </div>
                  <span className="font-extrabold text-[#141E30] tabular-nums">
                    {formatRupiah(row.data.total)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-[#DFE6F0] p-6">
            <h2 className="text-base font-bold text-[#141E30]">Okupansi slot pickup</h2>
            <div className="mt-4 space-y-3">
              {analytics.slotDemand.map((slot) => {
                const pct = Math.min(
                  100,
                  Math.round((slot.used / Math.max(1, slot.capacity)) * 100)
                );
                return (
                  <div key={slot.slotLabel}>
                    <div className="flex items-center justify-between text-xs font-semibold mb-1">
                      <span className="font-mono text-[#141E30]">{slot.slotLabel}</span>
                      <span className="text-[#5B6B82] tabular-nums">
                        {slot.used}/{slot.capacity} ({slot.onlineCount} online)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EDF1F7] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 100
                            ? 'bg-[#DC2626]'
                            : pct >= 70
                              ? 'bg-[#D97706]'
                              : 'bg-[#0E6A4C]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Customer Reviews Feed */}
      <section className="bg-white rounded-2xl border border-[#DFE6F0] p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#141E30]">Ulasan pelanggan</h2>
          <span className="text-xs font-semibold text-[#5B6B82]">
            {ratedOrders.length} ulasan masuk
          </span>
        </div>

        {ratedOrders.length === 0 ? (
          <div className="mt-4 rounded-xl bg-[#F6F8FB] p-5 flex items-center gap-3 text-sm text-[#5B6B82]">
            <CheckCircle2 className="w-5 h-5 text-[#294D9E] shrink-0" aria-hidden="true" />
            <span>
              Belum ada ulasan. Selesaikan pesanan pelanggan lalu beri rating di tampilan Pelanggan untuk melihat ulasan muncul di sini secara langsung.
            </span>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {ratedOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-xl border border-[#E6ECF5] p-4 bg-[#FAFBFD]"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#141E30]">
                    {order.customerName}{' '}
                    <span className="font-mono text-xs text-[#294D9E]">#{order.code}</span>
                  </p>
                  <span className="text-xs font-bold text-[#B45309] tabular-nums">
                    ★ {order.rating!.stars}/5
                  </span>
                </div>
                {order.rating!.comment && (
                  <p className="mt-1.5 text-sm text-[#33435B]">
                    “{order.rating!.comment}”
                  </p>
                )}
                <p className="mt-1.5 text-[11px] font-mono text-[#64748B]">
                  {order.rating!.ratedAt}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
