import React, { useMemo, useState } from 'react';
import { ChevronLeft, Clock, Minus, Plus, ShieldCheck, ShoppingBag } from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  calculateCartTotal,
  formatMinutesAsTime,
  formatRupiah,
  getEarliestPickupSlotMinutes,
  getSlotAvailability,
  sortPickupSlots,
} from '../../domain/cafeLogic';

interface CustomerCartViewProps {
  onBack: () => void;
  onOrderConfirmed: () => void;
}

export function CustomerCartView({
  onBack,
  onOrderConfirmed,
}: CustomerCartViewProps) {
  const { state, serverTime, cart, updateCartQty, placeOrder } = useCafe();

  const sortedSlots = useMemo(() => sortPickupSlots(state.slots), [state.slots]);

  const slotEntries = useMemo(() => {
    return sortedSlots.map((slot) => ({
      slot,
      availability: getSlotAvailability(
        slot,
        state.orders,
        serverTime.minutes,
        state.minLeadMinutes
      ),
    }));
  }, [sortedSlots, state.orders, serverTime.minutes, state.minLeadMinutes]);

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
  const [error, setError] = useState<string | null>(null);

  const detailedItems = useMemo(() => {
    const map = new Map(state.menuItems.map((m) => [m.id, m]));
    return cart
      .map((entry) => {
        const product = map.get(entry.menuItemId);
        if (!product) return null;
        return { product, quantity: entry.quantity };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [cart, state.menuItems]);

  const totalPrice = calculateCartTotal(cart, state.menuItems);

  const activeEntry = slotEntries.find((e) => e.slot.id === selectedSlotId) ?? null;
  const activeSlot = activeEntry?.slot ?? null;
  const isSelectedSlotAvailable = activeEntry?.availability.isSelectable ?? false;

  const handleConfirm = () => {
    if (!selectedSlotId) {
      setError('Pilih jadwal pickup yang tersedia terlebih dahulu.');
      return;
    }
    // Always invoke placeOrder so authoritative server-time re-validation runs on click
    const result = placeOrder(selectedSlotId);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError(null);
    onOrderConfirmed();
  };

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
          Keranjang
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
          {/* Left Column: Items & Pickup Slots */}
          <div className="lg:col-span-7 space-y-7">
            {/* Cart Items List */}
            <section aria-label="Daftar item di keranjang" className="space-y-3">
              {detailedItems.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="rounded-2xl bg-white border border-[#E2EAE5] p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[#12211B] truncate">
                      {product.name}
                    </h2>
                    <p className="mt-0.5 text-sm text-[#52665E] tabular-nums">
                      {formatRupiah(product.price)}
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      aria-label={`Kurangi ${product.name}`}
                      onClick={() => updateCartQty(product.id, -1)}
                      className="w-11 h-11 rounded-xl bg-white border border-[#D4DFD9] hover:border-[#0F6B54] text-[#12211B] flex items-center justify-center transition-colors focus-ring-green"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <span className="w-6 text-center text-base font-bold text-[#12211B] tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Tambah ${product.name}`}
                      disabled={quantity >= product.stock}
                      onClick={() => updateCartQty(product.id, 1)}
                      className="w-11 h-11 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] disabled:opacity-40 text-white flex items-center justify-center transition-colors focus-ring-green"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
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
                  if (availability.isPast) {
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
                          <span className="text-xs text-[#52665E]">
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

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl bg-[#FDF2F2] border border-[#F5C6C6] px-4 py-3 text-sm font-medium text-[#A61B1B] space-y-2.5"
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
            </section>
          </div>

          {/* Right Column: Desktop Order Summary & Confirmation */}
          <aside className="hidden lg:block lg:col-span-5 sticky top-24">
            <div className="rounded-2xl bg-white border border-[#E2EAE5] p-6">
              <h2 className="text-base font-bold text-[#12211B] pb-4 border-b border-[#EBF0ED]">
                Ringkasan pesanan
              </h2>

              <div className="py-4 space-y-2.5 border-b border-[#EBF0ED]">
                {detailedItems.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-[#344940]">
                      {quantity} × {product.name}
                    </span>
                    <span className="font-semibold text-[#12211B] tabular-nums">
                      {formatRupiah(product.price * quantity)}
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
                  <span className="text-[#52665E]">Jam server saat ini</span>
                  <span className="font-mono text-xs font-semibold text-[#12211B] tabular-nums">
                    {serverTime.timeLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-base font-bold text-[#12211B]">Total</span>
                  <span className="text-xl font-extrabold text-[#12211B] tabular-nums">
                    {formatRupiah(totalPrice)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className="mt-5 w-full h-12 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] active:scale-[0.99] text-white text-[15px] font-semibold transition-all focus-ring-green"
              >
                Konfirmasi pesanan
              </button>
              <p className="mt-2.5 text-center text-xs text-[#52665E]">
                Nomor order unik harian (001, 002, ...) dibuat otomatis saat dikonfirmasi.
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Sticky Bottom Checkout Bar */}
      {detailedItems.length > 0 && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E2EAE5] px-4 py-3.5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-bold text-[#12211B]">Total</span>
            <span className="text-lg font-extrabold text-[#12211B] tabular-nums">
              {formatRupiah(totalPrice)}
            </span>
          </div>
          <button
            type="button"
            onClick={handleConfirm}
            className="w-full h-12 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] active:scale-[0.99] text-white text-[15px] font-semibold transition-all focus-ring-green"
          >
            Konfirmasi pesanan
          </button>
        </div>
      )}
    </div>
  );
}
