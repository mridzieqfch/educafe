import React, { useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Clock,
  Flame,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  calculateCartItemCount,
  calculateCartTotal,
  formatCustomizationSummary,
  formatRupiah,
  getTotalQtyInCartForProduct,
  getUnitPriceWithAddons,
  getVariantBasePrice,
} from '../../domain/cafeLogic';
import { DEFAULT_CUSTOMER_ORDER_ID } from '../../domain/seedData';
import type { MenuItem } from '../../domain/types';
import { MenuCustomizeModal } from './MenuCustomizeModal';

interface CustomerMenuViewProps {
  onOpenCart: () => void;
  onOpenStatus: () => void;
}

export function CustomerMenuView({ onOpenCart, onOpenStatus }: CustomerMenuViewProps) {
  const {
    state,
    serverTime,
    currentUser,
    activeCustomerOrderId,
    cart,
    addToCart,
    updateCartQty,
  } = useCafe();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);

  const visibleMenuItems = useMemo(
    () => state.menuItems.filter((item) => item.isActive !== false),
    [state.menuItems]
  );

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return visibleMenuItems.filter((item) => {
      if (onlyAvailable && item.stock <= 0) return false;
      const matchesCategory =
        selectedCategory === 'Semua' || item.category === selectedCategory;
      const matchesQuery =
        query.length === 0 ||
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        (item.description?.toLowerCase().includes(query) ?? false);
      return matchesCategory && matchesQuery;
    });
  }, [visibleMenuItems, searchQuery, selectedCategory, onlyAvailable]);

  const totalItems = calculateCartItemCount(cart);
  const totalPrice = calculateCartTotal(cart, state.menuItems);

  const activeOrdersCount = useMemo(() => {
    const email = currentUser?.email.toLowerCase();
    return state.orders.filter(
      (o) =>
        o.status !== 'Selesai' &&
        o.status !== 'Dibatalkan' &&
        ((email && o.customerEmail.toLowerCase() === email) ||
          o.id === activeCustomerOrderId ||
          o.id === DEFAULT_CUSTOMER_ORDER_ID)
    ).length;
  }, [state.orders, currentUser, activeCustomerOrderId]);

  const activeVouchers = useMemo(
    () => state.vouchers.filter((v) => v.isActive),
    [state.vouchers]
  );

  const categoryTabs = useMemo(
    () => ['Semua', ...state.categories],
    [state.categories]
  );

  const cartDetailedItems = useMemo(() => {
    const map = new Map(state.menuItems.map((m) => [m.id, m]));
    return cart
      .map((entry) => {
        const product = map.get(entry.menuItemId);
        if (!product) return null;
        const basePrice = getVariantBasePrice(product, entry.temperature);
        const unitPrice = getUnitPriceWithAddons(basePrice, entry.addons);
        return { entry, product, unitPrice };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [cart, state.menuItems]);

  return (
    <div className="pb-24 lg:pb-12">
      {/* Page Heading matching Concept Page 2 */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-[#52665E]">
            <span>Ambil hari ini</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Jam server {serverTime.timeLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>Jeda min. {state.minLeadMinutes} mnt</span>
          </div>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#12211B]">
            Menu EduCafe
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenStatus}
          aria-label="Lihat status pesanan"
          className="md:hidden relative min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white border border-[#DCE6E0] hover:border-[#0F6B54] text-[#12211B] inline-flex items-center justify-center gap-1.5 transition-colors focus-ring-green shrink-0"
        >
          <ClipboardCheck className="w-5 h-5 text-[#0F6B54]" aria-hidden="true" />
          {activeOrdersCount > 0 && (
            <span className="text-xs font-bold text-[#0F6B54] tabular-nums">
              {activeOrdersCount}
            </span>
          )}
        </button>
      </div>

      {/* Active Campus Promo Strip */}
      {activeVouchers.length > 0 && (
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
          {activeVouchers.map((voucher) => (
            <div
              key={voucher.code}
              className="shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#E8F4EE] border border-[#CBE4D7] text-xs text-[#0B5643]"
            >
              <Tag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono font-extrabold">{voucher.code}</span>
              <span className="text-[#356151]">{voucher.title}</span>
            </div>
          ))}
        </div>
      )}

      {/* Responsive 2-column desktop layout: Menu Catalog + Sticky Cart Summary */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-8 space-y-5" aria-label="Daftar menu">
          {/* Search Input */}
          <div className="relative">
            <Search
              className="w-5 h-5 text-[#6D8078] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Cari menu"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu, bahan, atau kategori..."
              className="w-full h-12 pl-12 pr-11 rounded-2xl bg-white border border-[#DCE5DF] text-[15px] text-[#12211B] placeholder:text-[#788A82] focus:outline-none focus:border-[#0F6B54] focus:ring-2 focus:ring-[#0F6B54]/15 transition"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setSearchQuery('')}
                className="w-8 h-8 rounded-lg text-[#52665E] hover:text-[#12211B] flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Interactive Category Filter Buttons + Available Toggle */}
          <div className="flex items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filter kategori menu"
              className="flex items-center gap-2 overflow-x-auto pb-1"
            >
              {categoryTabs.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(category)}
                    className={`min-h-[40px] px-4 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-ring-green ${
                      active
                        ? 'bg-[#132620] text-white'
                        : 'bg-white text-[#344940] border border-[#DCE5DF] hover:border-[#0F6B54] hover:text-[#0F6B54]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setOnlyAvailable((prev) => !prev)}
              className={`min-h-[38px] px-3 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                onlyAvailable
                  ? 'bg-[#E5F2EC] border-[#0F6B54] text-[#0F6B54]'
                  : 'bg-white border-[#DCE5DF] text-[#52665E] hover:border-[#0F6B54]'
              }`}
            >
              Tersedia saja
            </button>
          </div>

          {/* Menu Items List */}
          {filteredItems.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#E2EAE5] p-10 text-center">
              <p className="text-base font-bold text-[#12211B]">
                Menu tidak ditemukan
              </p>
              <p className="mt-1 text-sm text-[#52665E]">
                Coba gunakan kata kunci lain atau tampilkan semua kategori.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('Semua');
                  setOnlyAvailable(false);
                }}
                className="mt-4 h-10 px-4 rounded-xl bg-[#0F6B54] text-white text-sm font-semibold hover:bg-[#0B5643] transition-colors"
              >
                Tampilkan semua menu
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((item) => {
                const isOutOfStock = item.stock <= 0;
                const isLowStock = item.stock > 0 && item.stock <= 3;
                const qtyInCart = getTotalQtyInCartForProduct(cart, item.id);
                const firstCartLine = cart.find((c) => c.menuItemId === item.id);
                const hasCustomOptions = Boolean(
                  item.temperatureOptions?.length ||
                    item.sugarOptions?.length ||
                    item.addons?.length
                );

                return (
                  <article
                    key={item.id}
                    className={`rounded-2xl bg-white border border-[#E2EAE5] p-3.5 sm:p-4 flex items-center justify-between gap-3 sm:gap-4 transition-colors ${
                      isOutOfStock ? 'opacity-80' : 'hover:border-[#BDD5C9]'
                    }`}
                  >
                    <div
                      className={`flex items-start gap-3 sm:gap-4 min-w-0 flex-1 ${
                        !isOutOfStock ? 'cursor-pointer' : ''
                      }`}
                      onClick={() => {
                        if (!isOutOfStock) setCustomizingItem(item);
                      }}
                    >
                      <div
                        className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-lg sm:text-xl font-extrabold shrink-0 ${
                          isOutOfStock
                            ? 'bg-[#EDF1EE] text-[#7A8C84]'
                            : 'bg-[#E5F2EC] text-[#0F6B54]'
                        }`}
                        aria-hidden="true"
                      >
                        {item.monogram}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h2 className="text-[15px] sm:text-base font-bold text-[#12211B] truncate">
                            {item.name}
                          </h2>
                          {item.isBestSeller && !isOutOfStock && (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[10px] font-bold">
                              <Flame className="w-2.5 h-2.5" aria-hidden="true" />
                              Favorit
                            </span>
                          )}
                          {item.isNew && !isOutOfStock && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#E0F2FE] text-[#0369A1] text-[10px] font-bold">
                              New
                            </span>
                          )}
                        </div>

                        {item.description && (
                          <p className="mt-0.5 text-xs text-[#52665E] line-clamp-1">
                            {item.description}
                          </p>
                        )}

                        <p className="mt-1 text-xs text-[#52665E] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              isOutOfStock
                                ? 'text-[#B91C1C] font-semibold'
                                : isLowStock
                                  ? 'text-[#B45309] font-semibold'
                                  : 'text-[#52665E]'
                            }
                          >
                            {isOutOfStock
                              ? 'Stok habis'
                              : isLowStock
                                ? `Sisa ${item.stock} porsi`
                                : 'Stok tersedia'}
                          </span>
                          {item.prepMinutes && !isOutOfStock && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-0.5 tabular-nums">
                                <Clock className="w-3 h-3" aria-hidden="true" />~
                                {item.prepMinutes} mnt
                              </span>
                            </>
                          )}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                          {item.variantPrices &&
                          Object.keys(item.variantPrices).length > 1 ? (
                            <div className="flex flex-wrap items-center gap-1.5 text-xs tabular-nums">
                              {Object.entries(item.variantPrices).map(([label, vPrice]) => (
                                <span
                                  key={label}
                                  className="px-2 py-0.5 rounded-md bg-[#F2F7F4] border border-[#DFECE5] text-[#12211B] font-semibold"
                                >
                                  <span className="text-[#52665E] font-medium">{label}</span>{' '}
                                  {formatRupiah(vPrice)}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm sm:text-[15px] font-bold text-[#12211B] tabular-nums">
                              {formatRupiah(item.price)}
                              {item.temperatureOptions?.length === 1 && (
                                <span className="ml-1.5 text-xs font-medium text-[#52665E]">
                                  ({item.temperatureOptions[0]})
                                </span>
                              )}
                            </p>
                          )}
                          {!isOutOfStock && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCustomizingItem(item);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F6B54] hover:underline"
                            >
                              <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
                              {hasCustomOptions ? 'Pilih varian / add-on' : 'Catatan'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isOutOfStock ? (
                        <button
                          type="button"
                          disabled
                          aria-label={`${item.name} habis`}
                          className="min-h-[44px] px-4 rounded-xl bg-[#EEF0ED] text-[#6B7A73] text-sm font-semibold whitespace-nowrap"
                        >
                          Habis
                        </button>
                      ) : qtyInCart > 0 && firstCartLine ? (
                        <div className="inline-flex items-center gap-1.5 sm:gap-2">
                          <button
                            type="button"
                            aria-label={`Kurangi ${item.name}`}
                            onClick={() => updateCartQty(firstCartLine.key, -1)}
                            className="w-10 h-10 rounded-xl bg-white border border-[#D4DFD9] hover:border-[#0F6B54] text-[#12211B] flex items-center justify-center transition-colors focus-ring-green"
                          >
                            <Minus className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <span
                            className="w-5 text-center text-sm font-bold text-[#12211B] tabular-nums"
                            aria-label={`Jumlah ${item.name}`}
                          >
                            {qtyInCart}
                          </span>
                          <button
                            type="button"
                            aria-label={`Tambah ${item.name}`}
                            disabled={qtyInCart >= item.stock}
                            onClick={() => addToCart(item.id)}
                            className="w-10 h-10 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] disabled:opacity-40 text-white flex items-center justify-center transition-colors focus-ring-green"
                          >
                            <Plus className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Tambah ${item.name} ke keranjang`}
                          onClick={() => addToCart(item.id)}
                          className="w-11 h-11 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] active:scale-[0.97] text-white flex items-center justify-center transition-all focus-ring-green"
                        >
                          <Plus className="w-5 h-5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Desktop Side Cart Summary Panel */}
        <aside className="hidden lg:block lg:col-span-4 sticky top-24">
          <div className="rounded-2xl bg-white border border-[#E2EAE5] p-6">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EBF0ED]">
              <h2 className="text-base font-bold text-[#12211B]">Keranjang kamu</h2>
              <span className="text-xs font-semibold text-[#52665E] tabular-nums">
                {totalItems} item
              </span>
            </div>

            {cartDetailedItems.length === 0 ? (
              <div className="py-8 text-center">
                <ShoppingBag
                  className="w-8 h-8 text-[#9BB0A5] mx-auto mb-2.5"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-[#52665E]">
                  Belum ada menu dipilih. Tekan + untuk tambah cepat atau klik menu untuk atur varian.
                </p>
              </div>
            ) : (
              <>
                <ul className="divide-y divide-[#EEF3F0] my-2 max-h-72 overflow-y-auto pr-1">
                  {cartDetailedItems.map(({ entry, product, unitPrice }) => {
                    const summary = formatCustomizationSummary(entry);
                    return (
                      <li
                        key={entry.key}
                        className="py-3 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#12211B] truncate">
                            {product.name}
                          </p>
                          {summary && (
                            <p className="text-[11px] text-[#52665E] mt-0.5 truncate">
                              {summary}
                            </p>
                          )}
                          {entry.note && (
                            <p className="text-[11px] italic text-[#0F6B54] mt-0.5 truncate">
                              “{entry.note}”
                            </p>
                          )}
                          <p className="text-xs text-[#52665E] tabular-nums mt-0.5">
                            {entry.quantity} × {formatRupiah(unitPrice)}
                          </p>
                        </div>
                        <p className="text-sm font-bold text-[#12211B] tabular-nums shrink-0">
                          {formatRupiah(unitPrice * entry.quantity)}
                        </p>
                      </li>
                    );
                  })}
                </ul>

                <div className="pt-4 mt-2 border-t border-[#EBF0ED] flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#52665E]">Subtotal</span>
                  <span className="text-lg font-extrabold text-[#12211B] tabular-nums">
                    {formatRupiah(totalPrice)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onOpenCart}
                  className="mt-5 w-full h-12 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] active:scale-[0.99] text-white text-sm font-semibold transition-all focus-ring-green"
                >
                  Checkout &amp; pilih jadwal
                </button>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile Floating Bottom Cart Bar matching Concept Page 2 */}
      {totalItems > 0 && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 p-3 bg-gradient-to-t from-[#F5F8F6] via-[#F5F8F6]/95 to-transparent">
          <button
            type="button"
            onClick={onOpenCart}
            className="w-full h-14 px-5 rounded-2xl bg-[#0F6B54] hover:bg-[#0B5643] active:scale-[0.99] text-white shadow-lg shadow-[#0F6B54]/20 flex items-center justify-between gap-4 transition-all focus-ring-green"
          >
            <span className="text-sm font-semibold tabular-nums whitespace-nowrap">
              {totalItems} item · {formatRupiah(totalPrice)}
            </span>
            <span className="text-sm font-bold whitespace-nowrap">
              Lihat keranjang
            </span>
          </button>
        </div>
      )}

      {/* Customization Modal */}
      {customizingItem && (
        <MenuCustomizeModal
          item={customizingItem}
          alreadyInCartQty={getTotalQtyInCartForProduct(cart, customizingItem.id)}
          onClose={() => setCustomizingItem(null)}
          onConfirm={(customization, qty) =>
            addToCart(customizingItem.id, customization, qty)
          }
        />
      )}
    </div>
  );
}
