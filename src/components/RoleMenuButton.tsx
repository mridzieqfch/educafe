import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  LayoutDashboard,
  MonitorPlay,
  RotateCcw,
  ShoppingBag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCafe } from '../context/CafeContext';
import type { UserRole } from '../domain/types';

interface RoleMenuButtonProps {
  variant: UserRole;
  menuDirection?: 'bottom-right' | 'top-left';
}

const ROLE_META: Record<
  UserRole,
  { label: string; desc: string; icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  pelanggan: {
    label: 'Pelanggan',
    desc: 'Pesan menu & pantau antrean',
    icon: ShoppingBag,
    color: 'text-[#0F6B54]',
  },
  barista: {
    label: 'Barista',
    desc: 'Layar antrean racik (KDS)',
    icon: MonitorPlay,
    color: 'text-[#D97706]',
  },
  admin: {
    label: 'Admin',
    desc: 'Dashboard, stok & efisiensi',
    icon: LayoutDashboard,
    color: 'text-[#2563EB]',
  },
};

export function RoleMenuButton({
  variant,
  menuDirection = 'bottom-right',
}: RoleMenuButtonProps) {
  const { role, switchRole, soundEnabled, toggleSound, resetDemoData } = useCafe();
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

  const triggerStyles =
    variant === 'barista'
      ? 'bg-[#1A2429] hover:bg-[#233037] text-[#F1F5F9] border border-[#2F3E46] focus-ring-barista'
      : variant === 'admin'
        ? 'bg-white hover:bg-[#F3F6FA] text-[#141E30] border border-[#D8E1EE] focus-ring-admin'
        : 'bg-white hover:bg-[#EEF6F2] text-[#12211B] border border-[#D7E4DD] focus-ring-green';

  const menuStyles =
    variant === 'barista'
      ? 'bg-[#161E22] border-[#2C3A42] text-[#F1F5F9]'
      : variant === 'admin'
        ? 'bg-white border-[#DCE4F0] text-[#141E30]'
        : 'bg-white border-[#DCE6E0] text-[#12211B]';

  const itemHover =
    variant === 'barista'
      ? 'hover:bg-[#212D33]'
      : variant === 'admin'
        ? 'hover:bg-[#F0F4FC]'
        : 'hover:bg-[#EEF6F2]';

  const mutedText =
    variant === 'barista'
      ? 'text-[#94A3B8]'
      : variant === 'admin'
        ? 'text-[#5B6B82]'
        : 'text-[#52665E]';

  const dividerColor =
    variant === 'barista'
      ? 'border-[#253138]'
      : variant === 'admin'
        ? 'border-[#E6ECF5]'
        : 'border-[#E6EFEA]';

  const ActiveIcon = ROLE_META[role].icon;

  const handleOpenNewTab = (targetRole: UserRole) => {
    const url = new URL(window.location.href);
    if (targetRole === 'pelanggan') {
      url.searchParams.delete('role');
    } else {
      url.searchParams.set('role', targetRole);
    }
    window.open(url.toString(), '_blank', 'noopener');
    setOpen(false);
  };

  const popoverPos =
    menuDirection === 'top-left'
      ? 'bottom-full left-0 mb-2'
      : 'top-full right-0 mt-2';

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Pindah mode tampilan"
        onClick={() => setOpen((prev) => !prev)}
        className={`h-9 sm:h-10 px-3 sm:px-3.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${triggerStyles}`}
      >
        <ActiveIcon
          className={`w-4 h-4 ${variant === 'barista' ? 'text-[#F4BE4F]' : ROLE_META[role].color}`}
          aria-hidden="true"
        />
        <span>{ROLE_META[role].label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute ${popoverPos} w-72 rounded-2xl border shadow-xl p-2 z-50 ${menuStyles}`}
        >
          <div className="px-2.5 pt-1.5 pb-2 flex items-center justify-between">
            <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedText}`}>
              Mode Tampilan
            </span>
            <span className={`text-[11px] ${mutedText}`}>Tab baru ↗</span>
          </div>

          <div className="space-y-1">
            {(['pelanggan', 'barista', 'admin'] as const).map((r) => {
              const meta = ROLE_META[r];
              const Icon = meta.icon;
              const isCurrent = role === r;
              return (
                <div key={r} className="flex items-center gap-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      switchRole(r);
                      setOpen(false);
                    }}
                    className={`flex-1 px-2.5 py-2 rounded-xl text-left flex items-center gap-2.5 transition-colors ${itemHover}`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        variant === 'barista' && r === 'barista' ? 'text-[#F4BE4F]' : meta.color
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold truncate">{meta.label}</span>
                        {isCurrent && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#0F6B54]/15 text-[#0F6B54]">
                            Aktif
                          </span>
                        )}
                      </div>
                      <p className={`text-[11px] truncate ${mutedText}`}>{meta.desc}</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    title={`Buka ${meta.label} di tab baru untuk demo live sync`}
                    aria-label={`Buka ${meta.label} di tab baru`}
                    onClick={() => handleOpenNewTab(r)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${mutedText} ${itemHover}`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className={`mt-2 pt-2 border-t ${dividerColor} space-y-0.5`}>
            <button
              type="button"
              role="menuitem"
              onClick={toggleSound}
              className={`w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold flex items-center justify-between transition-colors ${itemHover}`}
            >
              <span className="inline-flex items-center gap-2">
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 opacity-75" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4 opacity-75" aria-hidden="true" />
                )}
                <span>Suara notifikasi</span>
              </span>
              <span className={mutedText}>{soundEnabled ? 'Aktif' : 'Mati'}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                resetDemoData();
                setOpen(false);
              }}
              className={`w-full px-2.5 py-2 rounded-xl text-left text-xs font-semibold flex items-center gap-2 transition-colors ${itemHover}`}
            >
              <RotateCcw className="w-4 h-4 opacity-75" aria-hidden="true" />
              <span>Reset data demo</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
