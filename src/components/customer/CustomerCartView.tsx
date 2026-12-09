import React, { useMemo, useState } from 'react';
import { ChevronLeft, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  calculateCartTotal,
  formatRupiah,
  getSlotRemaining,
  isSlotFull,
} from '../../domain/cafeLogic';

interface CustomerCartViewProps {
  onBack: () => void;
  onOrderConfirmed: () => void;
}

export function CustomerCartView({
  onBack,
  onOrderConfirmed,
}: CustomerCartViewProps) {
  const { state, cart, updateCartQty, placeOrder } = useCafe();

  const defaultSlotId = useMemo(() => {
    const preferred = state.slots.find(
      (s) => s.startTime === '12.15' && !isSlotFull(s, state.orders)
    );
    if (preferred) return preferred.id;
    const firstAvailable = state.slots.find((s) => !isSlotFull(s, state.orders));
    return firstAvailable?.id ?? '';
  }, [state.slots, state.orders]);

  const [selectedSlotId, setSelectedSlotId] = useState<string>(defaultSlotId);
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

  const activeSlot = state.slots.find((s) => s.id === selectedSlotId);
  const isSelectedSlotAvailable = activeSlot
    ? !isSlotFull(activeSlot, state.orders)
    : false;

  const handleConfirm = () => {
    if (!selectedSlotId || !isSelectedSlotAvailable) {
      setError('Pilih jadwal pickup yang masih tersedia.');
      return;
    }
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

            {/* Pickup Slot Selector matching Concept Page 3 */}
            <section aria-labelledby="pickup-slot-heading">
              <h2
                id="pickup-slot-heading"
                className="text-lg font-bold text-[#12211B]"
              >
                Pilih jadwal pickup
              </h2>
              <p className="mt-1 text-sm text-[#52665E]">
                Hari ini · sisa kapasitas tiap slot ditampilkan
              </p>

              <div
                role="radiogroup"
                aria-label="Jadwal pickup"
                className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3"
              >
                {state.slots.map((slot) => {
                  const remaining = getSlotRemaining(slot, state.orders);
                  const full = remaining <= 0;
                  const selected = selectedSlotId === slot.id && !full;

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={full}
                      onClick={() => {
                        setSelectedSlotId(slot.id);
                        setError(null);
                      }}
                      className={`text-left rounded-2xl p-4 border transition-all focus-ring-green ${
                        full
                          ? 'bg-[#ECEFED] border-[#E0E4E1] text-[#7D8A84]'
                          : selected
                            ? 'bg-[#E5F2EC] border-[#0F6B54] ring-1 ring-[#0F6B54]'
                            : 'bg-white border-[#DCE5DF] hover:border-[#0F6B54]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`text-base font-bold tabular-nums ${
                            full
                              ? 'text-[#73807A]'
                              : selected
                                ? 'text-[#0F6B54]'
                                : 'text-[#12211B]'
                          }`}
                        >
                          {slot.startTime}
                        </span>
                        {slot.dateLabel !== 'Hari ini' && (
                          <span className="text-xs text-[#52665E]">
                            {slot.dateLabel}
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-1 text-sm tabular-nums ${
                          full
                            ? 'text-[#7D8A84] font-medium'
                            : selected
                              ? 'text-[#0F6B54] font-semibold'
                              : 'text-[#52665E]'
                        }`}
                      >
                        {full ? 'Penuh' : `Sisa ${remaining}`}
                      </p>
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 text-sm text-[#52665E]">
                Pesanan bisa dibatalkan selama statusnya masih Diterima.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl bg-[#FDF2F2] border border-[#F5C6C6] px-4 py-3 text-sm font-medium text-[#A61B1B]"
                >
                  {error}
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
                  <span className="font-semibold text-[#0F6B54] tabular-nums">
                    {activeSlot && isSelectedSlotAvailable
                      ? `${activeSlot.dateLabel}, ${activeSlot.startTime}`
                      : 'Belum dipilih'}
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
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Sticky Bottom Checkout Bar matching Concept Page 3 */}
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
