import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  Clock,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  calculateCartTotal,
  evaluateVoucher,
  formatCustomizationSummary,
  formatRupiah,
  generateUpcomingPickupSlots,
  getPaymentMethodLabel,
  getUnitPriceWithAddons,
  getVariantBasePrice,
  MIN_PICKUP_LEAD_MINUTES,
  SLOT_CAPACITY,
} from '../../domain/cafeLogic';
import type { EwalletProvider, PaymentMethod } from '../../domain/types';
import { QrCodeSvg } from '../QrCodeSvg';

interface CustomerCartViewProps {
  onBack: () => void;
  onOrderConfirmed: () => void;
}

const EWALLET_PROVIDERS: EwalletProvider[] = ['GoPay', 'OVO', 'DANA', 'ShopeePay'];

const QUICK_NAMES = [
  { name: 'Raka Pratama', unit: 'TI · 2023' },
  { name: 'Dina Maharani', unit: 'Teknik Elektro · 2022' },
  { name: 'Pak Hendra', unit: 'Dosen ITPLN' },
];

export function CustomerCartView({ onBack, onOrderConfirmed }: CustomerCartViewProps) {
  const {
    state,
    now,
    customerProfile,
    cart,
    updateCartQty,
    removeCartItem,
    placeOrder,
  } = useCafe();

  const [customerName, setCustomerName] = useState(customerProfile.name);
  const [customerUnit, setCustomerUnit] = useState(customerProfile.unitOrNim);
  // Empty by default so customer explicitly chooses their own pickup slot
  const [selectedSlotTime, setSelectedSlotTime] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qris');
  const [ewalletProvider, setEwalletProvider] = useState<EwalletProvider>('GoPay');
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState('');
  const [voucherMsg, setVoucherMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [orderNote, setOrderNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Realistic Payment Modal State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);

  const slots = useMemo(
    () => generateUpcomingPickupSlots(state.orders, now, 8, state.slotBaselineLoads),
    [state.orders, now, state.slotBaselineLoads]
  );

  const earliestAvailableSlot = useMemo(
    () => slots.find((s) => !s.isFull) ?? null,
    [slots]
  );

  const selectedSlot = useMemo(
    () => slots.find((s) => s.timeLabel === selectedSlotTime) ?? null,
    [slots, selectedSlotTime]
  );

  // Clear selection if previously chosen slot becomes full or expired
  useEffect(() => {
    if (selectedSlotTime && (!selectedSlot || selectedSlot.isFull)) {
      setSelectedSlotTime('');
    }
  }, [selectedSlotTime, selectedSlot]);

  useEffect(() => {
    if (!paymentModalOpen) return;
    setSecondsLeft(300);
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paymentModalOpen]);

  const detailedItems = useMemo(() => {
    const map = new Map(state.menuItems.map((m) => [m.id, m]));
    return cart
      .map((entry) => {
        const product = map.get(entry.menuItemId);
        if (!product) return null;
        const basePrice = getVariantBasePrice(product, entry.temperature);
        const unitPrice = getUnitPriceWithAddons(basePrice, entry.addons);
        return { entry, product, unitPrice };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [cart, state.menuItems]);

  const subtotal = calculateCartTotal(cart, state.menuItems);

  const voucherEval = useMemo(
    () => evaluateVoucher(appliedVoucher, subtotal, state.vouchers),
    [appliedVoucher, subtotal, state.vouchers]
  );
  const discount = voucherEval.valid ? voucherEval.discount : 0;
  const finalTotal = Math.max(0, subtotal - discount);
  const activeVouchers = useMemo(() => state.vouchers.filter((v) => v.isActive), [state.vouchers]);

  const applyVoucherCode = (code: string) => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      setAppliedVoucher('');
      setVoucherMsg(null);
      return;
    }
    const res = evaluateVoucher(trimmed, subtotal, state.vouchers);
    if (!res.valid) {
      setAppliedVoucher('');
      setVoucherMsg({ ok: false, text: res.error ?? 'Voucher tidak valid.' });
    } else {
      setAppliedVoucher(trimmed);
      setVoucherInput(trimmed);
      setVoucherMsg({
        ok: true,
        text: `Promo ${trimmed} aktif! Hemat ${formatRupiah(res.discount)}.`,
      });
    }
  };

  const validateBeforeCheckout = (): boolean => {
    setFormError(null);
    if (!state.storeStatus.isOpen) {
      setFormError(state.storeStatus.closedMessage);
      return false;
    }
    if (cart.length === 0) {
      setFormError('Keranjang masih kosong.');
      return false;
    }
    if (!selectedSlot) {
      setFormError('Silakan pilih slot waktu pengambilan terlebih dahulu.');
      return false;
    }
    if (selectedSlot.isFull) {
      setFormError(
        `Slot ${selectedSlot.timeLabel} WIB sudah penuh (${SLOT_CAPACITY}/${SLOT_CAPACITY}). Pilih slot 15 menit berikutnya.`
      );
      return false;
    }
    if (customerName.trim().length < 2) {
      setFormError('Silakan masukkan nama pemesan terlebih dahulu.');
      return false;
    }
    return true;
  };

  const finalizeOrder = () => {
    if (!selectedSlot || selectedSlot.isFull) {
      setFormError('Slot pengambilan belum dipilih atau sudah penuh.');
      setPaymentModalOpen(false);
      setVerifyingPayment(false);
      return;
    }

    const res = placeOrder({
      customerName: customerName.trim(),
      customerUnit: customerUnit.trim(),
      pickupTime: selectedSlot.timeLabel,
      paymentMethod,
      ewalletProvider: paymentMethod === 'ewallet' ? ewalletProvider : undefined,
      voucherCode: voucherEval.valid ? appliedVoucher : undefined,
      orderNote: orderNote.trim(),
    });
    if (res.error) {
      setFormError(res.error);
      setPaymentModalOpen(false);
      setVerifyingPayment(false);
      return;
    }
    setPaymentModalOpen(false);
    setVerifyingPayment(false);
    onOrderConfirmed();
  };

  const handleCheckoutClick = () => {
    if (!validateBeforeCheckout()) return;
    if (paymentMethod === 'kasir') {
      finalizeOrder();
    } else {
      setPaymentModalOpen(true);
    }
  };

  const handleConfirmOnlinePayment = () => {
    if (verifyingPayment) return;
    setVerifyingPayment(true);
    window.setTimeout(() => {
      finalizeOrder();
    }, 850);
  };

  if (detailedItems.length === 0) {
    return (
      <div className="max-w-lg mx-auto py-8 text-center">
        <div className="rounded-3xl bg-white border border-[#E2EAE5] p-10 shadow-2xs">
          <div className="w-14 h-14 rounded-2xl bg-[#EEF6F2] text-[#0F6B54] flex items-center justify-center mx-auto">
            <ShoppingBag className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-[#111F19]">Keranjang masih kosong</h1>
          <p className="mt-1.5 text-sm text-[#52665E]">
            Tambahkan minuman atau makanan dari katalog EduCafe untuk mulai memesan.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-6 h-11 px-6 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] text-white text-sm font-bold transition-colors"
          >
            Lihat Menu EduCafe
          </button>
        </div>
      </div>
    );
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const firstSlotFull = slots[0]?.isFull ?? false;

  return (
    <div className="space-y-6">
      {/* Header */}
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
            Checkout Pesanan
          </h1>
          <p className="text-xs sm:text-sm text-[#52665E]">
            Pilih slot pengambilan minimal {MIN_PICKUP_LEAD_MINUTES} menit setelah pembayaran.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Pickup Slot, Customer Info, Items, Payment */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. Waktu Pengambilan — 15-Minute Slots with Strict Quota 10 */}
          <section className="rounded-3xl bg-white border border-[#E2EAE5] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#111F19] inline-flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#0F6B54]" aria-hidden="true" />
                1. Pilih Waktu Pengambilan <span className="text-[#DC2626]">*</span>
              </h2>
              {selectedSlot ? (
                <span className="text-xs font-bold text-[#0F6B54] bg-[#E8F5EF] px-3 py-1 rounded-full tabular-nums">
                  Dipilih: {selectedSlot.timeLabel} WIB
                </span>
              ) : (
                <span className="text-xs font-semibold text-[#B45309] bg-[#FEF3C7] px-2.5 py-0.5 rounded-full">
                  Belum dipilih
                </span>
              )}
            </div>

            {/* Rules Banner */}
            <div className="rounded-2xl bg-[#F5FAF7] border border-[#DCEAE2] px-3.5 py-2.5 text-xs text-[#355447] leading-relaxed">
              Pesanan dapat diambil <strong>minimal {MIN_PICKUP_LEAD_MINUTES} menit setelah dibayar</strong>.
              Setiap slot 15 menit dibatasi maksimal <strong>{SLOT_CAPACITY} antrean</strong> agar tidak
              menumpuk.
            </div>

            {/* Overflow notice when first slot reaches 10/10 */}
            {firstSlotFull && earliestAvailableSlot && (
              <div className="rounded-2xl bg-[#FEF3C7] border border-[#FCD34D] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#92400E]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Slot <strong>{slots[0].timeLabel} WIB</strong> sudah penuh ({SLOT_CAPACITY}/{SLOT_CAPACITY}).
                  Silakan pilih slot berikutnya mulai <strong>{earliestAvailableSlot.timeLabel} WIB</strong>.
                </span>
              </div>
            )}

            {/* Slot Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {slots.map((slot) => {
                const active = selectedSlotTime === slot.timeLabel;
                const isEarliest = earliestAvailableSlot?.id === slot.id;
                const isAlmostFull = !slot.isFull && slot.used >= 8;
                const fillPct = Math.min(100, Math.round((slot.used / slot.capacity) * 100));

                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={slot.isFull}
                    onClick={() => {
                      setSelectedSlotTime(slot.timeLabel);
                      if (formError) setFormError(null);
                    }}
                    className={`relative p-3 rounded-2xl border text-left transition-all ${
                      active
                        ? 'border-[#0F6B54] bg-[#0F6B54] text-white shadow-sm'
                        : slot.isFull
                          ? 'border-[#E5EAE7] bg-[#F4F6F5] text-[#94A39B]'
                          : 'border-[#DCE6E0] bg-white text-[#111F19] hover:border-[#0F6B54] hover:bg-[#F4FAF7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-extrabold tabular-nums">
                        {slot.timeLabel} WIB
                      </span>
                      {isEarliest && !slot.isFull && (
                        <span
                          className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-[#E6F5EE] text-[#0F6B54]'
                          }`}
                        >
                          Tercepat
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px] font-semibold tabular-nums">
                      <span
                        className={
                          active
                            ? 'text-[#D1FAE5]'
                            : slot.isFull
                              ? 'text-[#DC2626] font-bold'
                              : isAlmostFull
                                ? 'text-[#B45309] font-bold'
                                : 'text-[#52665E]'
                        }
                      >
                        {slot.isFull ? 'Penuh' : `Sisa ${slot.remaining}`}
                      </span>
                      <span className={active ? 'text-white/85' : 'text-[#6B8077]'}>
                        {slot.used}/{slot.capacity}
                      </span>
                    </div>

                    {/* Quota bar */}
                    <div
                      className={`mt-1.5 h-1.5 rounded-full overflow-hidden ${
                        active ? 'bg-white/25' : 'bg-[#E7EFEA]'
                      }`}
                    >
                      <div
                        className={`h-full rounded-full transition-all ${
                          active
                            ? 'bg-white'
                            : slot.isFull
                              ? 'bg-[#EF4444]'
                              : isAlmostFull
                                ? 'bg-[#F59E0B]'
                                : 'bg-[#0F6B54]'
                        }`}
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Data Pemesan (Guest Checkout) */}
          <section className="rounded-3xl bg-white border border-[#E2EAE5] p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#111F19] inline-flex items-center gap-2">
                <User className="w-4 h-4 text-[#0F6B54]" aria-hidden="true" />
                2. Data Pemesan
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_NAMES.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      setCustomerName(preset.name);
                      setCustomerUnit(preset.unit);
                      setFormError(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#F1F6F3] hover:bg-[#E2EFE8] text-[11px] font-semibold text-[#2E4A3E] transition-colors"
                  >
                    {preset.name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="checkout-name"
                  className="block text-xs font-bold text-[#3C5149] mb-1"
                >
                  Nama Pemesan <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="Nama panggilan untuk dipanggil"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#DCE6E0] bg-[#FAFDFB] text-sm text-[#111F19] focus:outline-none focus:border-[#0F6B54] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="checkout-unit"
                  className="block text-xs font-bold text-[#3C5149] mb-1"
                >
                  NIM / Prodi / Unit <span className="font-normal text-[#6C8078]">(opsional)</span>
                </label>
                <input
                  id="checkout-unit"
                  type="text"
                  value={customerUnit}
                  onChange={(e) => setCustomerUnit(e.target.value)}
                  placeholder="Contoh: TI 2023 / Dosen"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#DCE6E0] bg-[#FAFDFB] text-sm text-[#111F19] focus:outline-none focus:border-[#0F6B54] focus:bg-white"
                />
              </div>
            </div>
          </section>

          {/* 3. Rincian Pesanan */}
          <section className="rounded-3xl bg-white border border-[#E2EAE5] p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#111F19]">3. Rincian Pesanan</h2>
              <button
                type="button"
                onClick={onBack}
                className="text-xs font-bold text-[#0F6B54] hover:underline"
              >
                + Tambah menu
              </button>
            </div>

            <div className="divide-y divide-[#EEF3F0]">
              {detailedItems.map(({ entry, product, unitPrice }) => {
                const summary = formatCustomizationSummary(entry);
                return (
                  <div key={entry.key} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#111F19]">{product.name}</p>
                      {summary && (
                        <p className="text-xs text-[#5A6E66] mt-0.5 leading-snug">{summary}</p>
                      )}
                      <p className="text-xs font-extrabold text-[#0F6B54] tabular-nums mt-1">
                        {formatRupiah(unitPrice * entry.quantity)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex items-center gap-1 rounded-xl border border-[#DCE6E0] p-0.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(entry.key, -1)}
                          aria-label={`Kurangi ${product.name}`}
                          className="w-7 h-7 rounded-lg hover:bg-[#F2F7F4] flex items-center justify-center"
                        >
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <span className="w-6 text-center text-xs font-extrabold tabular-nums">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(entry.key, 1)}
                          aria-label={`Tambah ${product.name}`}
                          className="w-7 h-7 rounded-lg hover:bg-[#F2F7F4] flex items-center justify-center"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCartItem(entry.key)}
                        aria-label={`Hapus ${product.name}`}
                        className="w-8 h-8 rounded-lg text-[#9AA8A1] hover:text-[#DC2626] hover:bg-[#FEF2F2] flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <input
              type="text"
              maxLength={100}
              value={orderNote}
              onChange={(e) => setOrderNote(e.target.value)}
              placeholder="Catatan tambahan pesanan (opsional, mis. pakai kantong kertas)"
              className="w-full h-10 px-3.5 rounded-xl border border-[#DCE6E0] bg-[#FAFDFB] text-xs sm:text-sm text-[#111F19] focus:outline-none focus:border-[#0F6B54] focus:bg-white"
            />
          </section>

          {/* 4. Metode Pembayaran */}
          <section className="rounded-3xl bg-white border border-[#E2EAE5] p-5 space-y-3.5">
            <h2 className="text-base font-extrabold text-[#111F19]">4. Metode Pembayaran</h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  {
                    id: 'qris',
                    label: 'QRIS',
                    desc: 'Instan · Semua bank',
                    icon: QrCode,
                    badge: 'Tercepat',
                  },
                  {
                    id: 'ewallet',
                    label: 'E-Wallet',
                    desc: 'GoPay / OVO / DANA',
                    icon: Wallet,
                    badge: undefined,
                  },
                  {
                    id: 'kasir',
                    label: 'Bayar di Kasir',
                    desc: 'Tunai saat ambil',
                    icon: CreditCard,
                    badge: undefined,
                  },
                ] satisfies Array<{
                  id: PaymentMethod;
                  label: string;
                  desc: string;
                  icon: React.ComponentType<{ className?: string }>;
                  badge?: string;
                }>
              ).map(({ id, label, desc, icon: Icon, badge }) => {
                const active = paymentMethod === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPaymentMethod(id)}
                    className={`p-3.5 rounded-2xl border text-left transition-all ${
                      active
                        ? 'border-[#0F6B54] bg-[#EEF7F3] ring-1 ring-[#0F6B54]'
                        : 'border-[#E2EAE5] bg-white hover:border-[#B6CFC2]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <Icon className="w-4.5 h-4.5 text-[#0F6B54]" aria-hidden="true" />
                      {badge && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#0F6B54] text-white">
                          {badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-extrabold text-[#111F19]">{label}</p>
                    <p className="text-[11px] text-[#5A6E66] mt-0.5">{desc}</p>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'ewallet' && (
              <div className="pt-1 flex flex-wrap gap-2">
                {EWALLET_PROVIDERS.map((provider) => (
                  <button
                    key={provider}
                    type="button"
                    onClick={() => setEwalletProvider(provider)}
                    className={`h-9 px-3.5 rounded-xl border text-xs font-bold transition-all ${
                      ewalletProvider === provider
                        ? 'border-[#0F6B54] bg-[#0F6B54] text-white'
                        : 'border-[#DCE6E0] bg-white text-[#2E423A] hover:border-[#0F6B54]'
                    }`}
                  >
                    {provider}
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Voucher & Summary Sticky Card */}
        <aside className="lg:col-span-5 sticky top-22 space-y-4">
          {/* Voucher Card */}
          <div className="rounded-3xl bg-white border border-[#E2EAE5] p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-[#111F19] inline-flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#0F6B54]" aria-hidden="true" />
              Voucher Promo Kampus
            </h2>

            <div className="flex gap-2">
              <input
                type="text"
                value={voucherInput}
                onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                placeholder="Masukkan kode promo"
                className="flex-1 h-10 px-3 rounded-xl border border-[#DCE6E0] bg-[#FAFDFB] text-xs font-bold uppercase tracking-wide focus:outline-none focus:border-[#0F6B54] focus:bg-white"
              />
              {appliedVoucher ? (
                <button
                  type="button"
                  onClick={() => {
                    setAppliedVoucher('');
                    setVoucherInput('');
                    setVoucherMsg(null);
                  }}
                  className="h-10 px-3.5 rounded-xl bg-[#FEF2F2] text-[#B91C1C] text-xs font-bold"
                >
                  Hapus
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => applyVoucherCode(voucherInput)}
                  className="h-10 px-4 rounded-xl bg-[#111F19] hover:bg-[#0F6B54] text-white text-xs font-bold transition-colors"
                >
                  Pakai
                </button>
              )}
            </div>

            {voucherMsg && (
              <p
                className={`text-xs font-semibold ${
                  voucherMsg.ok ? 'text-[#0E6A4C]' : 'text-[#DC2626]'
                }`}
              >
                {voucherMsg.text}
              </p>
            )}

            {activeVouchers.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeVouchers.map((v) => {
                  const isApplied = appliedVoucher === v.code;
                  return (
                    <button
                      key={v.code}
                      type="button"
                      onClick={() => applyVoucherCode(v.code)}
                      className={`px-2.5 py-1.5 rounded-xl border text-left text-[11px] transition-all ${
                        isApplied
                          ? 'border-[#0F6B54] bg-[#E8F5EF] text-[#0B5643]'
                          : 'border-[#DCE6E0] bg-[#FAFDFB] hover:border-[#0F6B54] text-[#2F443C]'
                      }`}
                    >
                      <span className="font-extrabold">{v.code}</span>
                      <span className="ml-1.5 text-[#5A6E66]">{v.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Payment Summary Card */}
          <div className="rounded-3xl bg-white border border-[#E2EAE5] p-5 space-y-4 shadow-xs">
            <h2 className="text-base font-extrabold text-[#111F19]">Ringkasan Pembayaran</h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[#52665E]">
                <span>Slot Pengambilan</span>
                <span className="font-bold text-[#111F19] tabular-nums">
                  {selectedSlot
                    ? `${selectedSlot.timeLabel} WIB (Sisa ${selectedSlot.remaining})`
                    : 'Belum dipilih'}
                </span>
              </div>
              <div className="flex justify-between text-[#52665E]">
                <span>Subtotal ({detailedItems.reduce((s, d) => s + d.entry.quantity, 0)} item)</span>
                <span className="font-semibold text-[#111F19] tabular-nums">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#0E6A4C]">
                  <span>Diskon ({appliedVoucher})</span>
                  <span className="font-bold tabular-nums">-{formatRupiah(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#52665E]">
                <span>Biaya Layanan</span>
                <span className="font-bold text-[#0F6B54]">Gratis</span>
              </div>
              <div className="pt-3 border-t border-[#E6EFEA] flex items-baseline justify-between">
                <span className="font-extrabold text-[#111F19]">Total Bayar</span>
                <span className="text-xl font-extrabold text-[#0F6B54] tabular-nums">
                  {formatRupiah(finalTotal)}
                </span>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs font-semibold text-[#B91C1C]"
              >
                {formError}
              </div>
            )}

            <button
              type="button"
              onClick={handleCheckoutClick}
              className="w-full h-12 px-5 rounded-2xl bg-[#0F6B54] hover:bg-[#0B5643] text-white text-sm font-extrabold flex items-center justify-between gap-2 transition-colors shadow-md shadow-[#0F6B54]/20"
            >
              <span>
                {paymentMethod === 'kasir'
                  ? 'Konfirmasi Pesanan'
                  : `Bayar dengan ${getPaymentMethodLabel(paymentMethod, ewalletProvider)}`}
              </span>
              <span className="tabular-nums">{formatRupiah(finalTotal)}</span>
            </button>

            <p className="text-[11px] text-[#60756C] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0F6B54]" aria-hidden="true" />
              Kuota slot langsung dikunci begitu pembayaran terkonfirmasi
            </p>
          </div>
        </aside>
      </div>

      {/* Realistic QRIS / E-Wallet Payment Modal */}
      {paymentModalOpen && selectedSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-modal-title"
            className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#0B5643] text-white flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold text-[#B8EED8] uppercase tracking-wider">
                  Pembayaran Instan
                </p>
                <h3 id="payment-modal-title" className="text-lg font-extrabold">
                  {getPaymentMethodLabel(paymentMethod, ewalletProvider)}
                </h3>
              </div>
              <button
                type="button"
                disabled={verifyingPayment}
                onClick={() => setPaymentModalOpen(false)}
                aria-label="Tutup modal pembayaran"
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 text-center space-y-4">
              <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-[#F4F8F6] text-xs">
                <span className="text-[#52665E] font-medium">Total Pembayaran</span>
                <span className="text-base font-extrabold text-[#111F19] tabular-nums">
                  {formatRupiah(finalTotal)}
                </span>
              </div>

              <div className="flex flex-col items-center">
                <QrCodeSvg
                  value={`EDUCAFE-ITPLN|PAY|${paymentMethod}|${finalTotal}|${customerName}`}
                  size={172}
                  centerBadge={paymentMethod === 'qris' ? 'QRIS' : ewalletProvider}
                />
                <p className="mt-2.5 text-xs font-semibold text-[#52665E]">
                  Scan kode di atas · Sisa waktu{' '}
                  <span className="font-bold text-[#0F6B54] tabular-nums">
                    {mm}:{ss}
                  </span>
                </p>
              </div>

              <div className="rounded-xl bg-[#F8FBF9] border border-[#E2ECE6] px-3.5 py-2.5 text-[11px] text-[#4C6259] text-left">
                <strong>Merchant:</strong> EduCafe ITPLN · Duri Kosambi
                <br />
                <strong>Pemesan:</strong> {customerName} · Slot ambil{' '}
                <strong>{selectedSlot.timeLabel} WIB</strong>
              </div>

              <button
                type="button"
                disabled={verifyingPayment}
                onClick={handleConfirmOnlinePayment}
                className="w-full h-12 rounded-2xl bg-[#0F6B54] hover:bg-[#0B5643] disabled:bg-[#0F6B54]/80 text-white text-sm font-extrabold flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                {verifyingPayment ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Memverifikasi pembayaran...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4.5 h-4.5" aria-hidden="true" />
                    <span>Saya Sudah Bayar · Konfirmasi</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
