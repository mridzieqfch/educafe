import React, { useMemo } from 'react';
import {
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  LogOut,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  formatCustomizationSummary,
  formatTimeFromDate,
  getBaristaBatchSummary,
  getEarlyPickupInfo,
} from '../../domain/cafeLogic';
import type { Order } from '../../domain/types';

export function BaristaQueueView() {
  const { state, now, soundEnabled, toggleSound, updateOrderStatus, logoutStaff } = useCafe();

  const { masuk, diracik, siap } = useMemo(() => {
    const sortByCreated = (a: Order, b: Order) => a.createdAt - b.createdAt;
    return {
      masuk: state.orders.filter((o) => o.status === 'Diterima').sort(sortByCreated),
      diracik: state.orders.filter((o) => o.status === 'Diproses').sort(sortByCreated),
      siap: state.orders
        .filter((o) => o.status === 'Siap diambil')
        .sort((a, b) => b.createdAt - a.createdAt),
    };
  }, [state.orders]);

  const batchSummary = useMemo(
    () => getBaristaBatchSummary([...masuk, ...diracik]),
    [masuk, diracik]
  );

  return (
    <div className="min-h-screen bg-[#0D1317] text-[#F1F5F9]">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
        {/* Top KDS Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#1E2A31]">
          <div className="flex items-center gap-3.5">
            <span className="w-11 h-11 rounded-2xl bg-[#F4BE4F]/15 border border-[#F4BE4F]/35 text-[#F4BE4F] flex items-center justify-center shrink-0">
              <Coffee className="w-5.5 h-5.5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Layar Antrean Barista
              </h1>
              <p className="text-xs sm:text-sm text-[#94A3B8]">
                Menandai &ldquo;Siap Diambil&rdquo; lebih cepat sebelum 15 menit otomatis mengirim
                notifikasi siap lebih awal ke pelanggan.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="h-10 px-3.5 rounded-xl bg-[#161F25] border border-[#28363F] text-sm font-bold text-[#74D7B0] inline-flex items-center gap-2 tabular-nums">
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>{formatTimeFromDate(now)} WIB</span>
            </div>

            <button
              type="button"
              onClick={toggleSound}
              className={`h-10 px-3.5 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                soundEnabled
                  ? 'bg-[#122B24] border-[#215948] text-[#74D7B0]'
                  : 'bg-[#161F25] border-[#28363F] text-[#94A3B8]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{soundEnabled ? 'Bel Aktif' : 'Bel Mati'}</span>
            </button>

            <button
              type="button"
              onClick={logoutStaff}
              className="h-10 px-3.5 rounded-xl bg-[#1A2429] hover:bg-[#2A1C1E] border border-[#2F3E46] hover:border-[#7F1D1D] text-[#E2E8F0] hover:text-[#FCA5A5] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </header>

        {/* Batch Prep Summary Bar */}
        {batchSummary.length > 0 && (
          <div className="rounded-2xl bg-[#141D22] border border-[#24323A] px-4 py-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#F4BE4F] mr-1">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Ringkasan Racik:
            </span>
            {batchSummary.map((b) => (
              <span
                key={b.label}
                className="px-2.5 py-1 rounded-lg bg-[#1E2B32] border border-[#2E404A] text-xs font-semibold text-[#E2E8F0] tabular-nums"
              >
                <strong className="text-[#74D7B0]">{b.quantity}x</strong> {b.label}
              </span>
            ))}
          </div>
        )}

        {/* 3-Column Real-Time KDS Kanban */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Column 1: Antrean Masuk */}
          <section className="rounded-3xl bg-[#131B20] border border-[#223038] p-4 space-y-3.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                <h2 className="text-base font-extrabold text-white">Antrean Masuk</h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#F59E0B]/15 text-[#FCD34D] text-xs font-extrabold tabular-nums">
                {masuk.length}
              </span>
            </div>

            {masuk.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#26353E] p-8 text-center text-xs text-[#64748B]">
                Belum ada pesanan baru masuk.
              </div>
            ) : (
              <div className="space-y-3">
                {masuk.map((order) => (
                  <OrderTicketCard
                    key={order.id}
                    order={order}
                    accent="amber"
                    primaryAction={
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'Diproses', 'Barista')}
                        className="w-full h-11 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#111827] text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                        <span>Mulai Buat</span>
                      </button>
                    }
                  />
                ))}
              </div>
            )}
          </section>

          {/* Column 2: Sedang Diracik */}
          <section className="rounded-3xl bg-[#131B20] border border-[#223038] p-4 space-y-3.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8] animate-pulse" />
                <h2 className="text-base font-extrabold text-white">Sedang Diracik</h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#38BDF8]/15 text-[#7DD3FC] text-xs font-extrabold tabular-nums">
                {diracik.length}
              </span>
            </div>

            {diracik.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#26353E] p-8 text-center text-xs text-[#64748B]">
                Tidak ada pesanan yang sedang diracik.
              </div>
            ) : (
              <div className="space-y-3">
                {diracik.map((order) => (
                  <OrderTicketCard
                    key={order.id}
                    order={order}
                    accent="sky"
                    primaryAction={
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'Siap diambil', 'Barista')}
                        className="w-full h-11 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#052E22] text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <BellRing className="w-4 h-4" aria-hidden="true" />
                        <span>Tandai Siap Diambil</span>
                      </button>
                    }
                  />
                ))}
              </div>
            )}
          </section>

          {/* Column 3: Siap Diambil */}
          <section className="rounded-3xl bg-[#131B20] border border-[#223038] p-4 space-y-3.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
                <h2 className="text-base font-extrabold text-white">Siap Diambil</h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#6EE7B7] text-xs font-extrabold tabular-nums">
                {siap.length}
              </span>
            </div>

            {siap.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#26353E] p-8 text-center text-xs text-[#64748B]">
                Belum ada pesanan menunggu diambil di counter.
              </div>
            ) : (
              <div className="space-y-3">
                {siap.map((order) => (
                  <OrderTicketCard
                    key={order.id}
                    order={order}
                    now={now}
                    accent="emerald"
                    showPin
                    primaryAction={
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'Diproses', 'Barista')}
                          title="Kembalikan ke sedang diracik"
                          aria-label="Kembalikan ke sedang diracik"
                          className="h-11 w-11 rounded-xl bg-[#1E2B32] hover:bg-[#2A3B45] text-[#CBD5E1] flex items-center justify-center shrink-0 transition-colors"
                        >
                          <RotateCcw className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'Selesai', 'Barista')}
                          className="flex-1 h-11 rounded-xl bg-white hover:bg-[#E2E8F0] text-[#0F172A] text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#059669]" aria-hidden="true" />
                          <span>Sudah Diambil</span>
                        </button>
                      </div>
                    }
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function OrderTicketCard({
  order,
  now,
  accent,
  showPin = false,
  primaryAction,
}: {
  order: Order;
  now?: Date;
  accent: 'amber' | 'sky' | 'emerald';
  showPin?: boolean;
  primaryAction: React.ReactNode;
}) {
  const earlyInfo = now ? getEarlyPickupInfo(order, now) : { isEarly: false, minutesEarlier: 0 };
  const borderClass =
    accent === 'amber'
      ? 'border-[#3B3019]'
      : accent === 'sky'
        ? 'border-[#1C3D52]'
        : 'border-[#1B493A]';

  const codeClass =
    accent === 'amber'
      ? 'bg-[#F59E0B]/15 text-[#FCD34D]'
      : accent === 'sky'
        ? 'bg-[#38BDF8]/15 text-[#7DD3FC]'
        : 'bg-[#10B981]/15 text-[#6EE7B7]';

  return (
    <article className={`rounded-2xl bg-[#1A242A] border ${borderClass} p-4 space-y-3.5 shadow-sm`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2 py-0.5 rounded-lg text-base font-extrabold tabular-nums ${codeClass}`}>
              {order.code}
            </span>
            <span className="text-xs font-semibold text-[#94A3B8]">{order.pickupTime} WIB</span>
            {earlyInfo.isEarly && (
              <span className="px-1.5 py-0.5 rounded-md bg-[#10B981]/20 text-[#6EE7B7] text-[10px] font-bold">
                Siap Lebih Awal
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm font-bold text-white leading-snug">
            {order.customerName}
            {order.customerUnit && (
              <span className="font-normal text-[#94A3B8]"> · {order.customerUnit}</span>
            )}
          </p>
        </div>

        <div className="text-right shrink-0">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
              order.paymentStatus === 'Lunas'
                ? 'bg-[#10B981]/15 text-[#6EE7B7]'
                : 'bg-[#F59E0B]/15 text-[#FCD34D]'
            }`}
          >
            {order.paymentStatus === 'Lunas' && <Check className="w-3 h-3" aria-hidden="true" />}
            {order.paymentStatus}
          </span>
          {showPin && (
            <p className="mt-1 text-xs font-extrabold text-[#F4BE4F] tabular-nums">
              PIN {order.pickupPin}
            </p>
          )}
        </div>
      </div>

      {/* Line Items */}
      <ul className="space-y-2 py-2.5 border-y border-[#26343D]">
        {order.items.map((item) => {
          const custom = formatCustomizationSummary(item);
          return (
            <li key={item.lineKey} className="text-sm">
              <div className="flex items-baseline gap-2">
                <span className="font-extrabold text-[#74D7B0] tabular-nums">
                  {item.quantity}x
                </span>
                <span className="font-bold text-white">{item.name}</span>
              </div>
              {custom && <p className="pl-6 text-xs text-[#CBD5E1] mt-0.5">{custom}</p>}
            </li>
          );
        })}
      </ul>

      {order.orderNote && (
        <p className="text-xs text-[#FDE68A] bg-[#2C2415] border border-[#47381D] rounded-xl px-3 py-2">
          Catatan: {order.orderNote}
        </p>
      )}

      {primaryAction}
    </article>
  );
}
