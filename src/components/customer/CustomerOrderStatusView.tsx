import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, XCircle } from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import { canCancelOrder, formatRupiah } from '../../domain/cafeLogic';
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
    currentUser,
    activeCustomerOrderId,
    setActiveCustomerOrderId,
    cancelCustomerOrder,
  } = useCafe();
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  // Show orders belonging to current customer (plus Pesanan [A] for demo continuity)
  const customerOrders = useMemo(() => {
    const email = currentUser?.email.toLowerCase();
    const matched = state.orders.filter(
      (order) =>
        (email && order.customerEmail.toLowerCase() === email) ||
        order.id === activeCustomerOrderId ||
        order.id === 'order-a'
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
  const currentStepIndex = PROGRESS_STEPS.indexOf(currentOrder.status);
  const cancellable = canCancelOrder(currentOrder.status);

  const historyByStatus = new Map(
    currentOrder.history.map((entry) => [entry.status, entry])
  );

  return (
    <div className="pb-12">
      {/* Header matching Concept Page 4 */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke menu"
            className="w-11 h-11 rounded-xl bg-white border border-[#DCE6E0] hover:border-[#0F6B54] text-[#12211B] flex items-center justify-center transition-colors focus-ring-green shrink-0"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#12211B]">
            Status pesanan
          </h1>
        </div>

        {/* Switch between customer's multiple orders if more than one exists */}
        {customerOrders.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {customerOrders.map((order) => {
              const selected = order.id === currentOrder.id;
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => {
                    setActiveCustomerOrderId(order.id);
                    setConfirmingCancel(false);
                  }}
                  className={`h-9 px-3 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors focus-ring-green ${
                    selected
                      ? 'bg-[#0F6B54] text-white'
                      : 'bg-white border border-[#DCE5DF] text-[#344940] hover:border-[#0F6B54]'
                  }`}
                >
                  Pesanan {order.code}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* Hero Status Banner matching Concept Page 4 */}
          <div
            className={`rounded-3xl p-6 text-white ${
              isCancelled ? 'bg-[#8F2330]' : 'bg-[#0F6B54]'
            }`}
          >
            <p className="text-sm font-medium text-white/85">
              Pesanan {currentOrder.code}
            </p>
            <p className="mt-1.5 text-3xl font-extrabold tracking-tight">
              {currentOrder.status}
            </p>
            <p className="mt-2 text-sm text-white/90 tabular-nums">
              {isCancelled
                ? `Slot pickup pukul ${currentOrder.slotTime} telah dikosongkan kembali`
                : `Ambil pukul ${currentOrder.slotTime} di EduCafe`}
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

        {/* Right Column: Bukti Pesanan + Cancel Action */}
        <div className="lg:col-span-5 space-y-5">
          <section
            aria-label="Bukti pesanan"
            className="rounded-2xl bg-white border border-[#E2EAE5] p-6"
          >
            <h2 className="text-base font-bold text-[#12211B]">Bukti pesanan</h2>
            <p className="mt-0.5 text-xs text-[#52665E]">
              {currentOrder.customerName} · {currentOrder.slotDateLabel},{' '}
              {currentOrder.slotTime}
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
                    Batalkan Pesanan {currentOrder.code}? Slot pickup akan langsung dikosongkan.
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
