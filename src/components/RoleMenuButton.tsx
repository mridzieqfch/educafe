import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Clock,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  MonitorPlay,
  RotateCcw,
  ShoppingBag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCafe } from '../context/CafeContext';
import type { UserRole } from '../domain/types';

interface RoleMenuButtonProps {
  variant: 'pelanggan' | 'admin' | 'barista';
  menuDirection?: 'bottom-right' | 'top-left';
}

const ROLE_LABELS: Record<UserRole, string> = {
  pelanggan: 'Pelanggan',
  admin: 'Admin',
  barista: 'Barista',
};

export function RoleMenuButton({
  variant,
  menuDirection = 'bottom-right',
}: RoleMenuButtonProps) {
  const {
    currentUser,
    serverTime,
    soundEnabled,
    toggleSound,
    switchRole,
    logout,
    resetDemoData,
    setSimulatedServerTime,
    advanceSimulatedServerMinutes,
    syncToRealClock,
    simulateNextDay,
  } = useCafe();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const currentRole = currentUser?.role ?? variant;

  const triggerStyles =
    variant === 'barista'
      ? 'bg-[#1D252A] hover:bg-[#273238] text-[#F1F5F9] border border-[#324048] focus-ring-barista'
      : variant === 'admin'
        ? 'bg-white hover:bg-[#F3F6FA] text-[#141E30] border border-[#D8E1EE] focus-ring-admin'
        : 'bg-white hover:bg-[#EDF5F0] text-[#12211B] border border-[#D7E3DC] focus-ring-green';

  const menuStyles =
    variant === 'barista'
      ? 'bg-[#1A2226] border-[#313E45] text-[#F1F5F9]'
      : variant === 'admin'
        ? 'bg-white border-[#DCE4F0] text-[#141E30]'
        : 'bg-white border-[#DCE6E0] text-[#12211B]';

  const itemHoverStyles =
    variant === 'barista'
      ? 'hover:bg-[#253036]'
      : variant === 'admin'
        ? 'hover:bg-[#EEF3FB]'
        : 'hover:bg-[#EDF5F1]';

  const mutedText =
    variant === 'barista'
      ? 'text-[#9AA8B2]'
      : variant === 'admin'
        ? 'text-[#5B6B82]'
        : 'text-[#52665E]';

  const dividerColor =
    variant === 'barista'
      ? 'border-[#2B373E]'
      : variant === 'admin'
        ? 'border-[#E6ECF5]'
        : 'border-[#E5EEE9]';

  const chipStyles =
    variant === 'barista'
      ? 'bg-[#253036] hover:bg-[#314048] text-[#E2E8F0]'
      : variant === 'admin'
        ? 'bg-[#F3F6FA] hover:bg-[#E9F0FC] text-[#1E2B42]'
        : 'bg-[#EEF5F1] hover:bg-[#DFEFE6] text-[#12211B]';

  const handleSelectRole = (role: UserRole) => {
    switchRole(role);
    setOpen(false);
  };

  const openRoleInNewTab = (role: UserRole) => {
    const url = new URL(window.location.href);
    url.searchParams.set('role', role);
    window.open(url.toString(), '_blank', 'noopener');
    setOpen(false);
  };

  const popoverPosition =
    menuDirection === 'top-left'
      ? 'bottom-full left-0 mb-2'
      : 'top-full right-0 mt-2';

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Menu akun dan pindah peran"
        onClick={() => setOpen((prev) => !prev)}
        className={`h-10 px-3.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${triggerStyles}`}
      >
        <span>{ROLE_LABELS[currentRole]}</span>
        <ChevronDown
          className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute ${popoverPosition} w-80 rounded-2xl border shadow-xl p-2 z-50 ${menuStyles}`}
        >
          <div className={`px-3 py-2 border-b ${dividerColor}`}>
            <p className="text-sm font-bold truncate">{currentUser?.name ?? 'Pengguna'}</p>
            <p className={`text-xs font-mono truncate mt-0.5 ${mutedText}`}>
              {currentUser?.email ?? ''}
            </p>
            {currentUser?.unitOrNim && (
              <p className={`text-[11px] truncate mt-0.5 ${mutedText}`}>
                {currentUser.unitOrNim}
              </p>
            )}
          </div>

          <div className="py-1.5">
            <div className="px-3 py-1 flex items-center justify-between">
              <p className={`text-xs font-semibold ${mutedText}`}>
                Pindah tampilan (tanpa login)
              </p>
              <span className={`text-[10px] ${mutedText}`}>Tab baru ↗</span>
            </div>

            {(
              [
                {
                  role: 'pelanggan' as const,
                  label: 'Pelanggan (Hijau)',
                  icon: ShoppingBag,
                  color: 'text-[#0F6B54]',
                },
                {
                  role: 'admin' as const,
                  label: 'Admin (Biru-Abu)',
                  icon: LayoutDashboard,
                  color: 'text-[#294D9E]',
                },
                {
                  role: 'barista' as const,
                  label: 'Barista (Gelap)',
                  icon: MonitorPlay,
                  color: 'text-[#F4BE4F]',
                },
              ] as const
            ).map(({ role, label, icon: Icon, color }) => (
              <div key={role} className="flex items-center gap-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleSelectRole(role)}
                  className={`flex-1 px-3 py-2 rounded-xl text-left text-sm font-medium flex items-center justify-between transition-colors ${itemHoverStyles}`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${color}`} aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                  {currentRole === role && (
                    <span className={`text-xs font-semibold ${color}`}>Aktif</span>
                  )}
                </button>
                <button
                  type="button"
                  title={`Buka ${label} di tab baru untuk uji sinkronisasi real-time`}
                  aria-label={`Buka ${label} di tab baru`}
                  onClick={() => openRoleInNewTab(role)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${mutedText} ${itemHoverStyles}`}
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          {/* Quick Prototype Server Clock Controls */}
          <div className={`px-3 py-2.5 border-t ${dividerColor}`}>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className={`font-semibold inline-flex items-center gap-1.5 ${mutedText}`}>
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                Jam server
              </span>
              <span className="font-mono font-bold tabular-nums">
                {serverTime.timeLabel} · {serverTime.date.slice(5)}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-5 gap-1">
              <button
                type="button"
                onClick={() => setSimulatedServerTime(12 * 60)}
                className={`h-7 rounded-lg text-[11px] font-mono font-semibold tabular-nums transition-colors ${chipStyles}`}
              >
                12.00
              </button>
              <button
                type="button"
                onClick={() => setSimulatedServerTime(12 * 60 + 10)}
                className={`h-7 rounded-lg text-[11px] font-mono font-semibold tabular-nums transition-colors ${chipStyles}`}
              >
                12.10
              </button>
              <button
                type="button"
                onClick={() => advanceSimulatedServerMinutes(5)}
                className={`h-7 rounded-lg text-[11px] font-semibold tabular-nums transition-colors ${chipStyles}`}
              >
                +5m
              </button>
              <button
                type="button"
                onClick={simulateNextDay}
                className={`h-7 rounded-lg text-[11px] font-semibold transition-colors ${chipStyles}`}
              >
                +1hr
              </button>
              <button
                type="button"
                title="Sinkronkan ke jam perangkat saat ini"
                onClick={syncToRealClock}
                className={`h-7 rounded-lg text-[11px] font-semibold transition-colors ${chipStyles}`}
              >
                Nyata
              </button>
            </div>
          </div>

          <div className={`pt-1.5 border-t ${dividerColor} space-y-0.5`}>
            <button
              type="button"
              role="menuitem"
              onClick={toggleSound}
              className={`w-full px-3 py-2 rounded-xl text-left text-sm font-medium flex items-center justify-between transition-colors ${itemHoverStyles}`}
            >
              <span className="inline-flex items-center gap-2.5">
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 opacity-75" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4 opacity-75" aria-hidden="true" />
                )}
                <span>Suara notifikasi</span>
              </span>
              <span className={`text-xs font-semibold ${mutedText}`}>
                {soundEnabled ? 'Aktif' : 'Mati'}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                resetDemoData();
                setOpen(false);
              }}
              className={`w-full px-3 py-2 rounded-xl text-left text-sm font-medium flex items-center gap-2.5 transition-colors ${itemHoverStyles}`}
            >
              <RotateCcw className="w-4 h-4 opacity-70" aria-hidden="true" />
              <span>Reset data prototipe</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                logout();
                setOpen(false);
              }}
              className={`w-full px-3 py-2 rounded-xl text-left text-sm font-medium flex items-center gap-2.5 text-[#DC2626] transition-colors ${itemHoverStyles}`}
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Keluar ke halaman masuk</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
