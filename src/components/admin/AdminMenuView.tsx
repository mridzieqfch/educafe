import React, { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import { formatRupiah } from '../../domain/cafeLogic';
import type { MenuItem } from '../../domain/types';

export function AdminMenuView() {
  const { state, addCategory, addMenuItem, updateMenuItem } = useCafe();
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
  const [formStock, setFormStock] = useState('10');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'Semua') return state.menuItems;
    return state.menuItems.filter((item) => item.category === selectedCategory);
  }, [state.menuItems, selectedCategory]);

  const openAddModal = () => {
    setEditingItem(null);
    setFormName('');
    setFormCategory(
      selectedCategory !== 'Semua'
        ? selectedCategory
        : state.categories[0] ?? 'Kopi'
    );
    setFormPrice('15000');
    setFormStock('10');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormCategory(item.category);
    setFormPrice(String(item.price));
    setFormStock(String(item.stock));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveProduct = (event: React.FormEvent) => {
    event.preventDefault();
    const payload = {
      name: formName,
      category: formCategory,
      price: Number(formPrice),
      stock: Number(formStock),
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

  return (
    <div className="space-y-6">
      {/* Header matching Concept Page 6 */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141E30]">
          Menu &amp; stok
        </h1>
        <button
          type="button"
          onClick={openAddModal}
          className="h-11 px-5 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-ring-admin"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah produk</span>
        </button>
      </div>

      {/* 2-Column Workspace: Category Panel + Product Stock Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Category Selector Panel */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#DFE6F0] p-4 space-y-2">
          <h2 className="px-2 py-1 text-sm font-bold text-[#141E30]">Kategori</h2>

          <div className="space-y-1.5" role="tablist" aria-label="Filter kategori produk">
            {['Semua', ...state.categories].map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`w-full min-h-[42px] px-3.5 rounded-xl text-left text-sm font-semibold transition-colors focus-ring-admin ${
                    active
                      ? 'bg-[#E9F0FC] text-[#224391]'
                      : 'bg-[#F6F8FB] text-[#33435B] hover:bg-[#EEF2F8]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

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
                      <th className="py-3.5 px-4">Kategori</th>
                      <th className="py-3.5 px-4">Harga</th>
                      <th className="py-3.5 px-4">Stok</th>
                      <th className="py-3.5 px-5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF1F7]">
                    {filteredProducts.map((item) => {
                      const available = item.stock > 0;
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-[#F9FBFE] transition-colors"
                        >
                          <td className="py-4 px-5 font-bold text-[15px] text-[#141E30]">
                            {item.name}
                          </td>
                          <td className="py-4 px-4 text-sm text-[#5B6B82]">
                            {item.category}
                          </td>
                          <td className="py-4 px-4 text-sm font-semibold text-[#141E30] tabular-nums whitespace-nowrap">
                            {formatRupiah(item.price)}
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums ${
                                available
                                  ? 'bg-[#E2F5EC] text-[#0E6A4C]'
                                  : 'bg-[#FCEAEA] text-[#A6222B]'
                              }`}
                            >
                              {available ? `Tersedia (${item.stock})` : 'Habis'}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              aria-label={`Ubah ${item.name}`}
                              onClick={() => openEditModal(item)}
                              className="min-h-[40px] px-4 rounded-xl bg-white border border-[#D4DFEE] hover:border-[#294D9E] hover:text-[#294D9E] text-[#1E2B42] text-sm font-semibold transition-colors focus-ring-admin"
                            >
                              Ubah
                            </button>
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
            Stok 0 otomatis menampilkan tombol Habis di menu pelanggan.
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
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#DFE6F0] p-6 shadow-xl">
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
                  placeholder="Contoh: Matcha Latte"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] text-sm text-[#141E30] focus:outline-none focus:border-[#294D9E]"
                />
              </div>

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
