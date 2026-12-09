import React, { useMemo } from 'react';
import { CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  canPickUpEarlyNow,
  getBaristaQueues,
  summarizeOrderItems,
} from '../../domain/cafeLogic';
import { RoleMenuButton } from '../RoleMenuButton';

export function BaristaQueueView() {
  const { state, serverTime, baristaMarkReady } = useCafe();

  const { perluDibuat, siapDiambil } = useMemo(
    () => getBaristaQueues(state.orders),
    [state.orders]
  );

  return (
    <div className="min-h-screen bg-[#101518] text-[#F8FAFC]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-10 py-6 sm:py-8">
        {/* High-Contrast Dark Header matching Concept Page 8 */}
        <header className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 pb-7 border-b border-[#222C31]">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[0.01em] text-white">
              Antrian Barista
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#A3B1BA] leading-relaxed">
              Urut dari slot pickup terdekat. Menandai pesanan siap otomatis mengirim notifikasi ke pelanggan (boleh diambil lebih awal).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-3.5 py-2.5 rounded-xl bg-[#1A2226] border border-[#2D3940] text-[#DCE5EB] text-sm font-mono font-semibold inline-flex items-center gap-2 tabular-nums whitespace-nowrap">
              <Clock className="w-4 h-4 text-[#74D7B0]" aria-hidden="true" />
              <span>{serverTime.timeLabel}</span>
            </div>
            <div className="px-4 py-2.5 rounded-xl bg-[#2A2213] border border-[#4A3B1C] text-[#F4BE4F] text-sm font-semibold whitespace-nowrap">
              Pesanan dibatalkan tidak ditampilkan
            </div>
            <RoleMenuButton variant="barista" />
          </div>
        </header>

        {/* 2-Column Workspace Display: Perlu dibuat (60%) | Siap diambil (40%) */}
        <main className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Perlu dibuat */}
          <section
            aria-labelledby="perlu-dibuat-heading"
            className="lg:col-span-7 space-y-4"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2
                id="perlu-dibuat-heading"
                className="text-xl sm:text-2xl font-bold text-[#F4BE4F] tracking-[0.01em]"
              >
                Perlu dibuat
              </h2>
              <span className="text-sm font-semibold text-[#A3B1BA] tabular-nums">
                {perluDibuat.length} pesanan
              </span>
            </div>

            {perluDibuat.length === 0 ? (
              <div className="rounded-2xl bg-[#1A2125] border border-[#2B363C] p-10 text-center">
                <CheckCircle2
                  className="w-10 h-10 text-[#74D7B0] mx-auto mb-3"
                  aria-hidden="true"
                />
                <p className="text-xl font-bold text-white">
                  Semua pesanan sudah disiapkan
                </p>
                <p className="mt-1.5 text-sm text-[#A3B1BA]">
                  Pesanan baru dari pelanggan akan langsung tampil di sini sesuai jadwal pickup terdekat.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {perluDibuat.map((order) => {
                  const summary = summarizeOrderItems(order, true);
                  const isLongList = order.items.length > 1 || summary.length > 26;

                  return (
                    <article
                      key={order.id}
                      className="rounded-2xl bg-[#1A2125] border border-[#2C373D] p-6 transition-colors hover:border-[#43535C]"
                    >
                      <div
                        className={`flex flex-col gap-5 ${
                          isLongList
                            ? 'items-start'
                            : 'sm:flex-row sm:items-center sm:justify-between'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm sm:text-base font-medium text-[#A3B1BA] tabular-nums">
                            <span className="px-2.5 py-0.5 rounded-lg bg-[#273238] border border-[#3B4B54] font-mono text-base sm:text-lg font-extrabold text-[#F4BE4F]">
                              No. {order.code}
                            </span>
                            <span className="text-[#DCE5EB] font-semibold">
                              slot {order.slotTime}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{order.customerName}</span>
                            {order.status === 'Diproses' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#F4BE4F] font-semibold">
                                  Diproses
                                </span>
                              </>
                            )}
                          </div>

                          <p className="mt-3 text-2xl sm:text-[26px] font-extrabold text-white leading-snug tracking-[0.01em]">
                            {summary}
                          </p>
                        </div>

                        <button
                          type="button"
                          aria-label={`Tandai Pesanan No. ${order.code} selesai disiapkan`}
                          onClick={() => baristaMarkReady(order.id)}
                          className="min-h-[52px] px-7 rounded-2xl bg-[#F4BE4F] hover:bg-[#F7CC6E] active:scale-[0.98] text-[#111618] text-base font-extrabold whitespace-nowrap shrink-0 transition-all focus-ring-barista"
                        >
                          Selesai disiapkan
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Right Column: Siap diambil */}
          <section
            aria-labelledby="siap-diambil-heading"
            className="lg:col-span-5 space-y-4"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2
                id="siap-diambil-heading"
                className="text-xl sm:text-2xl font-bold text-[#74D7B0] tracking-[0.01em]"
              >
                Siap diambil
              </h2>
              <span className="text-sm font-semibold text-[#A3B1BA] tabular-nums">
                {siapDiambil.length} pesanan
              </span>
            </div>

            {siapDiambil.length === 0 ? (
              <div className="rounded-2xl bg-[#141C1F] border border-[#253136] p-8 text-center">
                <p className="text-base font-semibold text-[#A3B1BA]">
                  Belum ada pesanan menunggu diambil di meja pickup.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {siapDiambil.map((order) => {
                  const readyEarly = canPickUpEarlyNow(order, serverTime.minutes);
                  return (
                    <article
                      key={order.id}
                      className="rounded-2xl bg-[#12332A] border border-[#1E5445] p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="px-3 py-1 rounded-xl bg-[#74D7B0] text-[#0D231D] font-mono text-xl font-extrabold tabular-nums">
                            {order.code}
                          </span>
                          <span className="text-sm sm:text-base font-medium text-[#A4DBC6] tabular-nums">
                            slot {order.slotTime} · {order.customerName}
                          </span>
                        </div>
                        {readyEarly && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F4BE4F]/20 border border-[#F4BE4F]/40 text-[#F4BE4F] text-xs font-bold">
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            Ambil awal OK
                          </span>
                        )}
                      </div>
                      <p className="mt-3 text-xl sm:text-2xl font-extrabold text-white leading-snug tracking-[0.01em]">
                        {summarizeOrderItems(order, true)}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
