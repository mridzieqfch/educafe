import React, { useMemo, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import {
  formatRupiah,
  getDefaultCustomization,
  getUnitPriceWithAddons,
  getVariantBasePrice,
} from '../../domain/cafeLogic';
import type { ItemCustomization, MenuItem, SelectedAddon } from '../../domain/types';

interface MenuCustomizeModalProps {
  item: MenuItem;
  alreadyInCartQty: number;
  onClose: () => void;
  onConfirm: (customization: ItemCustomization, quantity: number) => void;
}

export function MenuCustomizeModal({
  item,
  alreadyInCartQty,
  onClose,
  onConfirm,
}: MenuCustomizeModalProps) {
  const defaults = useMemo(() => getDefaultCustomization(item), [item]);
  const [temperature, setTemperature] = useState<string | undefined>(defaults.temperature);
  const [sugarLevel, setSugarLevel] = useState<string | undefined>(defaults.sugarLevel);
  const [selectedAddons, setSelectedAddons] = useState<SelectedAddon[]>([]);
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  const maxAddable = Math.max(0, item.stock - alreadyInCartQty);
  const basePrice = getVariantBasePrice(item, temperature);
  const unitPrice = getUnitPriceWithAddons(basePrice, selectedAddons);
  const totalPrice = unitPrice * quantity;

  const toggleAddon = (addon: SelectedAddon) => {
    setSelectedAddons((prev) =>
      prev.some((a) => a.id === addon.id)
        ? prev.filter((a) => a.id !== addon.id)
        : [...prev, addon]
    );
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (maxAddable <= 0) return;
    onConfirm(
      {
        temperature,
        sugarLevel,
        addons: selectedAddons,
        note: note.trim() || undefined,
      },
      Math.min(quantity, maxAddable)
    );
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-modal-title"
      className="fixed inset-0 z-50 bg-[#0B1713]/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-[#DCE6E0] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#EBF0ED] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0F6B54]">{item.category}</p>
            <h2
              id="customize-modal-title"
              className="text-lg font-extrabold text-[#12211B] truncate"
            >
              {item.name}
            </h2>
            {item.description && (
              <p className="mt-0.5 text-xs text-[#52665E] leading-relaxed">
                {item.description}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Tutup pengaturan menu"
            onClick={onClose}
            className="w-9 h-9 rounded-xl text-[#52665E] hover:bg-[#F1F6F3] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
          {item.temperatureOptions && item.temperatureOptions.length > 0 && (
            <div>
              <p className="text-sm font-bold text-[#12211B] mb-2">
                Pilihan sajian &amp; ukuran
              </p>
              <div
                className={`grid gap-2.5 ${
                  item.temperatureOptions.length >= 3
                    ? 'grid-cols-3'
                    : item.temperatureOptions.length === 2
                      ? 'grid-cols-2'
                      : 'grid-cols-1'
                }`}
              >
                {item.temperatureOptions.map((opt) => {
                  const active = temperature === opt;
                  const optPrice = getVariantBasePrice(item, opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setTemperature(opt)}
                      className={`py-2.5 px-3 rounded-xl border transition-all focus-ring-green flex flex-col items-center justify-center ${
                        active
                          ? 'bg-[#E5F2EC] border-[#0F6B54] text-[#0F6B54]'
                          : 'bg-white border-[#DCE5DF] text-[#344940] hover:border-[#0F6B54]'
                      }`}
                    >
                      <span className="text-sm font-bold">{opt}</span>
                      <span className="text-[11px] font-semibold tabular-nums opacity-85 mt-0.5">
                        {formatRupiah(optPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {item.sugarOptions && item.sugarOptions.length > 0 && (
            <div>
              <p className="text-sm font-bold text-[#12211B] mb-2">Tingkat gula</p>
              <div className="grid grid-cols-3 gap-2">
                {item.sugarOptions.map((opt) => {
                  const active = sugarLevel === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSugarLevel(opt)}
                      className={`h-10 px-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all focus-ring-green ${
                        active
                          ? 'bg-[#E5F2EC] border-[#0F6B54] text-[#0F6B54]'
                          : 'bg-white border-[#DCE5DF] text-[#344940] hover:border-[#0F6B54]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {item.addons && item.addons.length > 0 && (
            <div>
              <p className="text-sm font-bold text-[#12211B] mb-2">
                Tambahan <span className="text-xs font-normal text-[#52665E]">(opsional)</span>
              </p>
              <div className="space-y-2">
                {item.addons.map((addon) => {
                  const checked = selectedAddons.some((a) => a.id === addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors ${
                        checked
                          ? 'bg-[#E5F2EC] border-[#0F6B54]'
                          : 'bg-white border-[#DCE5DF] hover:border-[#0F6B54]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#12211B]">
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                            checked
                              ? 'bg-[#0F6B54] border-[#0F6B54] text-white'
                              : 'border-[#B8C7BF] bg-white'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        </span>
                        {addon.name}
                      </span>
                      <span className="text-xs font-bold text-[#0F6B54] tabular-nums">
                        +{formatRupiah(addon.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="item-custom-note"
              className="block text-sm font-bold text-[#12211B] mb-1.5"
            >
              Catatan untuk Barista{' '}
              <span className="text-xs font-normal text-[#52665E]">(opsional)</span>
            </label>
            <input
              id="item-custom-note"
              type="text"
              maxLength={80}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: es sedikit, pisah sedotan, potong dua"
              className="w-full h-11 px-3.5 rounded-xl border border-[#D4DDD8] text-sm text-[#12211B] placeholder:text-[#7E9088] focus:outline-none focus:border-[#0F6B54]"
            />
          </div>

          <div className="pt-2 border-t border-[#EBF0ED] flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Kurangi jumlah"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-10 rounded-xl border border-[#D4DFD9] disabled:opacity-40 flex items-center justify-center text-[#12211B]"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="w-6 text-center text-base font-extrabold text-[#12211B] tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Tambah jumlah"
                disabled={quantity >= maxAddable}
                onClick={() => setQuantity((q) => Math.min(maxAddable, q + 1))}
                className="w-10 h-10 rounded-xl bg-[#0F6B54] disabled:opacity-40 text-white flex items-center justify-center"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="submit"
              disabled={maxAddable <= 0}
              className="flex-1 h-12 px-4 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] disabled:opacity-50 text-white text-sm font-bold tabular-nums transition-colors focus-ring-green"
            >
              {maxAddable <= 0
                ? 'Stok di keranjang maksimal'
                : `Tambah · ${formatRupiah(totalPrice)}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
