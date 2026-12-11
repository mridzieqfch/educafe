import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  Clock,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  calculateCartTotal,
  evaluateVoucher,
  formatCustomizationSummary,
  formatMinutesAsTime,
  formatRupiah,
  getEarliestPickupSlotMinutes,
  getPaymentMethodLabel,
  getSlotAvailability,
  getTotalQtyInCartForProduct,
  getUnitPriceWithAddons,
  getVariantBasePrice,
  sortPickupSlots,
} from '../../domain/cafeLogic';
import type { PaymentMethod } from '../../domain/types';
import { QrCodeSvg } from '../QrCodeSvg';

interface CustomerCartViewProps {
  onBack: () => void;
  onOrderConfirmed: () => void;
}

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'qris',
    label: 'QRIS EduCafe',
    desc: 'Scan & verifikasi instan',
    icon: QrCode,
  },
  {
    id: 'ewallet',
    label: 'E-Wallet',
    desc: 'GoPay / OVO / Dana',
    icon: Wallet,
  },
  {
    id: 'kasir',
    label: 'Bayar di Kasir',
    desc: 'Tunai saat ambil pesanan',
    icon: CreditCard,
  },
];

export function CustomerCartView({
  onBack,
  onOrderConfirmed,
}: CustomerCartViewProps) {
  const { state, serverTime, cart, updateCartQty, removeCartItem, placeOrder } = useCafe();

  const sortedSlots = useMemo(() => sortPickupSlots(state.slots), [state.slots]);

  const slotEntries = useMemo(() => {
    return sortedSlots.map((slot) => ({
      slot,
      availability: getSlotAvailability(
        slot,
        state.orders,
        serverTime.minutes,
        state.minLeadMinutes,
        state.storeStatus.isOpen
      ),
    }));
  }, [
    sortedSlots,
    state.orders,
    serverTime.minutes,
    state.minLeadMinutes,
    state.storeStatus.isOpen,
  ]);

  const earliestSelectableSlot = useMemo(
    () => slotEntries.find((entry) => entry.availability.isSelectable)?.slot ?? null,
    [slotEntries]
  );

  const earliestSlotMinutes = getEarliestPickupSlotMinutes(
    serverTime.minutes,
    state.minLeadMinutes
  );
  const earliestSlotTimeLabel =
    earliestSlotMinutes >= 1440 ? 'Besok' : formatMinutesAsTime(earliestSlotMinutes);

  const [selectedSlotId, setSelectedSlotId] = useState<string>(
    () => earliestSelectableSlot?.id ?? ''
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qris');
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucherCode, setAppliedVoucherCode] = useState<string>('');
  const [voucherMessage, setVoucherMessage] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);
  const [orderNote, setOrderNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Simulated QRIS / E-Wallet Payment Modal
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentSecondsLeft, setPaymentSecondsLeft] = useState(300);

  useEffect(() => {
    if (!paymentModalOpen) return;
    setPaymentSecondsLeft(300);
    const interval = window.setInterval(() => {
      setPaymentSecondsLeft((sec) => (sec > 0 ? sec - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [paymentModalOpen]);

  const detailedItems = useMemo(() => {
    const map = new Map(state.menuItems.map((m) => [m.id, m]));
    return cart
      .map((entry) => {
        const product = map.get(entry.menuItemId);
        if (!product) return null;
        const basePrice = getVariantBasePrice(product, entry.temperature);
        const unitPrice = getUnitPriceWithAddons(basePrice, entry.addons);
        const totalProductInCart = getTotalQtyInCartForProduct(cart, product.id);
        return { entry, product, unitPrice, totalProductInCart };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [cart, state.menuItems]);

  const subtotal = calculateCartTotal(cart, state.menuItems);

  const voucherEval = useMemo(
    () => evaluateVoucher(appliedVoucherCode, subtotal, state.vouchers),
    [appliedVoucherCode, subtotal, state.vouchers]
  );
  const discount = voucherEval.valid ? voucherEval.discount : 0;
  const finalTotal = Math.max(0, subtotal - discount);

  const activeVouchers = useMemo(
    () => state.vouchers.filter((v) => v.isActive),
    [state.vouchers]
  );

  const activeEntry = slotEntries.find((e) => e.slot.id === selectedSlotId) ?? null;
  const activeSlot = activeEntry?.slot ?? null;
  const isSelectedSlotAvailable = activeEntry?.availability.isSelectable ?? false;

  const applyVoucherCode = (rawCode: string) => {
    const trimmed = rawCode.trim().toUpperCase();
    setVoucherInput(trimmed);
    if (!trimmed) {
      setAppliedVoucherCode('');
      setVoucherMessage(null);
      return;
    }
    const evalResult = evaluateVoucher(trimmed, subtotal, state.vouchers);
    if (!evalResult.valid) {
      setAppliedVoucherCode('');
      setVoucherMessage({
        type: 'error',
        text: evalResult.error ?? 'Kode promo tidak valid.',
      });
      return;
    }
    setAppliedVoucherCode(evalResult.voucher!.code);
    setVoucherMessage({
      type: 'success',
      text: `Promo ${evalResult.voucher!.code} diterapkan (-${formatRupiah(evalResult.discount)})`,
    });
  };

  const finalizeOrder = () => {
    const result = placeOrder({
      slotId: selectedSlotId,
      paymentMethod,
      voucherCode: voucherEval.valid ? appliedVoucherCode : undefined,
      orderNote,
    });
    if (result.error) {
      setPaymentModalOpen(false);
      setError(result.error);
      return;
    }
    setPaymentModalOpen(false);
    setError(null);
    onOrderConfirmed();
  };

  const handleConfirmClick = () => {
    if (!state.storeStatus.isOpen) {
      setError(state.storeStatus.closedMessage);
      return;
    }
    if (!selectedSlotId) {
      setError('Pilih jadwal pickup yang tersedia terlebih dahulu.');
      return;
    }
    if (activeEntry && !activeEntry.availability.isSelectable) {
      // Run placeOrder directly to surface authoritative server-time error message
      finalizeOrder();
      return;
    }
    if (paymentMethod === 'kasir') {
      finalizeOrder();
      return;
    }
    // Open simulated QRIS / E-Wallet payment verification sheet
    setError(null);
    setPaymentModalOpen(true);
  };

  const countdownLabel = `${String(Math.floor(paymentSecondsLeft / 60)).padStart(2, '0')}:${String(
    paymentSecondsLeft % 60
  ).padStart(2, '0')}`;

  return (
    <div className="pb-28 lg:pb-12">
      {/* Header matching Concept Page 3 */}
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
          Keranjang &amp; Checkout
        </h1>
      </div>

      {detailedItems.length === 0 ? (
        <div className="mt-8 rounded-2xl bg-white border border-[#E2EAE5] p-10 text-center max-w-lg mx-auto">
          <ShoppingBag
            className="w-10 h-10 text-[#9BB0A5] mx-auto mb-3"
            aria-hidden="true"
          />
          <h2 className="text-lg font-bold text-[#12211B]">Keranjang masih kosong</h2>
          <p className="mt-1 text-sm text-[#52665E]">
            Pilih kopi, minuman non-kopi, atau makanan dari menu EduCafe terlebih dahulu.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-5 h-11 px-5 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] text-white text-sm font-semibold transition-colors focus-ring-green"
          >
            Lihat menu EduCafe
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Items, Voucher, Payment & Pickup Slots */}
          <div className="lg:col-span-7 space-y-7">
            {/* Cart Items List */}
            <section aria-label="Daftar item di keranjang" className="space-y-3">
              {detailedItems.map(({ entry, product, unitPrice, totalProductInCart }) => {
                const customSummary = formatCustomizationSummary(entry);
                const canIncrement = totalProductInCart < product.stock;
                return (
                  <div
                    key={entry.key}
                    className="rounded-2xl bg-white border border-[#E2EAE5] p-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <h2 className="text-base font-bold text-[#12211B] truncate">
                        {product.name}
                      </h2>
                      {customSummary && (
                        <p className="mt-0.5 text-xs text-[#52665E]">
                          {customSummary}
                        </p>
                      )}
                      {entry.note && (
                        <p className="mt-0.5 text-xs italic text-[#0F6B54]">
                          Catatan: “{entry.note}”
                        </p>
                      )}
                      <p className="mt-1 text-sm font-semibold text-[#12211B] tabular-nums">
                        {formatRupiah(unitPrice)}
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label={`Kurangi ${product.name}`}
                        onClick={() => updateCartQty(entry.key, -1)}
                        className="w-10 h-10 rounded-xl bg-white border border-[#D4DFD9] hover:border-[#0F6B54] text-[#12211B] flex items-center justify-center transition-colors focus-ring-green"
                      >
                        <Minus className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <span className="w-6 text-center text-base font-bold text-[#12211B] tabular-nums">
                        {entry.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Tambah ${product.name}`}
                        disabled={!canIncrement}
                        onClick={() => updateCartQty(entry.key, 1)}
                        className="w-10 h-10 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] disabled:opacity-40 text-white flex items-center justify-center transition-colors focus-ring-green"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${product.name}`}
                        onClick={() => removeCartItem(entry.key)}
                        className="w-9 h-10 rounded-xl text-[#788A82] hover:text-[#B91C1C] hover:bg-[#FEF2F2] flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>

            {/* Pickup Slot Selector (15-minute schedule + server lead time) */}
            <section aria-labelledby="pickup-slot-heading">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2
                  id="pickup-slot-heading"
                  className="text-lg font-bold text-[#12211B]"
                >
                  Pilih jadwal pickup
                </h2>
                <span className="text-xs font-semibold text-[#0F6B54] bg-[#E5F2EC] px-2.5 py-1 rounded-full tabular-nums">
                  Slot per 15 menit
                </span>
              </div>

              {/* Authoritative Server Time & Lead Time Info Strip */}
              <div className="mt-3 rounded-2xl bg-white border border-[#DCE6E0] px-4 py-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-[#344940]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#12211B] tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#0F6B54]" aria-hidden="true" />
                    Jam server {serverTime.timeLabel}
                  </span>
                  <span aria-hidden="true" className="text-[#B8C7BF]">
                    ·
                  </span>
                  <span className="tabular-nums">
                    Jeda minimal{' '}
                    <strong className="text-[#12211B]">
                      {state.minLeadMinutes} menit
                    </strong>
                  </span>
                  <span aria-hidden="true" className="text-[#B8C7BF]">
                    ·
                  </span>
                  <span className="tabular-nums">
                    Paling cepat{' '}
                    <strong className="text-[#0F6B54]">
                      {earliestSlotTimeLabel}
                    </strong>
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#52665E]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0F6B54]" aria-hidden="true" />
                  Dicek ulang saat Konfirmasi
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="Jadwal pickup"
                className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3"
              >
                {slotEntries.map(({ slot, availability }) => {
                  const disabled = !availability.isSelectable;
                  const selected = selectedSlotId === slot.id && !disabled;
                  const isEarliestOption =
                    earliestSelectableSlot?.id === slot.id &&
                    slot.dateLabel === 'Hari ini';

                  let statusText = `Sisa ${availability.remaining}`;
                  if (availability.isStoreClosed) {
                    statusText = 'Toko tutup';
                  } else if (availability.isClosed) {
                    statusText = 'Slot ditutup';
                  } else if (availability.isPast) {
                    statusText = 'Sudah lewat';
                  } else if (availability.isTooSoon) {
                    statusText = `Jeda < ${state.minLeadMinutes} mnt`;
                  } else if (availability.isFull) {
                    statusText = 'Penuh';
                  }

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={disabled}
                      onClick={() => {
                        setSelectedSlotId(slot.id);
                        setError(null);
                      }}
                      className={`text-left rounded-2xl p-4 border transition-all focus-ring-green ${
                        disabled
                          ? 'bg-[#ECEFED] border-[#E0E4E1] text-[#7D8A84]'
                          : selected
                            ? 'bg-[#E5F2EC] border-[#0F6B54] ring-1 ring-[#0F6B54]'
                            : 'bg-white border-[#DCE5DF] hover:border-[#0F6B54]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-base font-bold tabular-nums ${
                            disabled
                              ? 'text-[#73807A]'
                              : selected
                                ? 'text-[#0F6B54]'
                                : 'text-[#12211B]'
                          }`}
                        >
                          {slot.startTime}
                        </span>
                        {isEarliestOption ? (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#0F6B54]/10 text-[#0F6B54] whitespace-nowrap">
                            Paling cepat
                          </span>
                        ) : slot.dateLabel !== 'Hari ini' ? (
                          <span className="text-xs font-semibold text-[#52665E]">
                            {slot.dateLabel}
                          </span>
                        ) : null}
                      </div>
                      <p
                        className={`mt-1 text-sm tabular-nums ${
                          disabled
                            ? 'text-[#7D8A84] font-medium'
                            : selected
                              ? 'text-[#0F6B54] font-semibold'
                              : 'text-[#52665E]'
                        }`}
                      >
                        {statusText}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 space-y-1.5 text-xs sm:text-sm text-[#52665E]">
                <p>
                  Jam slot bukan jam wajib — jika pesanan sudah{' '}
                  <strong className="text-[#12211B]">Siap diambil</strong> lebih awal,
                  kamu boleh langsung mengambilnya.
                </p>
                <p>Pesanan bisa dibatalkan selama statusnya masih Diterima.</p>
              </div>
            </section>

            {/* Payment Method & Order Notes */}
            <section
              aria-labelledby="payment-method-heading"
              className="rounded-2xl bg-white border border-[#E2EAE5] p-5 space-y-5"
            >
              <div>
                <h2
                  id="payment-method-heading"
                  className="text-base font-bold text-[#12211B]"
                >
                  Metode pembayaran
                </h2>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`p-3.5 rounded-xl border text-left transition-all focus-ring-green ${
                          active
                            ? 'bg-[#E5F2EC] border-[#0F6B54] ring-1 ring-[#0F6B54]'
                            : 'bg-white border-[#DCE5DF] hover:border-[#0F6B54]'
                        }`}
                      >
                        <Icon
                          className={`w-5 h-5 ${
                            active ? 'text-[#0F6B54]' : 'text-[#52665E]'
                          }`}
                          aria-hidden="true"
                        />
                        <p className="mt-2 text-sm font-bold text-[#12211B]">
                          {opt.label}
                        </p>
                        <p className="text-[11px] text-[#52665E]">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Promo / Voucher Input */}
              <div className="pt-4 border-t border-[#EBF0ED]">
                <label
                  htmlFor="voucher-code-input"
                  className="block text-sm font-bold text-[#12211B] mb-2"
                >
                  Kode promo / voucher kampus
                </label>
                <div className="flex gap-2">
                  <input
                    id="voucher-code-input"
                    type="text"
                    value={voucherInput}
                    onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                    placeholder="Masukkan kode (misal: ITPLN10)"
                    className="flex-1 h-11 px-3.5 rounded-xl border border-[#D4DDD8] font-mono text-sm uppercase text-[#12211B] placeholder:normal-case placeholder:font-sans placeholder:text-[#7E9088] focus:outline-none focus:border-[#0F6B54]"
                  />
                  {appliedVoucherCode ? (
                    <button
                      type="button"
                      onClick={() => applyVoucherCode('')}
                      className="h-11 px-4 rounded-xl border border-[#D4DDD8] text-xs font-bold text-[#52665E] hover:text-[#B91C1C]"
                    >
                      Hapus
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => applyVoucherCode(voucherInput)}
                      className="h-11 px-4 rounded-xl bg-[#132620] hover:bg-[#0F6B54] text-white text-sm font-semibold transition-colors"
                    >
                      Pakai
                    </button>
                  )}
                </div>

                {activeVouchers.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {activeVouchers.map((v) => {
                      const isApplied = appliedVoucherCode === v.code;
                      return (
                        <button
                          key={v.code}
                          type="button"
                          onClick={() => applyVoucherCode(v.code)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                            isApplied
                              ? 'bg-[#0F6B54] border-[#0F6B54] text-white'
                              : 'bg-[#F5F9F7] border-[#D7E4DD] text-[#0F6B54] hover:border-[#0F6B54]'
                          }`}
                        >
                          <Tag className="w-3 h-3" aria-hidden="true" />
                          <span className="font-mono">{v.code}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {voucherMessage && (
                  <p
                    role={voucherMessage.type === 'error' ? 'alert' : 'status'}
                    className={`mt-2 text-xs font-semibold ${
                      voucherMessage.type === 'error'
                        ? 'text-[#B91C1C]'
                        : 'text-[#0F6B54]'
                    }`}
                  >
                    {voucherMessage.text}
                  </p>
                )}
              </div>

              {/* Order Note */}
              <div className="pt-4 border-t border-[#EBF0ED]">
                <label
                  htmlFor="order-note-input"
                  className="block text-sm font-bold text-[#12211B] mb-1.5"
                >
                  Catatan pesanan{' '}
                  <span className="font-normal text-xs text-[#52665E]">(opsional)</span>
                </label>
                <input
                  id="order-note-input"
                  type="text"
                  maxLength={120}
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="Contoh: Ambil pas istirahat kelas Gedung A / titip tisu"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4DDD8] text-sm text-[#12211B] placeholder:text-[#7E9088] focus:outline-none focus:border-[#0F6B54]"
                />
              </div>
            </section>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-[#FDF2F2] border border-[#F5C6C6] px-4 py-3 text-sm font-medium text-[#A61B1B] space-y-2.5"
              >
                <p>{error}</p>
                {earliestSelectableSlot &&
                  earliestSelectableSlot.id !== selectedSlotId && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSlotId(earliestSelectableSlot.id);
                        setError(null);
                      }}
                      className="h-9 px-3.5 rounded-lg bg-[#A61B1B] hover:bg-[#8A1616] text-white text-xs font-semibold transition-colors"
                    >
                      Pilih slot tercepat ({earliestSelectableSlot.dateLabel},{' '}
                      {earliestSelectableSlot.startTime})
                    </button>
                  )}
              </div>
            )}
          </div>

          {/* Right Column: Desktop Order Summary & Confirmation */}
          <aside className="hidden lg:block lg:col-span-5 sticky top-24">
            <div className="rounded-2xl bg-white border border-[#E2EAE5] p-6">
              <h2 className="text-base font-bold text-[#12211B] pb-4 border-b border-[#EBF0ED]">
                Ringkasan pesanan
              </h2>

              <div className="py-4 space-y-2.5 border-b border-[#EBF0ED]">
                {detailedItems.map(({ entry, product, unitPrice }) => (
                  <div
                    key={entry.key}
                    className="flex items-start justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <span className="text-[#12211B] font-medium">
                        {entry.quantity} × {product.name}
                      </span>
                      {formatCustomizationSummary(entry) && (
                        <p className="text-[11px] text-[#52665E]">
                          {formatCustomizationSummary(entry)}
                        </p>
                      )}
                    </div>
                    <span className="font-semibold text-[#12211B] tabular-nums shrink-0">
                      {formatRupiah(unitPrice * entry.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="py-4 space-y-2 border-b border-[#EBF0ED] text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#52665E]">Jadwal pickup</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      activeSlot && isSelectedSlotAvailable
                        ? 'text-[#0F6B54]'
                        : activeSlot
                          ? 'text-[#A61B1B]'
                          : 'text-[#52665E]'
                    }`}
                  >
                    {activeSlot
                      ? `${activeSlot.dateLabel}, ${activeSlot.startTime}${
                          isSelectedSlotAvailable ? '' : ' (perlu diperbarui)'
                        }`
                      : 'Belum dipilih'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#52665E]">Pembayaran</span>
                  <span className="font-semibold text-[#12211B]">
                    {getPaymentMethodLabel(paymentMethod)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#52665E]">Subtotal</span>
                  <span className="font-semibold text-[#12211B] tabular-nums">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex items-center justify-between text-[#0F6B54]">
                    <span>Promo ({appliedVoucherCode})</span>
                    <span className="font-bold tabular-nums">
                      -{formatRupiah(discount)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-[#EBF0ED]">
                  <span className="text-base font-bold text-[#12211B]">Total bayar</span>
                  <span className="text-xl font-extrabold text-[#12211B] tabular-nums">
                    {formatRupiah(finalTotal)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleConfirmClick}
                className="mt-5 w-full h-12 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] active:scale-[0.99] text-white text-[15px] font-semibold transition-all focus-ring-green"
              >
                {paymentMethod === 'kasir'
                  ? 'Konfirmasi pesanan'
                  : `Lanjut bayar (${getPaymentMethodLabel(paymentMethod)})`}
              </button>
              <p className="mt-2.5 text-center text-xs text-[#52665E]">
                Nomor order harian &amp; PIN 4-digit dibuat otomatis saat pesanan dikonfirmasi.
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Sticky Bottom Checkout Bar */}
      {detailedItems.length > 0 && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E2EAE5] px-4 py-3.5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-sm font-bold text-[#12211B]">Total bayar</span>
              {discount > 0 && (
                <span className="ml-2 text-xs font-semibold text-[#0F6B54]">
                  (Hemat {formatRupiah(discount)})
                </span>
              )}
            </div>
            <span className="text-lg font-extrabold text-[#12211B] tabular-nums">
              {formatRupiah(finalTotal)}
            </span>
          </div>
          <button
            type="button"
            onClick={handleConfirmClick}
            className="w-full h-12 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] active:scale-[0.99] text-white text-[15px] font-semibold transition-all focus-ring-green"
          >
            {paymentMethod === 'kasir'
              ? 'Konfirmasi pesanan'
              : `Bayar dengan ${getPaymentMethodLabel(paymentMethod)}`}
          </button>
        </div>
      )}

      {/* Simulated QRIS / E-Wallet Payment Modal */}
      {paymentModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-modal-title"
          className="fixed inset-0 z-50 bg-[#0B1713]/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white rounded-3xl border border-[#DCE6E0] p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#EBF0ED]">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0F6B54]">
                  {getPaymentMethodLabel(paymentMethod)}
                </p>
                <h2
                  id="payment-modal-title"
                  className="text-lg font-extrabold text-[#12211B]"
                >
                  Selesaikan Pembayaran
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup jendela pembayaran"
                onClick={() => setPaymentModalOpen(false)}
                className="w-9 h-9 rounded-xl text-[#52665E] hover:bg-[#F1F6F3] flex items-center justify-center"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 flex flex-col items-center text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] text-xs font-bold font-mono tabular-nums mb-4">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                Berlaku {countdownLabel}
              </div>

              <QrCodeSvg
                value={`QRIS-EDUCAFE-ITPLN-${finalTotal}-${selectedSlotId}-${serverTime.timeLabel}`}
                size={172}
                centerBadge={paymentMethod === 'qris' ? 'QRIS' : 'PAY'}
              />

              <p className="mt-4 text-xs text-[#52665E]">EduCafe ITPLN · Merchant ID 93600811</p>
              <p className="mt-1 text-2xl font-extrabold text-[#12211B] tabular-nums">
                {formatRupiah(finalTotal)}
              </p>
              {activeSlot && (
                <p className="mt-1 text-xs text-[#52665E]">
                  Jadwal ambil: <strong className="text-[#12211B]">{activeSlot.dateLabel}, {activeSlot.startTime}</strong>
                </p>
              )}

              <div className="mt-5 w-full rounded-xl bg-[#F2F8F5] border border-[#D4E6DC] px-3.5 py-2.5 text-xs text-[#346151]">
                Mode prototipe: klik tombol di bawah untuk menyimulasikan verifikasi pembayaran sukses (otomatis mengecek ulang jam server &amp; stok).
              </div>

              <button
                type="button"
                onClick={finalizeOrder}
                className="mt-4 w-full h-12 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] active:scale-[0.99] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-all focus-ring-green"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Simulasi Pembayaran Berhasil (Lunas)</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="mt-2.5 w-full h-10 rounded-xl text-xs font-semibold text-[#52665E] hover:text-[#12211B]"
              >
                Batal &amp; ubah metode pembayaran
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
