import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  ClipboardList,
  Coffee,
  Power,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import { RoleMenuButton } from '../RoleMenuButton';
import { AdminAnalyticsView } from './AdminAnalyticsView';
import { AdminMenuView } from './AdminMenuView';
import { AdminOrdersView } from './AdminOrdersView';
import { AdminSlotsView } from './AdminSlotsView';

type AdminTab = 'pesanan' | 'menu' | 'slot' | 'laporan';

const NAV_ITEMS: Array<{
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'pesanan', label: 'Pesanan', icon: ClipboardList },
  { id: 'menu', label: 'Menu & stok', icon: Coffee },
  { id: 'slot', label: 'Slot & promo', icon: CalendarClock },
  { id: 'laporan', label: 'Laporan', icon: BarChart3 },
];

export function AdminShell() {
  const { state, toggleStoreOpen } = useCafe();
  const [activeTab, setActiveTab] = useState<AdminTab>('pesanan');

  const pendingCount = useMemo(
    () =>
      state.orders.filter(
        (o) =>
          o.status === 'Diterima' ||
          o.status === 'Diproses' ||
          o.status === 'Siap diambil'
      ).length,
    [state.orders]
  );

  const lowStockCount = useMemo(
    () =>
      state.menuItems.filter((m) => m.isActive !== false && m.stock <= 3).length,
    [state.menuItems]
  );

  return (
    <div className="min-h-screen bg-[#F3F6FA] text-[#141E30] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar matching Concept Pages 5-7 (Blue-Gray Theme) */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 bg-white border-r border-[#DFE6F0] flex-col justify-between p-5">
        <div>
          <div className="px-2.5 py-2 mb-5">
            <span className="text-xl font-extrabold tracking-tight text-[#141E30] whitespace-nowrap">
              EduCafe Admin
            </span>
            <button
              type="button"
              onClick={() => toggleStoreOpen()}
              className={`mt-3 w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 border transition-colors ${
                state.storeStatus.isOpen
                  ? 'bg-[#E9F7F1] border-[#BCE6D4] text-[#0E6A4C] hover:bg-[#DCF2E8]'
                  : 'bg-[#FEF3C7] border-[#FCD34D] text-[#92400E] hover:bg-[#FDE68A]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Power className="w-3.5 h-3.5" aria-hidden="true" />
                {state.storeStatus.isOpen ? 'Toko Buka' : 'Order Dijeda'}
              </span>
              <span className="text-[10px] underline">Ubah</span>
            </button>
          </div>

          <nav aria-label="Menu utama admin" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              const Icon = item.icon;
              const badge =
                item.id === 'pesanan' && pendingCount > 0
                  ? { count: pendingCount, tone: 'bg-[#294D9E] text-white' }
                  : item.id === 'menu' && lowStockCount > 0
                    ? { count: lowStockCount, tone: 'bg-[#FEF3C7] text-[#92400E]' }
                    : null;

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl text-left text-[15px] font-semibold flex items-center justify-between gap-2 transition-colors whitespace-nowrap focus-ring-admin ${
                    active
                      ? 'bg-[#E9F0FC] text-[#224391]'
                      : 'text-[#33435B] hover:bg-[#F3F6FA] hover:text-[#141E30]'
                  }`}
                >
                  <span className="inline-flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {badge && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${badge.tone}`}
                    >
                      {badge.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-5 border-t border-[#EDF1F7]">
          <p className="text-xs font-medium text-[#5B6B82] mb-2.5 px-1">
            Dashboard Operasional · Biru-Abu
          </p>
          <RoleMenuButton variant="admin" menuDirection="top-left" />
        </div>
      </aside>

      {/* Mobile / Tablet Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-[#DFE6F0] px-4 py-3 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-lg font-extrabold tracking-tight text-[#141E30] whitespace-nowrap">
              EduCafe Admin
            </span>
            <button
              type="button"
              onClick={() => toggleStoreOpen()}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${
                state.storeStatus.isOpen
                  ? 'bg-[#E9F7F1] text-[#0E6A4C]'
                  : 'bg-[#FEF3C7] text-[#92400E]'
              }`}
            >
              {state.storeStatus.isOpen ? 'Buka' : 'Dijeda'}
            </button>
          </div>
          <RoleMenuButton variant="admin" />
        </div>
        <nav aria-label="Menu admin seluler" className="flex items-center gap-2 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[40px] px-3.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-ring-admin ${
                  active
                    ? 'bg-[#E9F0FC] text-[#224391]'
                    : 'bg-[#F3F6FA] text-[#475870]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-4 sm:px-8 lg:px-10 py-6 lg:py-9 max-w-[1280px]">
        {activeTab === 'pesanan' && <AdminOrdersView />}
        {activeTab === 'menu' && <AdminMenuView />}
        {activeTab === 'slot' && <AdminSlotsView />}
        {activeTab === 'laporan' && <AdminAnalyticsView />}
      </main>
    </div>
  );
}
