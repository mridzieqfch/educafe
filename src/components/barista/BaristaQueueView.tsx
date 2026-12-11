import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  canPickUpEarlyNow,
  formatCustomizationSummary,
  getBaristaItemSummary,
  getBaristaQueues,
  getOrderUrgency,
  summarizeOrderItems,
} from '../../domain/cafeLogic';
import { RoleMenuButton } from '../RoleMenuButton';

export function BaristaQueueView() {
  const {
    state,
    serverTime,
    soundEnabled,
    toggleSound,
    baristaStartOrder,
    baristaMarkReady,
    baristaRecallOrder,
    baristaCompleteOrder,
  } = useCafe();

  const [selectedSlotTime, setSelectedSlotTime] = useState<string>('ALL');

  const { perluDibuat, siapDiambil } = useMemo(
    () => getBaristaQueues(state.orders),
    [state.orders]
  );

  const activeSlotTimes = useMemo(() => {
    const times = new Set<string>();
    for (const o of perluDibuat) times.add(o.slotTime);
    for (const o of siapDiambil) times.add(o.slotTime);
    return [...times].sort();
  }, [perluDibuat, siapDiambil]);

  const filteredPerluDibuat = useMemo(
    () =>
      selectedSlotTime === 'ALL'
        ? perluDibuat
        : perluDibuat.filter((o) => o.slotTime === selectedSlotTime),
    [perluDibuat, selectedSlotTime]
  );

  const filteredSiapDiambil = useMemo(
    () =>
      selectedSlotTime === 'ALL'
        ? siapDiambil
        : siapDiambil.filter((o) => o.slotTime === selectedSlotTime),
    [siapDiambil, selectedSlotTime]
  );

  const batchSummary = useMemo(
    () => getBaristaItemSummary(filteredPerluDibuat),
    [filteredPerluDibuat]
  );

  return (
    <div className="min-h-screen bg-[#101518] text-[#F8FAFC]">
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-10 py-6 sm:py-8">
        {/* High-Contrast Dark Header matching Concept Page 8 */}
        <header className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 pb-6 border-b border-[#222C31]">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[0.01em] text-white">
              Antrian Barista
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#A3B1BA] leading-relaxed">
              Urut dari slot pickup terdekat. Menandai pesanan siap otomatis mengirim notifikasi ke pelanggan (boleh diambil lebih awal).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="px-3.5 py-2.5 rounded-xl bg-[#1A2226] border border-[#2D3940] text-[#DCE5EB] text-sm font-mono font-semibold inline-flex items-center gap-2 tabular-nums whitespace-nowrap">
              <Clock className="w-4 h-4 text-[#74D7B0]" aria-hidden="true" />
              <span>{serverTime.timeLabel}</span>
            </div>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Matikan suara bel antrian' : 'Aktifkan suara bel antrian'}
              className={`px-3.5 py-2.5 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                soundEnabled
                  ? 'bg-[#172A24] border-[#245345] text-[#74D7B0]'
                  : 'bg-[#1A2226] border-[#2D3940] text-[#9AA8B2]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{soundEnabled ? 'Bel aktif' : 'Bel mati'}</span>
            </button>

            <div className="px-4 py-2.5 rounded-xl bg-[#2A2213] border border-[#4A3B1C] text-[#F4BE4F] text-sm font-semibold whitespace-nowrap">
              Pesanan dibatalkan tidak ditampilkan
            </div>

            <RoleMenuButton variant="barista" />
          </div>
        </header>

        {/* Slot Filter & Live Batch Aggregator Bar */}
        <div className="mt-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {activeSlotTimes.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedSlotTime('ALL')}
                className={`h-9 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  selectedSlotTime === 'ALL'
                    ? 'bg-[#F4BE4F] text-[#111618]'
                    : 'bg-[#1A2226] text-[#A3B1BA] border border-[#2D3940] hover:text-white'
                }`}
              >
                Semua slot ({perluDibuat.length + siapDiambil.length})
              </button>
              {activeSlotTimes.map((time) => (
                <button
                  key={time}
                  type="button"
                  onClick={() => setSelectedSlotTime(time)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-mono font-bold whitespace-nowrap tabular-nums transition-colors ${
                    selectedSlotTime === time
                      ? 'bg-[#F4BE4F] text-[#111618]'
                      : 'bg-[#1A2226] text-[#A3B1BA] border border-[#2D3940] hover:text-white'
                  }`}
                >
                  Slot {time}
                </button>
              ))}
            </div>
          )}

          {batchSummary.length > 0 && (
            <div className="rounded-xl bg-[#161E22] border border-[#28333A] px-3.5 py-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#F4BE4F] shrink-0">
                <Coffee className="w-3.5 h-3.5" aria-hidden="true" />
                Ringkasan racik:
              </span>
              {batchSummary.map((entry) => (
                <span
                  key={entry.label}
                  className="px-2 py-0.5 rounded-md bg-[#232D33] text-[#E2E8F0] font-semibold tabular-nums"
                >
                  {entry.quantity}× {entry.label}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 2-Column Workspace Display: Perlu dibuat (60%) | Siap diambil (40%) */}
        <main className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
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
                {filteredPerluDibuat.length} pesanan
              </span>
            </div>

            {filteredPerluDibuat.length === 0 ? (
              <div className="rounded-2xl bg-[#1A2125] border border-[#2B363C] p-10 text-center">
                <CheckCircle2
                  className="w-10 h-10 text-[#74D7B0] mx-auto mb-3"
                  aria-hidden="true"
                />
                <p className="text-xl font-bold text-white">
                  Semua pesanan sudah disiapkan
                </p>
                <p className="mt-1.5 text-sm text-[#A3B1BA]">
                  Pesanan baru dari pelanggan atau kasir akan langsung tampil di sini sesuai jadwal pickup terdekat.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredPerluDibuat.map((order) => {
                  const urgency = getOrderUrgency(order, serverTime.minutes);
                  const isInProgress = order.status === 'Diproses';

                  return (
                    <article
                      key={order.id}
                      className={`rounded-2xl bg-[#1A2125] border p-6 transition-colors ${
                        urgency === 'overdue'
                          ? 'border-[#EF4444]/70'
                          : isInProgress
                            ? 'border-[#F4BE4F]/60'
                            : 'border-[#2C373D] hover:border-[#43535C]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#263137]">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm sm:text-base font-medium text-[#A3B1BA] tabular-nums">
                          <span className="px-2.5 py-0.5 rounded-lg bg-[#273238] border border-[#3B4B54] font-mono text-base sm:text-lg font-extrabold text-[#F4BE4F]">
                            No. {order.code}
                          </span>
                          <span className="text-[#DCE5EB] font-semibold">
                            slot {order.slotTime}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{order.customerName}</span>
                          {order.source === 'kasir' && (
                            <span className="px-2 py-0.5 rounded bg-[#253139] text-[#93C5FD] text-xs font-bold">
                              Walk-in
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {isInProgress && (
                            <span className="px-2.5 py-1 rounded-full bg-[#F4BE4F]/15 border border-[#F4BE4F]/40 text-[#F4BE4F] text-xs font-bold">
                              Sedang diracik
                            </span>
                          )}
                          {urgency === 'overdue' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EF4444]/20 border border-[#EF4444]/50 text-[#FCA5A5] text-xs font-bold">
                              <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              Lewat slot
                            </span>
                          )}
                          {urgency === 'urgent' && (
                            <span className="px-2.5 py-1 rounded-full bg-[#F97316]/20 border border-[#F97316]/40 text-[#FDBA74] text-xs font-bold">
                              Segera (&le; 15m)
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Detailed Item List with Modifiers & Notes */}
                      <ul className="mt-4 space-y-2.5">
                        {order.items.map((line) => {
                          const custom = formatCustomizationSummary(line);
                          return (
                            <li key={line.lineKey || line.menuItemId}>
                              <p className="text-xl sm:text-2xl font-extrabold text-white leading-snug tracking-[0.01em]">
                                <span className="text-[#F4BE4F] tabular-nums">
                                  {line.quantity} ×
                                </span>{' '}
                                {line.name}
                              </p>
                              {(custom || line.note) && (
                                <div className="mt-1 flex flex-wrap items-center gap-2">
                                  {custom && (
                                    <span className="px-2.5 py-0.5 rounded-lg bg-[#243138] border border-[#364954] text-xs sm:text-sm font-semibold text-[#7DD3FC]">
                                      {custom}
                                    </span>
                                  )}
                                  {line.note && (
                                    <span className="px-2.5 py-0.5 rounded-lg bg-[#342815] border border-[#5B451E] text-xs sm:text-sm font-semibold text-[#FDE68A]">
                                      Catatan: {line.note}
                                    </span>
                                  )}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>

                      {order.orderNote && (
                        <p className="mt-3 rounded-xl bg-[#222B30] px-3.5 py-2 text-xs sm:text-sm text-[#CBD5E1]">
                          <strong className="text-[#F4BE4F]">Catatan order:</strong>{' '}
                          {order.orderNote}
                        </p>
                      )}

                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        {!isInProgress && (
                          <button
                            type="button"
                            onClick={() => baristaStartOrder(order.id)}
                            className="min-h-[48px] px-5 rounded-2xl bg-[#253138] hover:bg-[#31414A] border border-[#3E505B] text-[#E2E8F0] text-sm font-bold inline-flex items-center gap-2 transition-colors focus-ring-barista"
                          >
                            <Play className="w-4 h-4 text-[#F4BE4F]" aria-hidden="true" />
                            <span>Mulai buat</span>
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Tandai Pesanan No. ${order.code} selesai disiapkan`}
                          onClick={() => baristaMarkReady(order.id)}
                          className="flex-1 sm:flex-none min-h-[48px] px-7 rounded-2xl bg-[#F4BE4F] hover:bg-[#F7CC6E] active:scale-[0.98] text-[#111618] text-base font-extrabold whitespace-nowrap transition-all focus-ring-barista"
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
                {filteredSiapDiambil.length} pesanan
              </span>
            </div>

            {filteredSiapDiambil.length === 0 ? (
              <div className="rounded-2xl bg-[#141C1F] border border-[#253136] p-8 text-center">
                <p className="text-base font-semibold text-[#A3B1BA]">
                  Belum ada pesanan menunggu diambil di meja pickup.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredSiapDiambil.map((order) => {
                  const readyEarly = canPickUpEarlyNow(order, serverTime.minutes);
                  const unpaidKasir = order.paymentStatus === 'Bayar di Kasir';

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
                          <div>
                            <p className="text-sm font-bold text-white leading-tight">
                              {order.customerName}
                            </p>
                            <p className="text-xs font-mono text-[#A4DBC6] tabular-nums">
                              slot {order.slotTime} · PIN {order.pickupPin}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {unpaidKasir ? (
                            <span className="px-2.5 py-1 rounded-full bg-[#FEF3C7]/20 border border-[#F4BE4F]/50 text-[#FDE68A] text-xs font-bold">
                              Bayar di Kasir
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-[#74D7B0]/20 text-[#A7F3D0] text-xs font-bold">
                              Lunas
                            </span>
                          )}
                          {readyEarly && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F4BE4F]/20 border border-[#F4BE4F]/40 text-[#F4BE4F] text-xs font-bold">
                              <Sparkles className="w-3 h-3" aria-hidden="true" />
                              Ambil awal OK
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="mt-3 text-lg sm:text-xl font-extrabold text-white leading-snug tracking-[0.01em]">
                        {summarizeOrderItems(order, true)}
                      </p>

                      <div className="mt-4 pt-3 border-t border-[#1E5445] flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => baristaRecallOrder(order.id)}
                          className="h-9 px-3 rounded-xl bg-[#0D251E] hover:bg-[#173E33] border border-[#276654] text-[#A4DBC6] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Kembalikan</span>
                        </button>

                        {!unpaidKasir ? (
                          <button
                            type="button"
                            onClick={() => baristaCompleteOrder(order.id)}
                            className="h-9 px-4 rounded-xl bg-[#74D7B0] hover:bg-[#91E3C3] text-[#0D231D] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                            <span>Sudah diambil</span>
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-[#FDE68A]">
                            Selesaikan di Admin/Kasir
                          </span>
                        )}
                      </div>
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
