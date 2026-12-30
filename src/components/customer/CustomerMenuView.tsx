import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Flame,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  Timer,
  X,
  Zap,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  calculateCartItemCount,
  calculateCartTotal,
  formatCustomizationSummary,
  formatRupiah,
  generateUpcomingPickupSlots,
  getTotalQtyInCartForProduct,
  getUnitPriceWithAddons,
  getVariantBasePrice,
  MIN_PICKUP_LEAD_MINUTES,
  SLOT_CAPACITY,
} from '../../domain/cafeLogic';
import { getCategoryVisual } from '../../domain/categoryVisuals';
import type { MenuItem } from '../../domain/types';
import { MenuCustomizeModal } from './MenuCustomizeModal';

interface CustomerMenuViewProps {
  onOpenCart: () => void;
  onOpenStatus: () => void;
}

export function CustomerMenuView({ onOpenCart, onOpenStatus }: CustomerMenuViewProps) {
  const { state, now, cart, myOrderIds, addToCart, updateCartQty } = useCafe();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);

  const visibleMenu = useMemo(
    () => state.menuItems.filter((item) => item.isActive),
    [state.menuItems]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleMenu.filter((item) => {
      if (onlyAvailable && item.stock <= 0) return false;
      const matchesCat =
        selectedCategory === 'Semua'
          ? true
          : selectedCategory === 'Favorit'
            ? Boolean(item.isBestSeller)
            : item.category === selectedCategory;
      const matchesQuery =
        q.length === 0 ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.description?.toLowerCase().includes(q) ?? false);
      return matchesCat && matchesQuery;
    });
  }, [visibleMenu, searchQuery, selectedCategory, onlyAvailable]);

  const cartCount = calculateCartItemCount(cart);
  const cartSubtotal = calculateCartTotal(cart, state.menuItems);
  const nextAvailableSlot = useMemo(() => {
    const slots = generateUpcomingPickupSlots(state.orders, now, 8, state.slotBaselineLoads);
    return slots.find((s) => !s.isFull) ?? slots[0] ?? null;
  }, [state.orders, now, state.slotBaselineLoads]);

  const myOrderIdSet = useMemo(() => new Set(myOrderIds), [myOrderIds]);
  const activeMyOrder = useMemo(
    () =>
      state.orders.find(
        (o) => myOrderIdSet.has(o.id) && o.status !== 'Selesai' && o.status !== 'Dibatalkan'
      ) ?? null,
    [state.orders, myOrderIdSet]
  );

  const activeVouchers = useMemo(
    () => state.vouchers.filter((v) => v.isActive),
    [state.vouchers]
  );

  const cartDetailed = useMemo(() => {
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

  const categoryTabs = useMemo(
    () => ['Semua', 'Favorit', ...state.categories],
    [state.categories]
  );

  const handleCardAction = (item: MenuItem) => {
    if (item.stock <= 0 || !state.storeStatus.isOpen) return;
    const hasOptions =
      (item.temperatureOptions && item.temperatureOptions.length > 0) ||
      (item.addons && item.addons.length > 0);
    if (hasOptions) {
      setCustomizingItem(item);
    } else {
      addToCart(item.id, {}, 1);
    }
  };

  return (
    <div className="space-y-6">
      {/* Compact Hero Banner — Real Cafe Ordering Vibe + Queue Efficiency Highlight */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0A4A3A] via-[#0F6B54] to-[#138266] text-white p-5 sm:p-7 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 w-56 h-56 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-20 -bottom-16 w-48 h-48 rounded-full bg-[#F4BE4F]/20 blur-2xl"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-semibold text-[#D1FAE5]">
              <Zap className="w-3.5 h-3.5 text-[#FCD34D]" aria-hidden="true" />
              <span>Order Online EduCafe · Tanpa Antre Kasir</span>
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              Pesan dari kelas, tinggal ambil saat siap.
            </h1>
            <p className="mt-1.5 text-sm text-[#D5EFE4] leading-relaxed">
              Pilih menu dan jam ambil sendiri (min. 15 menit), bayar non-tunai lewat QRIS atau
              E-Wallet, lalu langsung ambil saat siap tanpa antre.
            </p>
          </div>

          {/* Live Next Pickup Slot & Quota Pill */}
          <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-2.5 shrink-0">
            <div className="rounded-2xl bg-black/20 backdrop-blur-xs border border-white/15 px-4 py-3 min-w-[165px]">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#B6EBD7]">
                <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                Slot Tercepat
              </span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold tabular-nums">
                  {nextAvailableSlot ? nextAvailableSlot.timeLabel : '—'}
                </span>
                <span className="text-xs font-semibold text-[#D1FAE5]">WIB</span>
              </div>
              <p className="text-[11px] text-[#A7F3D0] mt-0.5 tabular-nums">
                {nextAvailableSlot
                  ? `Sisa ${nextAvailableSlot.remaining}/${SLOT_CAPACITY} · min. ${MIN_PICKUP_LEAD_MINUTES} mnt`
                  : `Kuota ${SLOT_CAPACITY} order / 15 mnt`}
              </p>
            </div>

            {activeMyOrder ? (
              <button
                type="button"
                onClick={onOpenStatus}
                className="rounded-2xl bg-white text-[#0B4F3E] hover:bg-[#ECFDF5] px-4 py-3 text-left transition-colors shadow-xs min-w-[160px]"
              >
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#0F6B54]">
                  Pesanan Aktif
                </span>
                <span className="mt-0.5 block text-lg font-extrabold tabular-nums">
                  {activeMyOrder.code}
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-[#0F6B54]">
                  {activeMyOrder.status}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </button>
            ) : (
              <div className="rounded-2xl bg-white/12 border border-white/15 px-4 py-3 min-w-[155px] flex flex-col justify-between">
                <span className="text-[11px] font-semibold text-[#D1FAE5]">Jam Operasional</span>
                <span className="text-sm font-extrabold mt-1">{state.storeStatus.openHoursLabel}</span>
                <span className="text-[11px] text-[#B6EBD7] mt-0.5">
                  Gedung EduCafe ITPLN
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Active Promo Strip */}
      {activeVouchers.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {activeVouchers.map((v) => (
            <div
              key={v.code}
              className="shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#DCE7E1] shadow-2xs text-xs"
            >
              <Tag className="w-3.5 h-3.5 text-[#0F6B54] shrink-0" aria-hidden="true" />
              <span className="font-extrabold text-[#0F6B54]">{v.code}</span>
              <span className="text-[#4B6057]">{v.title}</span>
            </div>
          ))}
        </div>
      )}

      {/* Main 2-Column Layout: Catalog + Desktop Sticky Cart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left: Menu Catalog */}
        <section className="lg:col-span-8 space-y-4" aria-label="Katalog menu EduCafe">
          {/* Search + Availability Toggle */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#6B8077] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kopi, matcha, croissant, waffle..."
                className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white border border-[#DCE6E0] text-sm text-[#111F19] placeholder:text-[#7E928A] focus:outline-none focus:border-[#0F6B54] shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-[#EEF4F1] flex items-center justify-center text-[#52665E]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setOnlyAvailable((v) => !v)}
              className={`h-11 px-4 rounded-2xl border text-xs font-bold whitespace-nowrap transition-colors ${
                onlyAvailable
                  ? 'bg-[#0F6B54] border-[#0F6B54] text-white'
                  : 'bg-white border-[#DCE6E0] text-[#354A41] hover:border-[#0F6B54]'
              }`}
            >
              Tersedia saja
            </button>
          </div>

          {/* Category Pill Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {categoryTabs.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`h-9 px-3.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#111F19] text-white shadow-xs'
                      : 'bg-white border border-[#DCE6E0] text-[#475B53] hover:border-[#0F6B54] hover:text-[#111F19]'
                  }`}
                >
                  {cat === 'Favorit' && (
                    <Flame
                      className={`w-3.5 h-3.5 ${active ? 'text-[#FCD34D]' : 'text-[#EA580C]'}`}
                      aria-hidden="true"
                    />
                  )}
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>

          {/* Menu Grid */}
          {filteredItems.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#E2EAE5] p-10 text-center">
              <p className="text-base font-bold text-[#111F19]">Menu tidak ditemukan</p>
              <p className="mt-1 text-sm text-[#52665E]">
                Coba kata kunci lain atau pilih kategori &ldquo;Semua&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('Semua');
                  setOnlyAvailable(false);
                }}
                className="mt-4 h-10 px-4 rounded-xl bg-[#EEF5F1] text-[#0F6B54] text-xs font-bold hover:bg-[#DFEFE6]"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredItems.map((item) => {
                const visual = getCategoryVisual(item.category);
                const Icon = visual.icon;
                const qtyInCart = getTotalQtyInCartForProduct(cart, item.id);
                const soldOut = item.stock <= 0;
                const lowStock = item.stock > 0 && item.stock <= 4;
                const variantPrices = item.variantPrices ? Object.values(item.variantPrices) : [];
                const displayMinPrice =
                  variantPrices.length > 0 ? Math.min(...variantPrices) : item.price;

                return (
                  <article
                    key={item.id}
                    className={`group rounded-2xl bg-white border border-[#E2EAE5] p-3.5 flex gap-3.5 transition-all ${
                      soldOut
                        ? 'opacity-65'
                        : 'hover:border-[#9AC4B3] hover:shadow-md hover:shadow-[#0F6B54]/5'
                    }`}
                  >
                    {/* Visual Thumbnail */}
                    <button
                      type="button"
                      disabled={soldOut || !state.storeStatus.isOpen}
                      onClick={() => handleCardAction(item)}
                      className={`relative w-22 h-22 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br ${visual.bg} flex flex-col items-center justify-center shrink-0 overflow-hidden transition-transform group-hover:scale-[1.02] disabled:scale-100`}
                    >
                      <Icon className={`w-8 h-8 ${visual.accent}`} aria-hidden="true" />
                      <span className="mt-1 text-[10px] font-bold tracking-wide text-black/50">
                        {item.category}
                      </span>

                      {item.isBestSeller && !soldOut && (
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[#111F19]/85 text-[#FCD34D] text-[9px] font-extrabold inline-flex items-center gap-0.5">
                          <Flame className="w-2.5 h-2.5" aria-hidden="true" />
                          Top
                        </span>
                      )}
                      {!item.isBestSeller && item.isNew && !soldOut && (
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[#0F6B54] text-white text-[9px] font-extrabold inline-flex items-center gap-0.5">
                          <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                          Baru
                        </span>
                      )}
                      {soldOut && (
                        <span className="absolute inset-0 bg-black/45 text-white text-[11px] font-extrabold flex items-center justify-center">
                          Habis
                        </span>
                      )}
                    </button>

                    {/* Content */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-[15px] font-bold text-[#111F19] leading-snug line-clamp-1">
                            {item.name}
                          </h3>
                          {qtyInCart > 0 && (
                            <span className="px-1.5 py-0.5 rounded-md bg-[#0F6B54] text-white text-[10px] font-extrabold tabular-nums shrink-0">
                              {qtyInCart}x
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="mt-0.5 text-xs text-[#5A6E66] line-clamp-2 leading-relaxed">
                            {item.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-2.5 flex items-end justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 text-[11px] text-[#60756C]">
                            <span className="inline-flex items-center gap-0.5">
                              <Clock className="w-3 h-3" aria-hidden="true" />
                              {item.prepMinutes}m
                            </span>
                            {item.temperatureOptions && item.temperatureOptions.length > 0 && (
                              <>
                                <span>·</span>
                                <span className="truncate max-w-[95px]">
                                  {item.temperatureOptions.join('/')}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="flex items-baseline gap-1.5 mt-0.5">
                            <span className="text-sm sm:text-[15px] font-extrabold text-[#111F19] tabular-nums">
                              {formatRupiah(displayMinPrice)}
                            </span>
                            {lowStock && (
                              <span className="text-[10px] font-bold text-[#B45309]">
                                Sisa {item.stock}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={soldOut || !state.storeStatus.isOpen}
                          onClick={() => handleCardAction(item)}
                          className="h-9 px-3 rounded-xl bg-[#EDF6F2] hover:bg-[#0F6B54] text-[#0F6B54] hover:text-white disabled:bg-[#F1F4F2] disabled:text-[#9AA9A2] text-xs font-bold inline-flex items-center gap-1 transition-colors shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{soldOut ? 'Habis' : 'Tambah'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Desktop Sticky Cart Panel */}
        <aside className="hidden lg:block lg:col-span-4 sticky top-22">
          <div className="rounded-3xl bg-white border border-[#E1EAE5] shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-[#ECF2EE] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4.5 h-4.5 text-[#0F6B54]" aria-hidden="true" />
                <h2 className="text-base font-extrabold text-[#111F19]">Keranjang</h2>
              </div>
              <span className="text-xs font-bold text-[#0F6B54] bg-[#EAF5EF] px-2.5 py-0.5 rounded-full tabular-nums">
                {cartCount} item
              </span>
            </div>

            {cartDetailed.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <div className="w-12 h-12 rounded-2xl bg-[#F2F7F4] text-[#7D948B] flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-5 h-5" aria-hidden="true" />
                </div>
                <p className="mt-3 text-sm font-bold text-[#111F19]">Keranjang masih kosong</p>
                <p className="mt-1 text-xs text-[#5A6E66] leading-relaxed">
                  Pilih kopi, teh, atau pastry di sebelah kiri untuk mulai memesan.
                </p>
              </div>
            ) : (
              <>
                <div className="max-h-[340px] overflow-y-auto divide-y divide-[#EEF3F0] px-5">
                  {cartDetailed.map(({ entry, product, unitPrice }) => {
                    const summary = formatCustomizationSummary(entry);
                    return (
                      <div key={entry.key} className="py-3.5 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#111F19] leading-snug">
                            {product.name}
                          </p>
                          {summary && (
                            <p className="text-[11px] text-[#5B7068] mt-0.5 leading-snug">
                              {summary}
                            </p>
                          )}
                          <p className="text-xs font-bold text-[#0F6B54] tabular-nums mt-1">
                            {formatRupiah(unitPrice * entry.quantity)}
                          </p>
                        </div>

                        <div className="inline-flex items-center gap-1 rounded-lg border border-[#DCE6E0] p-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(entry.key, -1)}
                            aria-label={`Kurangi ${product.name}`}
                            className="w-6 h-6 rounded-md hover:bg-[#F2F7F4] flex items-center justify-center text-[#111F19]"
                          >
                            <Minus className="w-3 h-3" aria-hidden="true" />
                          </button>
                          <span className="w-5 text-center text-xs font-extrabold tabular-nums">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(entry.key, 1)}
                            aria-label={`Tambah ${product.name}`}
                            className="w-6 h-6 rounded-md hover:bg-[#F2F7F4] flex items-center justify-center text-[#111F19]"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="px-5 py-4 bg-[#FAFDFB] border-t border-[#E6EFEA] space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#52665E]">Subtotal</span>
                    <span className="text-base font-extrabold text-[#111F19] tabular-nums">
                      {formatRupiah(cartSubtotal)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!state.storeStatus.isOpen}
                    onClick={onOpenCart}
                    className="w-full h-11 px-4 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-xs"
                  >
                    <span>Lanjut ke Pembayaran</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile Floating Checkout Bar (Ala GoFood / Fore) */}
      {cartCount > 0 && (
        <div className="lg:hidden fixed bottom-4 inset-x-4 z-30">
          <button
            type="button"
            onClick={onOpenCart}
            className="w-full h-14 px-4 rounded-2xl bg-[#0F6B54] hover:bg-[#0B5643] text-white shadow-xl shadow-[#0F6B54]/30 flex items-center justify-between gap-3 transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center font-extrabold text-sm tabular-nums">
                {cartCount}
              </span>
              <div className="text-left leading-tight">
                <span className="block text-[11px] text-[#C4F1DF] font-medium">
                  Total Keranjang
                </span>
                <span className="block text-sm font-extrabold tabular-nums">
                  {formatRupiah(cartSubtotal)}
                </span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold">
              Checkout
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </span>
          </button>
        </div>
      )}

      {/* Customization Bottom Sheet / Modal */}
      <MenuCustomizeModal
        item={customizingItem}
        onClose={() => setCustomizingItem(null)}
        onConfirm={(customization, qty) => {
          if (customizingItem) {
            addToCart(customizingItem.id, customization, qty);
          }
        }}
      />
    </div>
  );
}
