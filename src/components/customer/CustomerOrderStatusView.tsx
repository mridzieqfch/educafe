import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Check,
  ChevronLeft,
  Clock,
  Coffee,
  MonitorPlay,
  RotateCcw,
  Sparkles,
  Star,
  Timer,
  XCircle,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  canCancelOrder,
  formatCustomizationSummary,
  formatRupiah,
  getPaymentMethodLabel,
} from '../../domain/cafeLogic';
import type { OrderRating, OrderStatus } from '../../domain/types';
import { QrCodeSvg } from '../QrCodeSvg';

interface CustomerOrderStatusViewProps {
  onBack: () => void;
  onOpenCart: () => void;
}

const STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'Diterima', label: 'Diterima' },
  { status: 'Diproses', label: 'Diracik' },
  { status: 'Siap diambil', label: 'Siap Diambil' },
  { status: 'Selesai', label: 'Selesai' },
];

export function CustomerOrderStatusView({
  onBack,
  onOpenCart,
}: CustomerOrderStatusViewProps) {
  const {
    state,
    myOrderIds,
    activeOrderId,
    setActiveOrderId,
    cancelMyOrder,
    reorderFromOrder,
    rateOrder,
    switchRole,
  } = useCafe();

  const [confirmCancel, setConfirmCancel] = useState(false);
  const [stars, setStars] = useState<OrderRating['stars']>(5);
  const [comment, setComment] = useState('');

  const myOrderIdSet = useMemo(() => new Set(myOrderIds), [myOrderIds]);
  const myOrders = useMemo(
    () => state.orders.filter((o) => myOrderIdSet.has(o.id)),
    [state.orders, myOrderIdSet]
  );

  const currentOrder = useMemo(
    () => myOrders.find((o) => o.id === activeOrderId) ?? myOrders[0] ?? null,
    [myOrders, activeOrderId]
  );

  if (!currentOrder) {
    return (
      <div className="max-w-lg mx-auto py-8 text-center">
        <div className="rounded-3xl bg-white border border-[#E2EAE5] p-10 shadow-2xs">
          <div className="w-14 h-14 rounded-2xl bg-[#EEF6F2] text-[#0F6B54] flex items-center justify-center mx-auto">
            <Coffee className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-[#111F19]">Belum ada pesanan</h1>
          <p className="mt-1.5 text-sm text-[#52665E]">
            Pesanan yang kamu buat akan tampil di sini lengkap dengan nomor antrean, QR pickup,
            dan status real-time dari Barista.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-6 h-11 px-6 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] text-white text-sm font-bold transition-colors"
          >
            Pesan Sekarang
          </button>
        </div>
      </div>
    );
  }

  const isCancelled = currentOrder.status === 'Dibatalkan';
  const isReady = currentOrder.status === 'Siap diambil';
  const isCompleted = currentOrder.status === 'Selesai';
  const stepIdx = STEPS.findIndex((s) => s.status === currentOrder.status);
  const savedMins = Math.max(
    0,
    state.manualBaselineMinutes - currentOrder.estimatedWaitMinutes
  );

  const queueAhead = state.orders.filter(
    (o) =>
      o.id !== currentOrder.id &&
      (o.status === 'Diterima' || o.status === 'Diproses') &&
      o.createdAt < currentOrder.createdAt
  ).length;

  const statusHero = isReady
    ? {
        bg: 'from-[#0A5A44] to-[#118261]',
        badge: 'SIAP DIAMBIL',
        title: 'Pesananmu sudah siap di counter!',
        subtitle: `Langsung ambil di Pickup Counter EduCafe tanpa antre kasir. Tunjukkan nomor ${currentOrder.code} & PIN ${currentOrder.pickupPin}.`,
      }
    : currentOrder.status === 'Diproses'
      ? {
          bg: 'from-[#1D4E42] to-[#0F6B54]',
          badge: 'SEDANG DIRACIK BARISTA',
          title: 'Barista sedang menyiapkan pesananmu',
          subtitle: `Sebentar lagi selesai! Kamu akan mendapat notifikasi begitu siap diambil.`,
        }
      : isCompleted
        ? {
            bg: 'from-[#1E293B] to-[#334155]',
            badge: 'SELESAI',
            title: 'Pesanan sudah diambil. Selamat menikmati!',
            subtitle: 'Terima kasih sudah memesan lewat web EduCafe ITPLN.',
          }
        : isCancelled
          ? {
              bg: 'from-[#7F1D1D] to-[#991B1B]',
              badge: 'DIBATALKAN',
              title: 'Pesanan ini telah dibatalkan',
              subtitle: currentOrder.cancelReason ?? 'Pesanan dibatalkan sebelum diproses.',
            }
          : {
              bg: 'from-[#0F513F] to-[#136F58]',
              badge: 'PESANAN DITERIMA',
              title: 'Pesanan masuk ke antrean Barista',
              subtitle:
                queueAhead > 0
                  ? `Ada ${queueAhead} pesanan di depanmu · Estimasi siap ~${currentOrder.estimatedWaitMinutes} menit.`
                  : `Kamu di antrean terdepan · Estimasi siap ~${currentOrder.estimatedWaitMinutes} menit.`,
            };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke menu"
            className="w-10 h-10 rounded-xl bg-white border border-[#DCE6E0] hover:border-[#0F6B54] text-[#111F19] flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#111F19]">
              Status Pesanan
            </h1>
            <p className="text-xs sm:text-sm text-[#52665E]">
              Pembaruan otomatis secara real-time dari layar Barista.
            </p>
          </div>
        </div>

        {/* Helpful Presentation Shortcut to Barista Screen */}
        {!isCompleted && !isCancelled && (
          <button
            type="button"
            onClick={() => switchRole('barista')}
            className="h-9 px-3.5 rounded-xl bg-[#182227] hover:bg-[#233138] text-[#F4BE4F] text-xs font-bold inline-flex items-center gap-2 transition-colors"
          >
            <MonitorPlay className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Proses di Layar Barista</span>
          </button>
        )}
      </div>

      {/* Switch between multiple orders placed by this device */}
      {myOrders.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {myOrders.map((ord) => {
            const active = ord.id === currentOrder.id;
            return (
              <button
                key={ord.id}
                type="button"
                onClick={() => {
                  setActiveOrderId(ord.id);
                  setConfirmCancel(false);
                }}
                className={`shrink-0 px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-2 transition-all ${
                  active
                    ? 'border-[#0F6B54] bg-[#0F6B54] text-white'
                    : 'border-[#DCE6E0] bg-white text-[#2E423A] hover:border-[#0F6B54]'
                }`}
              >
                <span className="font-mono">{ord.code}</span>
                <span className={active ? 'text-[#C7F3E0]' : 'text-[#60756C]'}>· {ord.status}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Status Card + Stepper + Order Details */}
        <div className="lg:col-span-7 space-y-5">
          {/* Status Hero Banner */}
          <div className={`rounded-3xl bg-gradient-to-br ${statusHero.bg} text-white p-6 shadow-sm`}>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-extrabold tracking-wider">
                {isReady ? (
                  <BellRing className="w-3.5 h-3.5 text-[#FCD34D]" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-[#A7F3D0]" aria-hidden="true" />
                )}
                {statusHero.badge}
              </span>
              <span className="text-xs font-semibold text-white/80">
                {currentOrder.pickupLabel}
              </span>
            </div>

            <h2 className="mt-3 text-xl sm:text-2xl font-extrabold leading-snug">
              {statusHero.title}
            </h2>
            <p className="mt-1.5 text-sm text-white/85 leading-relaxed">{statusHero.subtitle}</p>

            {/* Stepper */}
            {!isCancelled && (
              <div className="mt-6 grid grid-cols-4 gap-2">
                {STEPS.map((step, idx) => {
                  const done = stepIdx >= idx;
                  const current = stepIdx === idx;
                  return (
                    <div key={step.status} className="space-y-1.5">
                      <div
                        className={`h-1.5 rounded-full transition-all ${
                          done ? 'bg-[#A7F3D0]' : 'bg-white/20'
                        }`}
                      />
                      <div className="flex items-center gap-1">
                        {done && (
                          <Check className="w-3 h-3 text-[#A7F3D0] shrink-0" aria-hidden="true" />
                        )}
                        <span
                          className={`text-[11px] leading-tight ${
                            current
                              ? 'font-extrabold text-white'
                              : done
                                ? 'font-semibold text-white/85'
                                : 'text-white/50'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Efficiency Metric Banner (FlexSim Study Tie-In) */}
          {!isCancelled && (
            <div className="rounded-2xl bg-[#ECF7F2] border border-[#C7E5D7] px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#0F6B54] text-white flex items-center justify-center shrink-0">
                  <Timer className="w-4.5 h-4.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs sm:text-sm font-extrabold text-[#0B4D3C]">
                    Lebih cepat ~{savedMins} menit dari antrean manual
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#376354]">
                    Estimasi web ~{currentOrder.estimatedWaitMinutes} menit vs observasi antre manual{' '}
                    {state.manualBaselineMinutes} menit.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Items & Receipt */}
          <div className="rounded-3xl bg-white border border-[#E2EAE5] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#111F19]">Rincian Struk</h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  currentOrder.paymentStatus === 'Lunas'
                    ? 'bg-[#E2F5EC] text-[#0E6A4C]'
                    : currentOrder.paymentStatus === 'Refund'
                      ? 'bg-[#FEE2E2] text-[#B91C1C]'
                      : 'bg-[#FEF3C7] text-[#92400E]'
                }`}
              >
                {currentOrder.paymentStatus} ·{' '}
                {getPaymentMethodLabel(currentOrder.paymentMethod, currentOrder.ewalletProvider)}
              </span>
            </div>

            <div className="divide-y divide-[#EEF3F0]">
              {currentOrder.items.map((item) => {
                const summary = formatCustomizationSummary(item);
                return (
                  <div key={item.lineKey} className="py-2.5 flex justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-bold text-[#111F19]">
                        {item.quantity}x {item.name}
                      </p>
                      {summary && <p className="text-xs text-[#5A6E66] mt-0.5">{summary}</p>}
                    </div>
                    <span className="font-bold text-[#111F19] tabular-nums shrink-0">
                      {formatRupiah(item.price * item.quantity)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#E6EFEA] space-y-1.5 text-sm">
              <div className="flex justify-between text-[#52665E]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatRupiah(currentOrder.subtotal)}</span>
              </div>
              {currentOrder.discount > 0 && (
                <div className="flex justify-between text-[#0E6A4C]">
                  <span>Diskon ({currentOrder.voucherCode})</span>
                  <span className="font-bold tabular-nums">
                    -{formatRupiah(currentOrder.discount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between font-extrabold text-base text-[#111F19] pt-1">
                <span>Total</span>
                <span className="text-[#0F6B54] tabular-nums">
                  {formatRupiah(currentOrder.total)}
                </span>
              </div>
            </div>

            {/* Timeline Log */}
            <div className="pt-3 border-t border-[#E6EFEA]">
              <p className="text-xs font-bold text-[#52665E] mb-2">Riwayat Status</p>
              <div className="space-y-2">
                {currentOrder.history.map((h, i) => (
                  <div key={`${h.status}-${i}`} className="flex items-start gap-2.5 text-xs">
                    <span className="font-mono font-bold text-[#0F6B54] tabular-nums shrink-0 mt-0.5">
                      {h.time}
                    </span>
                    <div className="text-[#2D4038]">
                      <span className="font-bold">{h.status}</span>
                      <span className="text-[#6B8077]"> · {h.actor}</span>
                      {h.note && <p className="text-[11px] text-[#5B7068]">{h.note}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Rating Form when Completed */}
          {isCompleted && !currentOrder.rating && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                rateOrder(currentOrder.id, stars, comment);
                setComment('');
              }}
              className="rounded-3xl bg-white border border-[#E2EAE5] p-5 space-y-3"
            >
              <h3 className="text-sm font-extrabold text-[#111F19]">
                Bagaimana pengalaman pesan lewat web EduCafe?
              </h3>
              <div className="flex items-center gap-1.5">
                {([1, 2, 3, 4, 5] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setStars(n)}
                    className="p-1"
                    aria-label={`Beri ${n} bintang`}
                  >
                    <Star
                      className={`w-7 h-7 transition-colors ${
                        n <= stars
                          ? 'fill-[#F59E0B] text-[#F59E0B]'
                          : 'text-[#CBD5E1] hover:text-[#F59E0B]'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Tulis komentar singkat (opsional)..."
                className="w-full h-10 px-3.5 rounded-xl border border-[#DCE6E0] text-sm focus:outline-none focus:border-[#0F6B54]"
              />
              <button
                type="submit"
                className="h-10 px-5 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] text-white text-xs font-bold"
              >
                Kirim Ulasan
              </button>
            </form>
          )}

          {currentOrder.rating && (
            <div className="rounded-2xl bg-white border border-[#E2EAE5] p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#0F6B54]">Ulasanmu terkirim</p>
                {currentOrder.rating.comment && (
                  <p className="text-sm text-[#111F19] mt-0.5">
                    &ldquo;{currentOrder.rating.comment}&rdquo;
                  </p>
                )}
              </div>
              <span className="inline-flex items-center gap-1 font-extrabold text-sm text-[#D97706] shrink-0">
                <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
                {currentOrder.rating.stars}/5
              </span>
            </div>
          )}
        </div>

        {/* Right: Digital Pickup Ticket + Actions */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-white border border-[#DCE6E0] p-6 text-center shadow-xs space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#5A6E66]">
                Nomor Antrean Pickup
              </p>
              <p className="mt-1 text-4xl font-black font-mono tracking-tight text-[#0F6B54] tabular-nums">
                {currentOrder.code}
              </p>
              <p className="mt-1 text-sm font-bold text-[#111F19]">
                {currentOrder.customerName}
                {currentOrder.customerUnit && (
                  <span className="font-normal text-[#5A6E66]">
                    {' '}
                    · {currentOrder.customerUnit}
                  </span>
                )}
              </p>
            </div>

            {!isCancelled && (
              <>
                <div className="flex justify-center">
                  <QrCodeSvg
                    value={`EDUCAFE-PICKUP|${currentOrder.code}|PIN:${currentOrder.pickupPin}`}
                    size={164}
                    centerBadge={currentOrder.code}
                  />
                </div>

                <div className="rounded-2xl bg-[#F4F8F6] border border-[#E2ECE6] py-3 px-4 flex items-center justify-between">
                  <div className="text-left">
                    <span className="block text-[11px] font-semibold text-[#5A6E66]">
                      PIN Pengambilan
                    </span>
                    <span className="font-mono text-lg font-extrabold tracking-widest text-[#111F19]">
                      {currentOrder.pickupPin}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[11px] font-semibold text-[#5A6E66]">
                      Target Ambil
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-extrabold text-[#0F6B54] tabular-nums">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {currentOrder.pickupTime} WIB
                    </span>
                  </div>
                </div>
              </>
            )}

            <div className="pt-2 space-y-2">
              <button
                type="button"
                onClick={() => {
                  const count = reorderFromOrder(currentOrder.id);
                  if (count > 0) onOpenCart();
                }}
                className="w-full h-11 rounded-xl bg-[#EEF6F2] hover:bg-[#DFEFE6] text-[#0F6B54] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Pesan Menu Ini Lagi</span>
              </button>

              {canCancelOrder(currentOrder.status) && !confirmCancel && (
                <button
                  type="button"
                  onClick={() => setConfirmCancel(true)}
                  className="w-full h-10 rounded-xl border border-[#F5D0D0] text-[#B91C1C] hover:bg-[#FEF2F2] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Batalkan Pesanan</span>
                </button>
              )}

              {confirmCancel && canCancelOrder(currentOrder.status) && (
                <div className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-left space-y-2">
                  <p className="text-xs font-bold text-[#991B1B]">
                    Yakin batalkan pesanan {currentOrder.code}?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        cancelMyOrder(currentOrder.id);
                        setConfirmCancel(false);
                      }}
                      className="flex-1 h-9 rounded-lg bg-[#DC2626] text-white text-xs font-bold"
                    >
                      Ya, Batalkan
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmCancel(false)}
                      className="flex-1 h-9 rounded-lg bg-white border border-[#E5E7EB] text-xs font-bold text-[#374151]"
                    >
                      Tidak
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
