import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Check,
  ChevronLeft,
  QrCode,
  RotateCcw,
  Sparkles,
  Star,
  Ticket,
  XCircle,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  canCancelOrder,
  canPickUpEarlyNow,
  formatCustomizationSummary,
  formatRupiah,
  getPaymentMethodLabel,
} from '../../domain/cafeLogic';
import { DEFAULT_CUSTOMER_ORDER_ID } from '../../domain/seedData';
import type { OrderRating, OrderStatus } from '../../domain/types';
import { QrCodeSvg } from '../QrCodeSvg';

interface CustomerOrderStatusViewProps {
  onBack: () => void;
  onOpenCart: () => void;
}

const PROGRESS_STEPS: OrderStatus[] = [
  'Diterima',
  'Diproses',
  'Siap diambil',
  'Selesai',
];

export function CustomerOrderStatusView({
  onBack,
  onOpenCart,
}: CustomerOrderStatusViewProps) {
  const {
    state,
    serverTime,
    currentUser,
    activeCustomerOrderId,
    setActiveCustomerOrderId,
    cancelCustomerOrder,
    reorderFromOrder,
    rateCustomerOrder,
  } = useCafe();
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [showQrTicket, setShowQrTicket] = useState(false);
  const [ratingStars, setRatingStars] = useState<OrderRating['stars']>(5);
  const [ratingComment, setRatingComment] = useState('');

  // Show orders belonging to current customer (plus default demo order for continuity)
  const customerOrders = useMemo(() => {
    const email = currentUser?.email.toLowerCase();
    const matched = state.orders.filter(
      (order) =>
        (email && order.customerEmail.toLowerCase() === email) ||
        order.id === activeCustomerOrderId ||
        order.id === DEFAULT_CUSTOMER_ORDER_ID
    );
    return matched.length > 0 ? matched : state.orders.slice(0, 1);
  }, [state.orders, currentUser, activeCustomerOrderId]);

  const currentOrder = useMemo(() => {
    return (
      customerOrders.find((o) => o.id === activeCustomerOrderId) ??
      customerOrders[0] ??
      null
    );
  }, [customerOrders, activeCustomerOrderId]);

  const readyCustomerOrders = useMemo(
    () => customerOrders.filter((o) => o.status === 'Siap diambil'),
    [customerOrders]
  );

  if (!currentOrder) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke menu"
            className="w-11 h-11 rounded-xl bg-white border border-[#DCE6E0] hover:border-[#0F6B54] text-[#12211B] flex items-center justify-center transition-colors focus-ring-green"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#12211B]">
            Pesanan saya
          </h1>
        </div>
        <div className="rounded-2xl bg-white border border-[#E2EAE5] p-10 text-center max-w-lg mx-auto">
          <p className="text-base font-bold text-[#12211B]">Belum ada pesanan</p>
          <p className="mt-1 text-sm text-[#52665E]">
            Pesanan yang kamu buat akan tampil di halaman ini secara langsung.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-5 h-11 px-5 rounded-xl bg-[#0F6B54] text-white text-sm font-semibold hover:bg-[#0B5643]"
          >
            Mulai pesan
          </button>
        </div>
      </div>
    );
  }

  const isCancelled = currentOrder.status === 'Dibatalkan';
  const isReady = currentOrder.status === 'Siap diambil';
  const isCompleted = currentOrder.status === 'Selesai';
  const isEarlyPickup = canPickUpEarlyNow(currentOrder, serverTime.minutes);
  const currentStepIndex = PROGRESS_STEPS.indexOf(currentOrder.status);
  const cancellable = canCancelOrder(currentOrder.status);

  const historyByStatus = new Map(
    currentOrder.history.map((entry) => [entry.status, entry])
  );

  const handleReorder = () => {
    const res = reorderFromOrder(currentOrder.id);
    if (res.addedCount > 0) {
      onOpenCart();
    }
  };

  const handleRatingSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    rateCustomerOrder(currentOrder.id, ratingStars, ratingComment);
    setRatingComment('');
  };

  const paymentBadgeClass =
    currentOrder.paymentStatus === 'Lunas'
      ? 'bg-[#E2F5EC] text-[#0E6A4C]'
      : currentOrder.paymentStatus === 'Refund'
        ? 'bg-[#FCEAEA] text-[#A6222B]'
        : 'bg-[#FEF4DF] text-[#9A5B06]';

  return (
    <div className="pb-12">
      {/* Header matching Concept Page 4 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke menu"
            className="w-11 h-11 rounded-xl bg-white border border-[#DCE6E0] hover:border-[#0F6B54] text-[#12211B] flex items-center justify-center transition-colors focus-ring-green shrink-0"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#12211B]">
              Status &amp; Riwayat Pesanan
            </h1>
            <p className="text-xs text-[#52665E] font-mono tabular-nums">
              Jam server {serverTime.timeLabel} · {serverTime.date}
            </p>
          </div>
        </div>

        {/* Switch between customer's multiple orders if more than one exists */}
        {customerOrders.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {customerOrders.map((order) => {
              const selected = order.id === currentOrder.id;
              const orderReady = order.status === 'Siap diambil';
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => {
                    setActiveCustomerOrderId(order.id);
                    setConfirmingCancel(false);
                    setShowQrTicket(false);
                  }}
                  className={`h-9 px-3 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors focus-ring-green inline-flex items-center gap-1.5 tabular-nums ${
                    selected
                      ? 'bg-[#0F6B54] text-white'
                      : 'bg-white border border-[#DCE5DF] text-[#344940] hover:border-[#0F6B54]'
                  }`}
                >
                  {orderReady && (
                    <span
                      aria-hidden="true"
                      className={`w-2 h-2 rounded-full ${
                        selected ? 'bg-[#A7F3D0]' : 'bg-[#16A34A]'
                      }`}
                    />
                  )}
                  <span className="font-mono">#{order.code}</span>
                  <span className="opacity-75 text-[11px]">{order.status}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Prominent In-Web Notification Banner whenever an order is "Siap diambil" */}
      {readyCustomerOrders.length > 0 && (
        <div role="status" aria-live="polite" className="mt-6 space-y-3">
          {readyCustomerOrders.map((readyOrder) => {
            const readyEntry = [...readyOrder.history]
              .reverse()
              .find((entry) => entry.status === 'Siap diambil');
            const readyEarly = canPickUpEarlyNow(readyOrder, serverTime.minutes);
            const isViewingThis = readyOrder.id === currentOrder.id;

            return (
              <div
                key={readyOrder.id}
                className="rounded-2xl bg-[#ECFDF5] border-2 border-[#0F6B54] p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-[#0F6B54] text-white flex items-center justify-center shrink-0">
                    <BellRing className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#0F6B54]">
                        Pesanan Siap Diambil
                      </span>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[#0F6B54] text-white font-mono text-sm font-extrabold tabular-nums">
                        No. {readyOrder.code}
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-white border border-[#9EC5B6] text-[#0F6B54] font-mono text-xs font-bold tabular-nums">
                        PIN {readyOrder.pickupPin}
                      </span>
                      {readyEarly && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-xs font-bold">
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          Boleh ambil lebih awal
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-[#12211B]">
                      {readyEarly
                        ? `Pesanan Nomor ${readyOrder.code} sudah selesai lebih cepat dari slot ${readyOrder.slotTime}. Kamu boleh langsung mengambilnya sekarang!`
                        : `Pesanan Nomor ${readyOrder.code} sudah menunggu di counter EduCafe. Tunjukkan nomor order & PIN saat pengambilan.`}
                    </p>
                    {readyEntry && (
                      <p className="mt-1 text-xs text-[#346151] font-mono tabular-nums">
                        Ditandai siap pukul {readyEntry.time} oleh {readyEntry.actor}
                      </p>
                    )}
                  </div>
                </div>

                {!isViewingThis && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCustomerOrderId(readyOrder.id);
                      setConfirmingCancel(false);
                    }}
                    className="h-10 px-4 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors focus-ring-green"
                  >
                    Lihat No. {readyOrder.code}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Main Content */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Hero Status Banner */}
          <div
            className={`rounded-3xl p-6 text-white ${
              isCancelled ? 'bg-[#8F2330]' : 'bg-[#0F6B54]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-white/15 text-white text-sm font-bold font-mono tabular-nums">
                  No. Order {currentOrder.code}
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-xl bg-black/20 text-white/95 text-xs font-mono font-bold tabular-nums">
                  PIN {currentOrder.pickupPin}
                </span>
              </div>
              {isEarlyPickup && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] text-[#78350F] text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Boleh diambil sekarang
                </span>
              )}
            </div>

            <p className="mt-3 text-3xl font-extrabold tracking-tight">
              {currentOrder.status}
            </p>
            <p className="mt-2 text-sm text-white/90 tabular-nums leading-relaxed">
              {isCancelled
                ? currentOrder.cancelReason
                  ? `Alasan: ${currentOrder.cancelReason}. Slot pickup ${currentOrder.slotTime} telah dikosongkan.`
                  : `Slot pickup pukul ${currentOrder.slotTime} telah dikosongkan kembali.`
                : isReady
                  ? isEarlyPickup
                    ? `Siap lebih awal sebelum jadwal ${currentOrder.slotTime}. Silakan langsung ambil di counter EduCafe dengan No. Order ${currentOrder.code}.`
                    : `Silakan ambil di counter EduCafe dengan menunjukkan No. Order ${currentOrder.code} & PIN ${currentOrder.pickupPin}.`
                  : isCompleted
                    ? `Pesanan Nomor ${currentOrder.code} sudah selesai diambil. Terima kasih telah memesan di EduCafe ITPLN!`
                    : `Jadwal pickup pukul ${currentOrder.slotTime} di EduCafe · boleh diambil lebih awal jika sudah Siap diambil.`}
            </p>
          </div>

          {/* Vertical Status Stepper */}
          <section
            aria-label="Tahapan status pesanan"
            className="rounded-2xl bg-white border border-[#E2EAE5] p-6"
          >
            {isCancelled ? (
              <div className="flex items-start gap-3.5">
                <XCircle
                  className="w-6 h-6 text-[#B91C1C] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-base font-bold text-[#12211B]">
                    Pesanan dibatalkan
                  </p>
                  <p className="mt-1 text-sm text-[#52665E]">
                    {currentOrder.cancelReason ||
                      'Pesanan dibatalkan sehingga slot pickup dan stok otomatis tersedia kembali.'}
                  </p>
                  {currentOrder.paymentStatus === 'Refund' && (
                    <p className="mt-2 inline-block px-2.5 py-1 rounded-lg bg-[#FCEAEA] text-[#A6222B] text-xs font-semibold">
                      Status pembayaran: Refund otomatis diproses
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <ol className="space-y-4">
                {PROGRESS_STEPS.map((step, index) => {
                  const completed = index <= currentStepIndex;
                  const entry = historyByStatus.get(step);
                  return (
                    <li
                      key={step}
                      className="flex items-start justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors mt-0.5 ${
                            completed
                              ? 'bg-[#0F6B54] text-white'
                              : 'border-2 border-[#CBD6D0] bg-white'
                          }`}
                          aria-hidden="true"
                        >
                          {completed && <Check className="w-4 h-4 stroke-[2.75]" />}
                        </span>
                        <div>
                          <span
                            className={`text-[15px] ${
                              completed
                                ? 'font-bold text-[#12211B]'
                                : 'font-medium text-[#6C7F77]'
                            }`}
                          >
                            {step}
                          </span>
                          {entry?.note && (
                            <p className="text-xs text-[#52665E] mt-0.5">
                              {entry.note}
                            </p>
                          )}
                        </div>
                      </div>

                      {entry && (
                        <span className="text-xs text-[#52665E] font-mono tabular-nums whitespace-nowrap shrink-0">
                          {entry.time} · {entry.actor}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          {/* Rating Card when Completed */}
          {isCompleted && (
            <section
              aria-label="Penilaian pesanan"
              className="rounded-2xl bg-white border border-[#E2EAE5] p-6"
            >
              {currentOrder.rating ? (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-[#12211B]">
                      Ulasan kamu
                    </h2>
                    <div className="flex items-center gap-0.5 text-[#F59E0B]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < currentOrder.rating!.stars ? 'fill-current' : 'opacity-25'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {currentOrder.rating.comment && (
                    <p className="mt-2 text-sm text-[#344940]">
                      “{currentOrder.rating.comment}”
                    </p>
                  )}
                  <p className="mt-1 text-xs font-mono text-[#6C7F77]">
                    Tersimpan · {currentOrder.rating.ratedAt}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleRatingSubmit} className="space-y-3">
                  <h2 className="text-base font-bold text-[#12211B]">
                    Bagaimana pesananmu hari ini?
                  </h2>
                  <div className="flex items-center gap-1.5">
                    {([1, 2, 3, 4, 5] as const).map((star) => (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Beri ${star} bintang`}
                        onClick={() => setRatingStars(star)}
                        className="p-1 text-[#F59E0B] hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`w-7 h-7 ${
                            star <= ratingStars ? 'fill-current' : 'opacity-30'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-sm font-bold text-[#12211B]">
                      {ratingStars}/5
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={140}
                    value={ratingComment}
                    onChange={(e) => setRatingComment(e.target.value)}
                    placeholder="Tulis komentar singkat (opsional)..."
                    className="w-full h-11 px-3.5 rounded-xl border border-[#D4DDD8] text-sm text-[#12211B] focus:outline-none focus:border-[#0F6B54]"
                  />
                  <button
                    type="submit"
                    className="h-10 px-5 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] text-white text-sm font-semibold transition-colors"
                  >
                    Kirim penilaian
                  </button>
                </form>
              )}
            </section>
          )}
        </div>

        {/* Right Column: Bukti Pesanan + QR Ticket + Cancel / Reorder Action */}
        <div className="lg:col-span-5 space-y-5">
          <section
            aria-label="Bukti pesanan"
            className="rounded-2xl bg-white border border-[#E2EAE5] p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#12211B]">Bukti pesanan</h2>
              <span
                className={`px-2.5 py-0.5 rounded-md text-xs font-bold ${paymentBadgeClass}`}
              >
                {currentOrder.paymentStatus}
              </span>
            </div>

            {/* Pickup Order Number & PIN Ticket Box */}
            <div className="mt-4 rounded-2xl bg-[#F2F8F5] border border-dashed border-[#9EC5B6] px-4 py-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#3B6254] inline-flex items-center gap-1.5">
                    <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
                    Nomor Order
                  </p>
                  <p className="mt-1 text-xs font-mono font-bold text-[#12211B] tabular-nums">
                    PIN Ambil: {currentOrder.pickupPin}
                  </p>
                </div>
                <span className="text-3xl sm:text-4xl font-extrabold font-mono tracking-wider text-[#0F6B54] tabular-nums">
                  {currentOrder.code}
                </span>
              </div>

              {!isCancelled && (
                <div className="mt-3 pt-3 border-t border-[#CBE4D7] flex items-center justify-between">
                  <span className="text-xs text-[#3B6254]">
                    Tunjukkan tiket saat ambil di counter
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowQrTicket((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0F6B54] hover:underline"
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    {showQrTicket ? 'Tutup QR' : 'Tampilkan QR'}
                  </button>
                </div>
              )}

              {showQrTicket && !isCancelled && (
                <div className="mt-4 flex flex-col items-center">
                  <QrCodeSvg
                    value={`EDUCAFE-PICKUP-${currentOrder.orderDate}-${currentOrder.code}-${currentOrder.pickupPin}`}
                    size={140}
                    centerBadge={currentOrder.code}
                  />
                </div>
              )}
            </div>

            <div className="mt-4 space-y-1 text-xs text-[#52665E]">
              <p>
                {currentOrder.customerName} · Slot {currentOrder.slotDateLabel},{' '}
                <span className="font-semibold text-[#12211B] tabular-nums">
                  {currentOrder.slotTime}
                </span>
              </p>
              <p>
                Metode: <strong className="text-[#12211B]">{getPaymentMethodLabel(currentOrder.paymentMethod)}</strong> ·{' '}
                <span className="font-mono">{currentOrder.orderDate}</span>
              </p>
              {currentOrder.orderNote && (
                <p className="italic text-[#0F6B54]">
                  Catatan: “{currentOrder.orderNote}”
                </p>
              )}
            </div>

            <ul className="mt-4 space-y-2.5 text-sm">
              {currentOrder.items.map((line) => {
                const customSummary = formatCustomizationSummary(line);
                return (
                  <li
                    key={line.lineKey || line.menuItemId}
                    className="flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="text-[#2D4138] font-medium">
                        {line.quantity} × {line.name}
                      </span>
                      {customSummary && (
                        <p className="text-[11px] text-[#52665E]">{customSummary}</p>
                      )}
                      {line.note && (
                        <p className="text-[11px] italic text-[#0F6B54]">
                          “{line.note}”
                        </p>
                      )}
                    </div>
                    <span className="font-medium text-[#12211B] tabular-nums shrink-0">
                      {formatRupiah(line.price * line.quantity)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 pt-3 border-t border-[#E6EFEA] space-y-1.5 text-sm">
              {currentOrder.discount > 0 && (
                <>
                  <div className="flex items-center justify-between text-[#52665E]">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatRupiah(currentOrder.subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#0F6B54] font-semibold">
                    <span>Promo ({currentOrder.voucherCode})</span>
                    <span className="tabular-nums">-{formatRupiah(currentOrder.discount)}</span>
                  </div>
                </>
              )}
              <div className="flex items-center justify-between pt-1">
                <span className="text-base font-bold text-[#12211B]">Total</span>
                <span className="text-lg font-extrabold text-[#12211B] tabular-nums">
                  {formatRupiah(currentOrder.total)}
                </span>
              </div>
            </div>
          </section>

          {/* Reorder button for completed/cancelled orders */}
          {(isCompleted || isCancelled) && (
            <button
              type="button"
              onClick={handleReorder}
              className="w-full h-12 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors focus-ring-green"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Pesan lagi menu yang sama</span>
            </button>
          )}

          {/* Cancellation Section: Strictly visible only while status === Diterima */}
          {cancellable && (
            <div className="space-y-2.5">
              {!confirmingCancel ? (
                <button
                  type="button"
                  onClick={() => setConfirmingCancel(true)}
                  className="w-full h-12 rounded-xl bg-white border-2 border-[#B42318] text-[#B42318] hover:bg-[#FEF3F2] text-[15px] font-semibold transition-colors focus-ring-green"
                >
                  Batalkan pesanan
                </button>
              ) : (
                <div className="rounded-2xl bg-[#FEF3F2] border border-[#FECDCA] p-4 space-y-3">
                  <p className="text-sm font-semibold text-[#912018]">
                    Batalkan Pesanan No. {currentOrder.code}? Slot pickup dan stok akan langsung dikembalikan
                    {currentOrder.paymentStatus === 'Lunas'
                      ? ', serta pembayaran akan ditandai Refund.'
                      : '.'}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmingCancel(false)}
                      className="h-10 rounded-xl bg-white border border-[#DCE5DF] text-sm font-semibold text-[#12211B] hover:bg-[#F5F8F6]"
                    >
                      Tidak jadi
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        cancelCustomerOrder(currentOrder.id);
                        setConfirmingCancel(false);
                      }}
                      className="h-10 rounded-xl bg-[#B42318] hover:bg-[#912018] text-white text-sm font-semibold"
                    >
                      Ya, batalkan
                    </button>
                  </div>
                </div>
              )}

              <p className="text-center text-xs text-[#52665E]">
                Tombol ini hilang setelah pesanan diproses.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
