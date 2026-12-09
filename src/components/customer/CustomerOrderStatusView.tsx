import React, { useMemo, useState } from 'react';
import { BellRing, Check, ChevronLeft, Sparkles, Ticket, XCircle } from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  canCancelOrder,
  canPickUpEarlyNow,
  formatRupiah,
} from '../../domain/cafeLogic';
import { DEFAULT_CUSTOMER_ORDER_ID } from '../../domain/seedData';
import type { OrderStatus } from '../../domain/types';

interface CustomerOrderStatusViewProps {
  onBack: () => void;
}

const PROGRESS_STEPS: OrderStatus[] = [
  'Diterima',
  'Diproses',
  'Siap diambil',
  'Selesai',
];

export function CustomerOrderStatusView({ onBack }: CustomerOrderStatusViewProps) {
  const {
    state,
    serverTime,
    currentUser,
    activeCustomerOrderId,
    setActiveCustomerOrderId,
    cancelCustomerOrder,
  } = useCafe();
  const [confirmingCancel, setConfirmingCancel] = useState(false);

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

  // All customer orders that have transitioned to "Siap diambil"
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
            Status pesanan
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
  const isEarlyPickup = canPickUpEarlyNow(currentOrder, serverTime.minutes);
  const currentStepIndex = PROGRESS_STEPS.indexOf(currentOrder.status);
  const cancellable = canCancelOrder(currentOrder.status);

  const historyByStatus = new Map(
    currentOrder.history.map((entry) => [entry.status, entry])
  );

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
              Status pesanan
            </h1>
            <p className="text-xs text-[#52665E] font-mono tabular-nums">
              Jam server {serverTime.timeLabel} · {serverTime.date}
            </p>
          </div>
        </div>

        {/* Switch between customer's multiple orders if more than one exists */}
        {customerOrders.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto">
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
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Prominent In-Web Notification Banner whenever an order is "Siap diambil" */}
      {readyCustomerOrders.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="mt-6 space-y-3"
        >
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
                        : `Pesanan Nomor ${readyOrder.code} sudah menunggu di counter EduCafe. Tunjukkan nomor order saat pengambilan.`}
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
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-white/15 text-white text-sm font-bold font-mono tabular-nums">
                No. Order {currentOrder.code}
              </span>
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
                ? `Slot pickup pukul ${currentOrder.slotTime} telah dikosongkan kembali.`
                : isReady
                  ? isEarlyPickup
                    ? `Siap lebih awal sebelum jadwal ${currentOrder.slotTime}. Silakan langsung ambil di counter EduCafe dengan Nomor Order ${currentOrder.code}.`
                    : `Silakan ambil di counter EduCafe dengan menunjukkan Nomor Order ${currentOrder.code}.`
                  : currentOrder.status === 'Selesai'
                    ? `Pesanan Nomor ${currentOrder.code} sudah selesai diambil.`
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
                    Pesanan ini dibatalkan sebelum diproses sehingga slot pickup otomatis tersedia kembali.
                  </p>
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
                      className="flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5">
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            completed
                              ? 'bg-[#0F6B54] text-white'
                              : 'border-2 border-[#CBD6D0] bg-white'
                          }`}
                          aria-hidden="true"
                        >
                          {completed && <Check className="w-4 h-4 stroke-[2.75]" />}
                        </span>
                        <span
                          className={`text-[15px] ${
                            completed
                              ? 'font-bold text-[#12211B]'
                              : 'font-medium text-[#6C7F77]'
                          }`}
                        >
                          {step}
                        </span>
                      </div>

                      {entry && (
                        <span className="text-xs text-[#52665E] font-mono tabular-nums">
                          {entry.time} · {entry.actor}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        {/* Right Column: Bukti Pesanan (with Prominent Nomor Order) + Cancel Action */}
        <div className="lg:col-span-5 space-y-5">
          <section
            aria-label="Bukti pesanan"
            className="rounded-2xl bg-white border border-[#E2EAE5] p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#12211B]">Bukti pesanan</h2>
              <span className="text-xs font-mono text-[#52665E] tabular-nums">
                {currentOrder.orderDate}
              </span>
            </div>

            {/* Pickup Order Number Ticket Box */}
            <div className="mt-4 rounded-2xl bg-[#F2F8F5] border border-dashed border-[#9EC5B6] px-4 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#3B6254] inline-flex items-center gap-1.5">
                  <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
                  Nomor Order
                </p>
                <p className="mt-1 text-xs text-[#52665E]">
                  Tunjukkan saat mengambil pesanan
                </p>
              </div>
              <span className="text-3xl sm:text-4xl font-extrabold font-mono tracking-wider text-[#0F6B54] tabular-nums">
                {currentOrder.code}
              </span>
            </div>

            <p className="mt-4 text-xs text-[#52665E]">
              {currentOrder.customerName} · Slot {currentOrder.slotDateLabel},{' '}
              <span className="font-semibold text-[#12211B] tabular-nums">
                {currentOrder.slotTime}
              </span>
            </p>

            <ul className="mt-4 space-y-2.5 text-sm">
              {currentOrder.items.map((line) => (
                <li
                  key={line.menuItemId}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="text-[#2D4138]">
                    {line.quantity} × {line.name}
                  </span>
                  <span className="font-medium text-[#12211B] tabular-nums shrink-0">
                    {formatRupiah(line.price * line.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 pt-4 border-t border-[#E6EFEA] flex items-center justify-between">
              <span className="text-base font-bold text-[#12211B]">Total</span>
              <span className="text-lg font-extrabold text-[#12211B] tabular-nums">
                {formatRupiah(currentOrder.total)}
              </span>
            </div>
          </section>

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
                    Batalkan Pesanan No. {currentOrder.code}? Slot pickup akan langsung dikosongkan.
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
