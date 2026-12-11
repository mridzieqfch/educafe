import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import { formatRupiah } from '../../domain/cafeLogic';
import type { MenuItem } from '../../domain/types';

export function AdminMenuView() {
  const {
    state,
    addCategory,
    deleteCategory,
    addMenuItem,
    updateMenuItem,
    adjustMenuStock,
    toggleMenuItemActive,
    deleteMenuItem,
    pushToast,
  } = useCafe();
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');

  // Inline new category form
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryError, setCategoryError] = useState<string | null>(null);

  // Add / Edit product modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState(state.categories[0] ?? 'Kopi');
  const [formPrice, setFormPrice] = useState('15000');
  const [formIcedPrice, setFormIcedPrice] = useState('');
  const [formHotPrice, setFormHotPrice] = useState('');
  const [formLiterPrice, setFormLiterPrice] = useState('');
  const [formStock, setFormStock] = useState('10');
  const [formDescription, setFormDescription] = useState('');
  const [formPrepMinutes, setFormPrepMinutes] = useState('4');
  const [formBestSeller, setFormBestSeller] = useState(false);
  const [formIsNew, setFormIsNew] = useState(false);
  const [formDrinkOptions, setFormDrinkOptions] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'Semua') return state.menuItems;
    return state.menuItems.filter((item) => item.category === selectedCategory);
  }, [state.menuItems, selectedCategory]);

  const lowStockItems = useMemo(
    () => state.menuItems.filter((item) => item.isActive !== false && item.stock <= 3),
    [state.menuItems]
  );

  const openAddModal = () => {
    setEditingItem(null);
    setFormName('');
    const defaultCat =
      selectedCategory !== 'Semua' ? selectedCategory : state.categories[0] ?? 'Coffee';
    setFormCategory(defaultCat);
    setFormPrice('17000');
    setFormIcedPrice('');
    setFormHotPrice('');
    setFormLiterPrice('');
    setFormStock('10');
    setFormDescription('');
    setFormPrepMinutes('4');
    setFormBestSeller(false);
    setFormIsNew(false);
    setFormDrinkOptions(
      ['coffee', 'non coffee', 'tea'].includes(defaultCat.toLowerCase())
    );
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormCategory(item.category);
    setFormPrice(String(item.price));
    setFormIcedPrice(
      item.variantPrices?.['Iced'] !== undefined ? String(item.variantPrices['Iced']) : ''
    );
    setFormHotPrice(
      item.variantPrices?.['Hot'] !== undefined ? String(item.variantPrices['Hot']) : ''
    );
    setFormLiterPrice(
      item.variantPrices?.['1 Liter'] !== undefined ? String(item.variantPrices['1 Liter']) : ''
    );
    setFormStock(String(item.stock));
    setFormDescription(item.description ?? '');
    setFormPrepMinutes(String(item.prepMinutes ?? 4));
    setFormBestSeller(Boolean(item.isBestSeller));
    setFormIsNew(Boolean(item.isNew));
    setFormDrinkOptions(Boolean(item.temperatureOptions?.length));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveProduct = (event: React.FormEvent) => {
    event.preventDefault();
    const variantPrices: Record<string, number> = {};
    if (formDrinkOptions) {
      const icedNum = Number(formIcedPrice);
      const hotNum = Number(formHotPrice);
      const literNum = Number(formLiterPrice);
      if (formIcedPrice.trim() && Number.isFinite(icedNum) && icedNum > 0) {
        variantPrices['Iced'] = Math.round(icedNum);
      }
      if (formHotPrice.trim() && Number.isFinite(hotNum) && hotNum > 0) {
        variantPrices['Hot'] = Math.round(hotNum);
      }
      if (formLiterPrice.trim() && Number.isFinite(literNum) && literNum > 0) {
        variantPrices['1 Liter'] = Math.round(literNum);
      }
    }
    const basePrice =
      variantPrices['Iced'] ?? variantPrices['Hot'] ?? variantPrices['1 Liter'] ?? Number(formPrice);

    const payload = {
      name: formName,
      category: formCategory,
      price: basePrice,
      variantPrices: Object.keys(variantPrices).length > 0 ? variantPrices : undefined,
      stock: Number(formStock),
      description: formDescription,
      prepMinutes: Number(formPrepMinutes) || 4,
      isBestSeller: formBestSeller,
      isNew: formIsNew,
      hasDrinkOptions: formDrinkOptions,
    };
    const result = editingItem
      ? updateMenuItem(editingItem.id, payload)
      : addMenuItem(payload);

    if (result.error) {
      setFormError(result.error);
      return;
    }
    setModalOpen(false);
  };

  const handleSaveCategory = (event: React.FormEvent) => {
    event.preventDefault();
    const result = addCategory(newCategoryName);
    if (result.error) {
      setCategoryError(result.error);
      return;
    }
    setSelectedCategory(newCategoryName.trim());
    setNewCategoryName('');
    setCategoryError(null);
    setAddingCategory(false);
  };

  const handleDeleteCategory = (cat: string) => {
    const res = deleteCategory(cat);
    if (res.error) {
      setCategoryError(res.error);
      return;
    }
    if (selectedCategory === cat) {
      setSelectedCategory('Semua');
    }
    setCategoryError(null);
  };

  const handleDeleteProduct = (item: MenuItem) => {
    const res = deleteMenuItem(item.id);
    if (res.error) {
      pushToast({ title: 'Tidak dapat menghapus produk', description: res.error, tone: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header matching Concept Page 6 */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141E30]">
            Menu &amp; stok
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            Perubahan stok, harga, dan status aktif langsung tersinkronisasi ke halaman pelanggan.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="h-11 px-5 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-ring-admin"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah produk</span>
        </button>
      </div>

      {/* Low Stock Alert Strip */}
      {lowStockItems.length > 0 && (
        <div
          role="status"
          className="rounded-2xl bg-[#FEF9EC] border border-[#F6DF9F] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#854D0E]"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
            <span className="font-semibold">
              Perlu restok ({lowStockItems.length} menu):{' '}
              {lowStockItems.map((i) => `${i.name} (${i.stock})`).join(', ')}
            </span>
          </div>
        </div>
      )}

      {/* 2-Column Workspace: Category Panel + Product Stock Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Category Selector Panel */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#DFE6F0] p-4 space-y-2">
          <h2 className="px-2 py-1 text-sm font-bold text-[#141E30]">Kategori</h2>

          <div className="space-y-1.5" role="tablist" aria-label="Filter kategori produk">
            {['Semua', ...state.categories].map((category) => {
              const active = selectedCategory === category;
              const count =
                category === 'Semua'
                  ? state.menuItems.length
                  : state.menuItems.filter((m) => m.category === category).length;
              return (
                <div key={category} className="flex items-center gap-1">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedCategory(category);
                      setCategoryError(null);
                    }}
                    className={`flex-1 min-h-[42px] px-3.5 rounded-xl text-left text-sm font-semibold flex items-center justify-between transition-colors focus-ring-admin ${
                      active
                        ? 'bg-[#E9F0FC] text-[#224391]'
                        : 'bg-[#F6F8FB] text-[#33435B] hover:bg-[#EEF2F8]'
                    }`}
                  >
                    <span className="truncate">{category}</span>
                    <span className="text-xs font-mono opacity-75 tabular-nums">{count}</span>
                  </button>
                  {category !== 'Semua' && count === 0 && (
                    <button
                      type="button"
                      aria-label={`Hapus kategori ${category}`}
                      onClick={() => handleDeleteCategory(category)}
                      className="w-9 h-10 rounded-xl text-[#7A8BA3] hover:text-[#B91C1C] hover:bg-[#FCEAEA] flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {categoryError && !addingCategory && (
            <p role="alert" className="text-xs font-medium text-[#B91C1C] px-1">
              {categoryError}
            </p>
          )}

          {!addingCategory ? (
            <button
              type="button"
              onClick={() => {
                setAddingCategory(true);
                setCategoryError(null);
              }}
              className="w-full min-h-[42px] mt-2 px-3.5 rounded-xl border border-dashed border-[#C7D3E5] hover:border-[#294D9E] hover:text-[#294D9E] text-sm font-semibold text-[#475870] transition-colors focus-ring-admin"
            >
              Tambah kategori
            </button>
          ) : (
            <form onSubmit={handleSaveCategory} className="pt-2 space-y-2">
              <input
                type="text"
                aria-label="Nama kategori baru"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Nama kategori"
                className="w-full h-10 px-3 rounded-xl border border-[#D4DFEE] text-sm text-[#141E30] focus:outline-none focus:border-[#294D9E]"
              />
              {categoryError && (
                <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                  {categoryError}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAddingCategory(false);
                    setNewCategoryName('');
                    setCategoryError(null);
                  }}
                  className="h-9 rounded-lg border border-[#D4DFEE] text-xs font-semibold text-[#475870] hover:bg-[#F3F6FA]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-[#294D9E] hover:bg-[#1F3D82] text-white text-xs font-semibold"
                >
                  Simpan
                </button>
              </div>
            </form>
          )}
        </aside>

        {/* Product Table */}
        <div className="lg:col-span-9 space-y-3">
          <section
            aria-label="Daftar produk dan stok"
            className="bg-white rounded-2xl border border-[#DFE6F0] overflow-hidden"
          >
            {filteredProducts.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-base font-bold text-[#141E30]">
                  Belum ada produk di kategori {selectedCategory}
                </p>
                <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-4 h-10 px-4 rounded-xl bg-[#294D9E] text-white text-sm font-semibold hover:bg-[#1F3D82]"
                >
                  Tambah produk pertama
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E8EEF6] text-xs font-semibold text-[#5B6B82]">
                      <th className="py-3.5 px-5">Produk</th>
                      <th className="py-3.5 px-3">Harga</th>
                      <th className="py-3.5 px-3">Stok &amp; cepat</th>
                      <th className="py-3.5 px-5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF1F7]">
                    {filteredProducts.map((item) => {
                      const available = item.stock > 0;
                      const isHidden = item.isActive === false;
                      return (
                        <tr
                          key={item.id}
                          className={`hover:bg-[#F9FBFE] transition-colors ${
                            isHidden ? 'opacity-60' : ''
                          }`}
                        >
                          <td className="py-4 px-5">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[15px] text-[#141E30]">
                                {item.name}
                              </span>
                              {isHidden && (
                                <span className="px-2 py-0.5 rounded bg-[#EDF1F7] text-[#5B6B82] text-[10px] font-bold">
                                  Disembunyikan
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#5B6B82] mt-0.5">
                              {item.category}
                              {item.temperatureOptions?.length ? ' · Varian Suhu/Gula' : ''}
                            </p>
                          </td>

                          <td className="py-4 px-3 text-sm font-semibold text-[#141E30] tabular-nums whitespace-nowrap">
                            {item.variantPrices &&
                            Object.keys(item.variantPrices).length > 1 ? (
                              <div className="space-y-0.5 text-xs">
                                {Object.entries(item.variantPrices).map(([label, vPrice]) => (
                                  <div key={label}>
                                    <span className="text-[#5B6B82]">{label}:</span>{' '}
                                    <span>{formatRupiah(vPrice)}</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              formatRupiah(item.price)
                            )}
                          </td>

                          <td className="py-4 px-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-block px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums ${
                                  !available
                                    ? 'bg-[#FCEAEA] text-[#A6222B]'
                                    : item.stock <= 3
                                      ? 'bg-[#FEF4DF] text-[#9A5B06]'
                                      : 'bg-[#E2F5EC] text-[#0E6A4C]'
                                }`}
                              >
                                {available ? `Tersedia (${item.stock})` : 'Habis'}
                              </span>
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Kurangi stok ${item.name} 1`}
                                  onClick={() => adjustMenuStock(item.id, -1)}
                                  className="h-7 px-2 rounded-lg bg-[#F3F6FA] hover:bg-[#E2E8F0] text-xs font-bold text-[#33435B]"
                                >
                                  -1
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Tambah stok ${item.name} 5`}
                                  onClick={() => adjustMenuStock(item.id, 5)}
                                  className="h-7 px-2 rounded-lg bg-[#E9F0FC] hover:bg-[#D4E2FA] text-xs font-bold text-[#224391]"
                                >
                                  +5
                                </button>
                              </div>
                            </div>
                          </td>

                          <td className="py-4 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                title={isHidden ? 'Tampilkan di menu pelanggan' : 'Sembunyikan dari menu pelanggan'}
                                aria-label={isHidden ? `Tampilkan ${item.name}` : `Sembunyikan ${item.name}`}
                                onClick={() => toggleMenuItemActive(item.id)}
                                className="w-9 h-9 rounded-xl bg-white border border-[#D4DFEE] hover:border-[#294D9E] text-[#475870] hover:text-[#294D9E] flex items-center justify-center transition-colors"
                              >
                                {isHidden ? (
                                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                                ) : (
                                  <Eye className="w-4 h-4" aria-hidden="true" />
                                )}
                              </button>
                              <button
                                type="button"
                                aria-label={`Ubah ${item.name}`}
                                onClick={() => openEditModal(item)}
                                className="min-h-[36px] px-3.5 rounded-xl bg-white border border-[#D4DFEE] hover:border-[#294D9E] hover:text-[#294D9E] text-[#1E2B42] text-xs sm:text-sm font-semibold transition-colors focus-ring-admin"
                              >
                                Ubah
                              </button>
                              <button
                                type="button"
                                title="Hapus produk"
                                aria-label={`Hapus ${item.name}`}
                                onClick={() => handleDeleteProduct(item)}
                                className="w-9 h-9 rounded-xl border border-[#F3D1D1] text-[#B91C1C] hover:bg-[#FCEAEA] flex items-center justify-center transition-colors"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <p className="text-xs text-[#5B6B82] px-1">
            Stok 0 otomatis menampilkan tombol Habis di menu pelanggan dan menyesuaikan keranjang aktif.
          </p>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
          className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#DFE6F0] p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#EDF1F7]">
              <h2
                id="product-modal-title"
                className="text-lg font-bold text-[#141E30]"
              >
                {editingItem ? `Ubah ${editingItem.name}` : 'Tambah produk baru'}
              </h2>
              <button
                type="button"
                aria-label="Tutup modal"
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 rounded-lg text-[#5B6B82] hover:bg-[#F3F6FA] flex items-center justify-center"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="product-name"
                  className="block text-sm font-semibold text-[#1E2B42] mb-1.5"
                >
                  Nama produk
                </label>
                <input
                  id="product-name"
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: Es Kopi Aren"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] text-sm text-[#141E30] focus:outline-none focus:border-[#294D9E]"
                />
              </div>

              <div>
                <label
                  htmlFor="product-desc"
                  className="block text-sm font-semibold text-[#1E2B42] mb-1.5"
                >
                  Deskripsi singkat
                </label>
                <input
                  id="product-desc"
                  type="text"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Contoh: Espresso dengan susu segar dan gula aren."
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] text-sm text-[#141E30] focus:outline-none focus:border-[#294D9E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="product-category"
                    className="block text-sm font-semibold text-[#1E2B42] mb-1.5"
                  >
                    Kategori
                  </label>
                  <select
                    id="product-category"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] bg-white text-sm text-[#141E30] focus:outline-none focus:border-[#294D9E]"
                  >
                    {state.categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="product-prep"
                    className="block text-sm font-semibold text-[#1E2B42] mb-1.5"
                  >
                    Estimasi buat (mnt)
                  </label>
                  <input
                    id="product-prep"
                    type="number"
                    min={1}
                    max={30}
                    value={formPrepMinutes}
                    onChange={(e) => setFormPrepMinutes(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] text-sm text-[#141E30] tabular-nums focus:outline-none focus:border-[#294D9E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="product-price"
                    className="block text-sm font-semibold text-[#1E2B42] mb-1.5"
                  >
                    Harga (Rp)
                  </label>
                  <input
                    id="product-price"
                    type="number"
                    min={500}
                    step={500}
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] text-sm text-[#141E30] tabular-nums focus:outline-none focus:border-[#294D9E]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="product-stock"
                      className="text-sm font-semibold text-[#1E2B42]"
                    >
                      Stok
                    </label>
                    <button
                      type="button"
                      onClick={() => setFormStock('0')}
                      className="text-xs font-semibold text-[#A6222B] hover:underline"
                    >
                      Set habis (0)
                    </button>
                  </div>
                  <input
                    id="product-stock"
                    type="number"
                    min={0}
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] text-sm text-[#141E30] tabular-nums focus:outline-none focus:border-[#294D9E]"
                  />
                </div>
              </div>

              {formDrinkOptions && (
                <div className="rounded-xl bg-[#F6F8FB] border border-[#E6ECF5] p-3.5 space-y-2.5">
                  <p className="text-xs font-bold text-[#1E2B42]">
                    Harga per varian sajian (kosongkan jika tidak tersedia)
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label htmlFor="price-iced" className="block text-[11px] font-semibold text-[#5B6B82] mb-1">
                        Iced (Rp)
                      </label>
                      <input
                        id="price-iced"
                        type="number"
                        min={0}
                        step={500}
                        value={formIcedPrice}
                        onChange={(e) => setFormIcedPrice(e.target.value)}
                        placeholder="-"
                        className="w-full h-9 px-2.5 rounded-lg border border-[#D4DFEE] bg-white text-xs tabular-nums text-[#141E30]"
                      />
                    </div>
                    <div>
                      <label htmlFor="price-hot" className="block text-[11px] font-semibold text-[#5B6B82] mb-1">
                        Hot (Rp)
                      </label>
                      <input
                        id="price-hot"
                        type="number"
                        min={0}
                        step={500}
                        value={formHotPrice}
                        onChange={(e) => setFormHotPrice(e.target.value)}
                        placeholder="-"
                        className="w-full h-9 px-2.5 rounded-lg border border-[#D4DFEE] bg-white text-xs tabular-nums text-[#141E30]"
                      />
                    </div>
                    <div>
                      <label htmlFor="price-liter" className="block text-[11px] font-semibold text-[#5B6B82] mb-1">
                        1 Liter (Rp)
                      </label>
                      <input
                        id="price-liter"
                        type="number"
                        min={0}
                        step={1000}
                        value={formLiterPrice}
                        onChange={(e) => setFormLiterPrice(e.target.value)}
                        placeholder="-"
                        className="w-full h-9 px-2.5 rounded-lg border border-[#D4DFEE] bg-white text-xs tabular-nums text-[#141E30]"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E2B42] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formDrinkOptions}
                    onChange={(e) => setFormDrinkOptions(e.target.checked)}
                    className="rounded border-[#C7D3E5] text-[#294D9E]"
                  />
                  Opsi Iced / Hot / 1 Liter
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E2B42] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formBestSeller}
                    onChange={(e) => setFormBestSeller(e.target.checked)}
                    className="rounded border-[#C7D3E5] text-[#294D9E]"
                  />
                  Favorit
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E2B42] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsNew}
                    onChange={(e) => setFormIsNew(e.target.checked)}
                    className="rounded border-[#C7D3E5] text-[#294D9E]"
                  />
                  Menu Baru (New)
                </label>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-xl bg-[#FCEAEA] px-3.5 py-2.5 text-xs font-semibold text-[#A6222B]"
                >
                  {formError}
                </p>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-11 px-4 rounded-xl border border-[#D4DFEE] text-sm font-semibold text-[#475870] hover:bg-[#F3F6FA]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-11 px-5 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-sm font-semibold"
                >
                  Simpan perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
