import React, { useEffect, useState } from 'react';
import { Check, Clock, Minus, Plus, X } from 'lucide-react';
import {
  formatRupiah,
  getUnitPriceWithAddons,
  getVariantBasePrice,
} from '../../domain/cafeLogic';
import { getCategoryVisual } from '../../domain/categoryVisuals';
import type { ItemCustomization, MenuAddon, MenuItem, SelectedAddon } from '../../domain/types';

interface MenuCustomizeModalProps {
  item: MenuItem | null;
  onClose: () => void;
  onConfirm: (customization: ItemCustomization, quantity: number) => void;
}

export function MenuCustomizeModal({
  item,
  onClose,
  onConfirm,
}: MenuCustomizeModalProps) {
  const [temperature, setTemperature] = useState<string | undefined>(undefined);
  const [sugarLevel, setSugarLevel] = useState<string | undefined>(undefined);
  const [iceLevel, setIceLevel] = useState<string | undefined>(undefined);
  const [selectedAddons, setSelectedAddons] = useState<SelectedAddon[]>([]);
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!item) return;
    const defaultTemp = item.temperatureOptions?.[0];
    setTemperature(defaultTemp);
    setSugarLevel(item.sugarOptions?.[0]);
    setIceLevel(defaultTemp === 'Iced' ? item.iceOptions?.[0] : undefined);
    setSelectedAddons([]);
    setNote('');
    setQuantity(1);
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, onClose]);

  if (!item) return null;

  const visual = getCategoryVisual(item.category);
  const CategoryIcon = visual.icon;
  const maxQty = Math.max(1, item.stock);

  const toggleAddon = (addon: MenuAddon) => {
    setSelectedAddons((prev) => {
      const exists = prev.some((a) => a.id === addon.id);
      if (exists) return prev.filter((a) => a.id !== addon.id);
      return [...prev, { id: addon.id, name: addon.name, price: addon.price }];
    });
  };

  const basePrice = getVariantBasePrice(item, temperature);
  const unitPrice = getUnitPriceWithAddons(basePrice, selectedAddons);
  const totalPrice = unitPrice * quantity;

  const handleSelectTemp = (opt: string) => {
    setTemperature(opt);
    if (opt === 'Iced' && item.iceOptions?.length && !iceLevel) {
      setIceLevel(item.iceOptions[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(
      {
        temperature,
        sugarLevel,
        iceLevel: temperature === 'Iced' ? iceLevel : undefined,
        addons: selectedAddons,
        note: note.trim(),
      },
      quantity
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="customize-modal-title"
        className="w-full sm:max-w-lg max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Visual Header */}
        <div className={`relative px-5 pt-5 pb-4 bg-gradient-to-br ${visual.bg} border-b border-black/5`}>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#111F19] flex items-center justify-center shadow-xs transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="flex items-start gap-4 pr-10">
            <div className="w-14 h-14 rounded-2xl bg-white/80 backdrop-blur-xs flex items-center justify-center shadow-xs shrink-0">
              <CategoryIcon className={`w-7 h-7 ${visual.accent}`} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#3B4F47]">
                  {item.category}
                </span>
                <span className="text-[#3B4F47]/40">·</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3B4F47]">
                  <Clock className="w-3 h-3" aria-hidden="true" />~{item.prepMinutes} mnt
                </span>
              </div>
              <h2
                id="customize-modal-title"
                className="mt-0.5 text-xl font-extrabold text-[#111F19] leading-tight"
              >
                {item.name}
              </h2>
              {item.description && (
                <p className="mt-1 text-xs text-[#3B4F47] leading-relaxed">
                  {item.description}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Options */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Temperature / Size Variant */}
          {item.temperatureOptions && item.temperatureOptions.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-bold text-[#111F19]">Pilih Penyajian</label>
                <span className="text-[11px] font-semibold text-[#0F6B54] bg-[#E8F5EF] px-2 py-0.5 rounded-full">
                  Wajib
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {item.temperatureOptions.map((opt) => {
                  const selected = temperature === opt;
                  const optPrice = getVariantBasePrice(item, opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectTemp(opt)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        selected
                          ? 'border-[#0F6B54] bg-[#EDF7F2] ring-1 ring-[#0F6B54]'
                          : 'border-[#E2EAE5] bg-white hover:border-[#B6CFC2]'
                      }`}
                    >
                      <span className="block text-sm font-bold text-[#111F19]">{opt}</span>
                      <span className="block text-xs font-semibold text-[#52665E] tabular-nums mt-0.5">
                        {formatRupiah(optPrice)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sugar Level */}
          {item.sugarOptions && item.sugarOptions.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-bold text-[#111F19]">Tingkat Manis</label>
                <span className="text-[11px] text-[#52665E]">Pilih 1</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {item.sugarOptions.map((opt) => {
                  const selected = sugarLevel === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSugarLevel(opt)}
                      className={`h-10 px-2 rounded-xl border text-xs font-bold transition-all ${
                        selected
                          ? 'border-[#0F6B54] bg-[#0F6B54] text-white'
                          : 'border-[#E2EAE5] bg-white text-[#2E423A] hover:border-[#B6CFC2]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Ice Level (only for Iced) */}
          {temperature === 'Iced' && item.iceOptions && item.iceOptions.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-bold text-[#111F19]">Takaran Es</label>
                <span className="text-[11px] text-[#52665E]">Pilih 1</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {item.iceOptions.map((opt) => {
                  const selected = iceLevel === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setIceLevel(opt)}
                      className={`h-10 px-2 rounded-xl border text-xs font-bold transition-all ${
                        selected
                          ? 'border-[#0F6B54] bg-[#0F6B54] text-white'
                          : 'border-[#E2EAE5] bg-white text-[#2E423A] hover:border-[#B6CFC2]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Add-Ons */}
          {item.addons && item.addons.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-bold text-[#111F19]">Tambah Topping / Add-On</label>
                <span className="text-[11px] text-[#52665E]">Opsional</span>
              </div>
              <div className="space-y-2">
                {item.addons.map((addon) => {
                  const checked = selectedAddons.some((a) => a.id === addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left transition-all ${
                        checked
                          ? 'border-[#0F6B54] bg-[#EDF7F2]'
                          : 'border-[#E5ECE8] bg-white hover:border-[#C2D6CB]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? 'bg-[#0F6B54] border-[#0F6B54] text-white'
                              : 'border-[#C5D3CC] bg-white'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        </span>
                        <span className="text-sm font-semibold text-[#111F19] truncate">
                          {addon.name}
                        </span>
                      </span>
                      <span className="text-xs font-bold text-[#0F6B54] tabular-nums shrink-0">
                        +{formatRupiah(addon.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Note */}
          <div>
            <label htmlFor="item-custom-note" className="block text-sm font-bold text-[#111F19] mb-1.5">
              Catatan untuk Barista <span className="font-normal text-[#52665E]">(opsional)</span>
            </label>
            <input
              id="item-custom-note"
              type="text"
              maxLength={80}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: pisah es, sedotan kertas, hangatkan pastry..."
              className="w-full h-10 px-3.5 rounded-xl border border-[#DCE6E0] bg-[#FAFDFB] text-sm text-[#111F19] placeholder:text-[#869991] focus:outline-none focus:border-[#0F6B54] focus:bg-white"
            />
          </div>
        </div>

        {/* Bottom Sticky CTA */}
        <div className="px-5 py-4 bg-white border-t border-[#E6EEE9] flex items-center gap-3">
          <div className="inline-flex items-center gap-1 rounded-xl border border-[#DCE6E0] bg-[#F7FAF8] p-1">
            <button
              type="button"
              disabled={quantity <= 1}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Kurangi jumlah"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#111F19] hover:bg-white disabled:opacity-35 transition-colors"
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="w-7 text-center text-sm font-extrabold tabular-nums">{quantity}</span>
            <button
              type="button"
              disabled={quantity >= maxQty}
              onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
              aria-label="Tambah jumlah"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#111F19] hover:bg-white disabled:opacity-35 transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="submit"
            className="flex-1 h-11 px-4 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] text-white text-sm font-bold flex items-center justify-between gap-2 transition-colors shadow-sm"
          >
            <span>Tambah Keranjang</span>
            <span className="font-mono tabular-nums">{formatRupiah(totalPrice)}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
