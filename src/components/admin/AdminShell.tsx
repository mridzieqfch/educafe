import React, { useState } from 'react';
import { CalendarClock, ClipboardList, Coffee } from 'lucide-react';
import { RoleMenuButton } from '../RoleMenuButton';
import { AdminMenuView } from './AdminMenuView';
import { AdminOrdersView } from './AdminOrdersView';
import { AdminSlotsView } from './AdminSlotsView';

type AdminTab = 'pesanan' | 'menu' | 'slot';

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'pesanan', label: 'Pesanan', icon: ClipboardList },
  { id: 'menu', label: 'Menu & stok', icon: Coffee },
  { id: 'slot', label: 'Slot pickup', icon: CalendarClock },
];

export function AdminShell() {
  const [activeTab, setActiveTab] = useState<AdminTab>('pesanan');

  return (
    <div className="min-h-screen bg-[#F3F6FA] text-[#141E30] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar matching Concept Pages 5-7 (Blue-Gray Theme) */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 bg-white border-r border-[#DFE6F0] flex-col justify-between p-5">
        <div>
          <div className="px-2.5 py-2 mb-6">
            <span className="text-xl font-extrabold tracking-tight text-[#141E30] whitespace-nowrap">
              EduCafe Admin
            </span>
          </div>

          <nav aria-label="Menu utama admin" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl text-left text-[15px] font-semibold flex items-center gap-3 transition-colors whitespace-nowrap focus-ring-admin ${
                    active
                      ? 'bg-[#E9F0FC] text-[#224391]'
                      : 'text-[#33435B] hover:bg-[#F3F6FA] hover:text-[#141E30]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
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
          <span className="text-lg font-extrabold tracking-tight text-[#141E30] whitespace-nowrap">
            EduCafe Admin
          </span>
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
      <main className="flex-1 min-w-0 px-4 sm:px-8 lg:px-10 py-6 lg:py-9 max-w-[1240px]">
        {activeTab === 'pesanan' && <AdminOrdersView />}
        {activeTab === 'menu' && <AdminMenuView />}
        {activeTab === 'slot' && <AdminSlotsView />}
      </main>
    </div>
  );
}
