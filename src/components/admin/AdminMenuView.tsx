import React, { useMemo, useState } from 'react';
import { Minus, Plus, Search, Tag, X } from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import { formatRupiah } from '../../domain/cafeLogic';

export function AdminMenuView() {
  const { state, adjustMenuStock, toggleMenuActive, addMenuItem, toggleVoucherActive } = useCafe();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('Semua');
  const [addModalOpen, setAddModalOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState(state.categories[0] ?? 'Coffee');
  const [newPrice, setNewPrice] = useState('18000');
  const [newStock, setNewStock] = useState('15');
  const [newDesc, setNewDesc] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.menuItems.filter((m) => {
      if (catFilter !== 'Semua' && m.category !== catFilter) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q);
    });
  }, [state.menuItems, search, catFilter]);

  const handleAddMenu = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = addMenuItem({
      name: newName,
      category: newCategory,
      price: Number(newPrice),
      stock: Number(newStock),
      description: newDesc,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Gagal menambahkan menu.');
      return;
    }
    setNewName('');
    setNewDesc('');
    setAddModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#141E30]">Menu, Stok &amp; Promo</h1>
          <p className="text-sm text-[#5B6B82]">
            Perubahan stok &amp; voucher langsung tersinkron ke tampilan Pelanggan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="h-10 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Menu Baru</span>
        </button>
      </div>

      {/* Voucher Promo Controls */}
      <section className="rounded-3xl bg-white border border-[#DFE6F0] p-5 space-y-3">
        <h2 className="text-sm font-extrabold text-[#141E30] inline-flex items-center gap-2">
          <Tag className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
          Voucher Promo Aktif
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {state.vouchers.map((v) => (
            <div
              key={v.code}
              className="rounded-2xl border border-[#DFE6F0] p-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <span className="font-mono text-xs font-extrabold text-[#1D4ED8]">{v.code}</span>
                <p className="text-xs font-bold text-[#141E30] truncate">{v.title}</p>
                <p className="text-[11px] text-[#64748B] truncate">{v.description}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleVoucherActive(v.code)}
                className={`h-8 px-3 rounded-lg text-[11px] font-bold shrink-0 transition-colors ${
                  v.isActive
                    ? 'bg-[#E9F7F1] text-[#0E6A4C]'
                    : 'bg-[#F1F5F9] text-[#64748B]'
                }`}
              >
                {v.isActive ? 'Aktif' : 'Nonaktif'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Menu Search & Category Filter */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama menu..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-white border border-[#D8E1EE] text-sm focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>
        <select
          aria-label="Filter kategori menu"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="h-10 px-3.5 rounded-xl bg-white border border-[#D8E1EE] text-xs font-bold text-[#141E30]"
        >
          <option value="Semua">Semua Kategori ({state.menuItems.length})</option>
          {state.categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Menu Stock List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredMenu.map((item) => {
          const isLow = item.stock > 0 && item.stock <= 3;
          const isEmpty = item.stock === 0;
          return (
            <div
              key={item.id}
              className="rounded-2xl bg-white border border-[#DFE6F0] p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-extrabold text-[#141E30] truncate">{item.name}</p>
                  {isEmpty && (
                    <span className="px-1.5 py-0.5 rounded bg-[#FEE2E2] text-[#B91C1C] text-[10px] font-bold">
                      Habis
                    </span>
                  )}
                  {isLow && (
                    <span className="px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-[10px] font-bold">
                      Menipis
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {item.category} · <strong className="text-[#141E30]">{formatRupiah(item.price)}</strong>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="inline-flex items-center gap-1 rounded-xl border border-[#D8E1EE] p-0.5">
                  <button
                    type="button"
                    onClick={() => adjustMenuStock(item.id, -1)}
                    aria-label={`Kurangi stok ${item.name}`}
                    className="w-7 h-7 rounded-lg hover:bg-[#F1F5F9] flex items-center justify-center"
                  >
                    <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <span className="w-8 text-center text-xs font-extrabold tabular-nums">
                    {item.stock}
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustMenuStock(item.id, 1)}
                    aria-label={`Tambah stok ${item.name}`}
                    className="w-7 h-7 rounded-lg hover:bg-[#F1F5F9] flex items-center justify-center"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => toggleMenuActive(item.id)}
                  className={`h-8 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                    item.isActive
                      ? 'bg-[#E9F7F1] text-[#0E6A4C]'
                      : 'bg-[#F1F5F9] text-[#64748B]'
                  }`}
                >
                  {item.isActive ? 'Tampil' : 'Arsip'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Menu Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleAddMenu}
            className="w-full max-w-md rounded-3xl bg-white shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#141E30]">Tambah Menu Baru</h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-[#F1F5F9] flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">Nama Menu</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Mis. Hazelnut Oat Latte"
                className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">Kategori</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full h-10 px-2 rounded-xl border border-[#CBD5E1] text-xs bg-white font-semibold"
                >
                  {state.categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">Harga (Rp)</label>
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">Stok</label>
                <input
                  type="number"
                  min={0}
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">Deskripsi singkat</label>
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Kopi susu oat dengan aroma hazelnut..."
                className="w-full h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm"
              />
            </div>

            {formError && <p className="text-xs font-semibold text-[#DC2626]">{formError}</p>}

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-bold"
            >
              Simpan Menu
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
