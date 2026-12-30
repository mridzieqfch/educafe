import React, { useMemo, useState } from 'react';
import { BarChart3, ClipboardList, Coffee, LogOut, Power, RotateCcw } from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import { AdminMenuView } from './AdminMenuView';
import { AdminOrdersView } from './AdminOrdersView';
import { AdminOverviewView } from './AdminOverviewView';

type AdminTab = 'ringkasan' | 'pesanan' | 'menu';

const NAV_ITEMS: Array<{
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'ringkasan', label: 'Ringkasan & Efisiensi', icon: BarChart3 },
  { id: 'pesanan', label: 'Kelola Pesanan', icon: ClipboardList },
  { id: 'menu', label: 'Menu, Stok & Promo', icon: Coffee },
];

export function AdminShell() {
  const { state, toggleStoreOpen, resetDemoData, logoutStaff } = useCafe();
  const [activeTab, setActiveTab] = useState<AdminTab>('ringkasan');

  const activeOrderCount = useMemo(
    () =>
      state.orders.filter(
        (o) => o.status === 'Diterima' || o.status === 'Diproses' || o.status === 'Siap diambil'
      ).length,
    [state.orders]
  );

  const lowStockCount = useMemo(
    () => state.menuItems.filter((m) => m.isActive && m.stock <= 3).length,
    [state.menuItems]
  );

  return (
    <div className="min-h-screen bg-[#F3F6FA] text-[#141E30] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 bg-white border-r border-[#DFE6F0] flex-col justify-between p-5">
        <div>
          <div className="px-2 pb-4 border-b border-[#EDF1F7]">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center font-extrabold">
                <Coffee className="w-4.5 h-4.5" aria-hidden="true" />
              </span>
              <div className="leading-tight">
                <span className="block text-base font-extrabold text-[#141E30]">EduCafe Admin</span>
                <span className="block text-[11px] font-semibold text-[#5B6B82]">
                  Operasional ITPLN
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleStoreOpen}
              className={`mt-4 w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 border transition-colors ${
                state.storeStatus.isOpen
                  ? 'bg-[#E9F7F1] border-[#BCE6D4] text-[#0E6A4C] hover:bg-[#DCF2E8]'
                  : 'bg-[#FEF3C7] border-[#FCD34D] text-[#92400E] hover:bg-[#FDE68A]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Power className="w-3.5 h-3.5" aria-hidden="true" />
                {state.storeStatus.isOpen ? 'Order Online Buka' : 'Order Dijeda'}
              </span>
              <span className="text-[10px] underline">Ubah</span>
            </button>
          </div>

          <nav aria-label="Menu admin" className="mt-4 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const badge =
                item.id === 'pesanan' && activeOrderCount > 0
                  ? { count: activeOrderCount, cls: 'bg-[#1D4ED8] text-white' }
                  : item.id === 'menu' && lowStockCount > 0
                    ? { count: lowStockCount, cls: 'bg-[#FEF3C7] text-[#92400E]' }
                    : null;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full h-11 px-3.5 rounded-xl text-sm font-semibold flex items-center justify-between gap-2 transition-colors ${
                    active
                      ? 'bg-[#EBF2FE] text-[#1D4ED8]'
                      : 'text-[#33435B] hover:bg-[#F3F6FA] hover:text-[#141E30]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {badge && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${badge.cls}`}
                    >
                      {badge.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-[#EDF1F7] space-y-2">
          <button
            type="button"
            onClick={resetDemoData}
            className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] hover:bg-[#E7EEF8] text-[#33435B] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Data Demo</span>
          </button>
          <button
            type="button"
            onClick={logoutStaff}
            className="w-full h-10 px-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Keluar Sesi Admin</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-[#DFE6F0] px-4 py-3 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center">
              <Coffee className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="text-base font-extrabold">EduCafe Admin</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetDemoData}
              title="Reset Data Demo"
              aria-label="Reset Data Demo"
              className="h-9 px-2.5 rounded-xl bg-[#F1F5F9] text-[#334155] text-xs font-bold inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={logoutStaff}
              className="h-9 px-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-9 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-[#F1F5F9] text-[#475569] hover:text-[#141E30]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
        {activeTab === 'ringkasan' && (
          <AdminOverviewView onGoToOrders={() => setActiveTab('pesanan')} />
        )}
        {activeTab === 'pesanan' && <AdminOrdersView />}
        {activeTab === 'menu' && <AdminMenuView />}
      </main>
    </div>
  );
}
