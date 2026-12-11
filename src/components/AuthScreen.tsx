import React, { useState } from 'react';
import {
  ArrowRight,
  Coffee,
  Eye,
  EyeOff,
  LayoutDashboard,
  MonitorPlay,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useCafe } from '../context/CafeContext';
import { DEMO_PASSWORD } from '../domain/seedData';
import type { UserRole } from '../domain/types';

export function AuthScreen() {
  const { state, loginWithCredentials, loginAsDemoRole } = useCafe();
  const [mode, setMode] = useState<'masuk' | 'daftar'>('masuk');
  const [name, setName] = useState('');
  const [unitOrNim, setUnitOrNim] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const result = loginWithCredentials({ mode, name, unitOrNim, email, password });
    if (result.error) {
      setError(result.error);
    } else {
      setError(null);
    }
  };

  const handleDemoLogin = (role: UserRole) => {
    setError(null);
    loginAsDemoRole(role);
  };

  const activeOrderCount = state.orders.filter(
    (o) => o.status !== 'Selesai' && o.status !== 'Dibatalkan'
  ).length;

  return (
    <div className="min-h-screen bg-[#F5F8F6] text-[#13221C] flex items-center justify-center px-4 py-8 lg:py-12">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Primary Login / Register Form matching Concept Page 1 */}
        <main className="lg:col-span-6 bg-white rounded-3xl border border-[#E2EAE5] p-6 sm:p-10 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="w-12 h-12 rounded-2xl bg-[#0F6B54] text-white flex items-center justify-center">
              <Coffee className="w-6 h-6" aria-hidden="true" />
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                state.storeStatus.isOpen
                  ? 'bg-[#E5F2EC] text-[#0F6B54]'
                  : 'bg-[#FEF3C7] text-[#92400E]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  state.storeStatus.isOpen ? 'bg-[#16A34A]' : 'bg-[#D97706]'
                }`}
              />
              {state.storeStatus.isOpen
                ? `Buka · ${state.storeStatus.openHoursLabel}`
                : 'Tutup sementara'}
            </span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#12211B] text-balance">
            EduCafe ITPLN
          </h1>
          <p className="mt-2 text-[15px] text-[#52665E] leading-relaxed">
            Pesan dari kelas, ambil di jam yang kamu pilih.
          </p>

          {/* Segmented Mode Switch: Masuk | Daftar */}
          <div
            role="tablist"
            aria-label="Mode autentikasi"
            className="mt-7 grid grid-cols-2 p-1 rounded-xl bg-[#E9EFEA]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'masuk'}
              onClick={() => {
                setMode('masuk');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-all whitespace-nowrap focus-ring-green ${
                mode === 'masuk'
                  ? 'bg-white text-[#12211B] shadow-xs'
                  : 'text-[#4F635B] hover:text-[#12211B]'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'daftar'}
              onClick={() => {
                setMode('daftar');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-all whitespace-nowrap focus-ring-green ${
                mode === 'daftar'
                  ? 'bg-white text-[#12211B] shadow-xs'
                  : 'text-[#4F635B] hover:text-[#12211B]'
              }`}
            >
              Daftar
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {mode === 'daftar' && (
              <>
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-sm font-semibold text-[#1A2E26] mb-1.5"
                  >
                    Nama lengkap
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Raka Pratama"
                    className="w-full h-12 px-4 rounded-xl bg-white border border-[#D4DDD8] text-[15px] text-[#12211B] placeholder:text-[#7E9088] focus:outline-none focus:border-[#0F6B54] focus:ring-2 focus:ring-[#0F6B54]/15 transition"
                  />
                </div>
                <div>
                  <label
                    htmlFor="auth-unit"
                    className="block text-sm font-semibold text-[#1A2E26] mb-1.5"
                  >
                    NIM / Prodi / Unit{' '}
                    <span className="font-normal text-[#6C7F77]">(opsional)</span>
                  </label>
                  <input
                    id="auth-unit"
                    type="text"
                    value={unitOrNim}
                    onChange={(e) => setUnitOrNim(e.target.value)}
                    placeholder="Contoh: 202331042 · Teknik Informatika"
                    className="w-full h-12 px-4 rounded-xl bg-white border border-[#D4DDD8] text-[15px] text-[#12211B] placeholder:text-[#7E9088] focus:outline-none focus:border-[#0F6B54] focus:ring-2 focus:ring-[#0F6B54]/15 transition"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-semibold text-[#1A2E26] mb-1.5"
              >
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@itpln.ac.id"
                className="w-full h-12 px-4 rounded-xl bg-white border border-[#D4DDD8] text-[15px] text-[#12211B] placeholder:text-[#7E9088] focus:outline-none focus:border-[#0F6B54] focus:ring-2 focus:ring-[#0F6B54]/15 transition"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-semibold text-[#1A2E26] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full h-12 pl-4 pr-11 rounded-xl bg-white border border-[#D4DDD8] text-[15px] text-[#12211B] placeholder:text-[#7E9088] focus:outline-none focus:border-[#0F6B54] focus:ring-2 focus:ring-[#0F6B54]/15 transition"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="w-10 h-10 rounded-lg text-[#5B6E66] hover:text-[#12211B] flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-[#FDF2F2] border border-[#F5C6C6] px-4 py-3 text-sm font-medium text-[#A61B1B]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full h-12 mt-2 rounded-xl bg-[#0F6B54] hover:bg-[#0B5643] active:scale-[0.99] text-white text-[15px] font-semibold transition-all focus-ring-green"
            >
              {mode === 'masuk' ? 'Masuk' : 'Buat akun'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#5B6E66] leading-relaxed">
            Admin dan Barista masuk dari halaman yang sama. Tampilan menyesuaikan peran akun.
            {mode === 'masuk' && (
              <span className="block mt-1 font-mono text-[11px] text-[#6D8078]">
                Password akun demo: {DEMO_PASSWORD}
              </span>
            )}
          </p>
        </main>

        {/* Prototype Role Explorer: Instant 1-Click Access Without Login */}
        <aside className="lg:col-span-6 space-y-4">
          <div className="px-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E5F2EC] text-[#0F6B54] text-xs font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Coba langsung tanpa login
            </span>
            <h2 className="text-xl font-bold tracking-tight text-[#12211B]">
              Masuk instan ke tiap peran aplikasi
            </h2>
            <p className="mt-1.5 text-sm text-[#52665E] leading-relaxed">
              Full prototype dengan alur lengkap seperti aplikasi nyata: kustomisasi menu, QRIS/Kasir, kode promo, slot 15 menit, POS kasir, laporan, dan sinkronisasi live antar tab ({activeOrderCount} pesanan aktif saat ini).
            </p>
          </div>

          <div className="space-y-3">
            {/* Role 1: Pelanggan (Hijau Ramah) */}
            <button
              type="button"
              onClick={() => handleDemoLogin('pelanggan')}
              className="w-full text-left group rounded-2xl bg-white border border-[#D4E6DC] hover:border-[#0F6B54] p-5 transition-all flex items-center justify-between gap-4 focus-ring-green"
            >
              <div className="flex items-start gap-4 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#E5F2EC] text-[#0F6B54] flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#0F6B54] font-semibold">
                    <span>Pelanggan</span>
                    <span aria-hidden="true">·</span>
                    <span>Tema Hijau Ramah</span>
                  </div>
                  <p className="mt-1 text-base font-bold text-[#12211B]">
                    Menu, Kustomisasi, QRIS &amp; Tiket Pickup
                  </p>
                  <p className="mt-0.5 text-xs text-[#52665E] font-mono">
                    raka.pratama@itpln.ac.id
                  </p>
                </div>
              </div>
              <span className="w-9 h-9 rounded-lg bg-[#0F6B54] text-white flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </button>

            {/* Role 2: Admin (Dashboard Biru-Abu) */}
            <button
              type="button"
              onClick={() => handleDemoLogin('admin')}
              className="w-full text-left group rounded-2xl bg-[#F3F6FA] border border-[#D4DFEE] hover:border-[#294D9E] p-5 transition-all flex items-center justify-between gap-4 focus-ring-admin"
            >
              <div className="flex items-start gap-4 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#E5EDFA] text-[#294D9E] flex items-center justify-center shrink-0">
                  <LayoutDashboard className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#294D9E] font-semibold">
                    <span>Admin</span>
                    <span aria-hidden="true">·</span>
                    <span>Dashboard Biru-Abu</span>
                  </div>
                  <p className="mt-1 text-base font-bold text-[#141E30]">
                    Pesanan &amp; POS Kasir, Stok, Slot, Laporan
                  </p>
                  <p className="mt-0.5 text-xs text-[#5B6B82] font-mono">
                    admin@itpln.ac.id
                  </p>
                </div>
              </div>
              <span className="w-9 h-9 rounded-lg bg-[#294D9E] text-white flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </button>

            {/* Role 3: Barista (Layar Gelap Kontras Tinggi) */}
            <button
              type="button"
              onClick={() => handleDemoLogin('barista')}
              className="w-full text-left group rounded-2xl bg-[#13191C] border border-[#2B363C] hover:border-[#F4BE4F] p-5 transition-all flex items-center justify-between gap-4 focus-ring-barista"
            >
              <div className="flex items-start gap-4 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#242E33] text-[#F4BE4F] flex items-center justify-center shrink-0">
                  <MonitorPlay className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#F4BE4F] font-semibold tracking-wide">
                    <span>Barista</span>
                    <span aria-hidden="true">·</span>
                    <span>Layar Gelap KDS</span>
                  </div>
                  <p className="mt-1 text-base font-bold text-[#F8FAFC] tracking-[0.01em]">
                    Antrian Racik, Ringkasan Batch &amp; Siap Diambil
                  </p>
                  <p className="mt-0.5 text-xs text-[#9AA8B2] font-mono">
                    barista@itpln.ac.id
                  </p>
                </div>
              </div>
              <span className="w-9 h-9 rounded-lg bg-[#F4BE4F] text-[#121618] flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
