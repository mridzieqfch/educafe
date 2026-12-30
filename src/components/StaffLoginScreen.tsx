import React, { useCallback, useEffect, useState } from 'react';
import { Coffee, Delete, LockKeyhole, ShieldCheck } from 'lucide-react';
import { STAFF_PINS, useCafe } from '../context/CafeContext';
import type { StaffRole } from '../domain/types';

interface StaffLoginScreenProps {
  requiredRole?: StaffRole;
}

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'DEL'] as const;

export function StaffLoginScreen({ requiredRole }: StaffLoginScreenProps) {
  const { loginStaffWithPin } = useCafe();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  const attemptLogin = useCallback(
    (candidatePin: string) => {
      const res = loginStaffWithPin(candidatePin, requiredRole);
      if (!res.ok) {
        setError(res.error ?? 'PIN tidak valid.');
        setPin('');
      } else {
        setError(null);
      }
    },
    [loginStaffWithPin, requiredRole]
  );

  const pushDigit = useCallback(
    (digit: string) => {
      setError(null);
      setPin((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          window.setTimeout(() => attemptLogin(next), 120);
        }
        return next;
      });
    },
    [attemptLogin]
  );

  const handleKeyPress = useCallback(
    (key: (typeof KEYPAD)[number]) => {
      if (key === 'C') {
        setPin('');
        setError(null);
        return;
      }
      if (key === 'DEL') {
        setPin((prev) => prev.slice(0, -1));
        setError(null);
        return;
      }
      pushDigit(key);
    },
    [pushDigit]
  );

  // Allow fast keyboard PIN typing during presentations
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        pushDigit(e.key);
      } else if (e.key === 'Backspace') {
        setPin((prev) => prev.slice(0, -1));
        setError(null);
      } else if (e.key === 'Escape') {
        setPin('');
        setError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pushDigit]);

  const title =
    requiredRole === 'admin'
      ? 'Portal Admin EduCafe'
      : requiredRole === 'barista'
        ? 'Portal Barista EduCafe'
        : 'Portal Staff EduCafe ITPLN';

  const subtitle =
    requiredRole === 'admin'
      ? 'Masukkan PIN Admin 4 digit untuk mengakses dashboard operasional.'
      : requiredRole === 'barista'
        ? 'Masukkan PIN Barista 4 digit untuk membuka layar antrean racik.'
        : 'Masukkan PIN Staff 4 digit. Sistem akan mengarahkan ke Barista atau Admin secara otomatis.';

  return (
    <div className="min-h-screen bg-[#0D1317] text-[#F1F5F9] flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-[#141D22] border border-[#24323B] p-6 sm:p-7 shadow-2xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#0F6B54]/20 border border-[#0F6B54]/50 text-[#74D7B0] flex items-center justify-center mx-auto">
            <Coffee className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1C2830] text-[11px] font-bold text-[#94A3B8]">
            <LockKeyhole className="w-3 h-3 text-[#F4BE4F]" aria-hidden="true" />
            <span>Area Khusus Internal</span>
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-white">{title}</h1>
          <p className="text-xs text-[#94A3B8] leading-relaxed">{subtitle}</p>
        </div>

        {/* 4-Digit PIN Indicators */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-center gap-3.5" aria-label="Input PIN 4 digit">
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length;
              return (
                <div
                  key={idx}
                  className={`w-12 h-12 rounded-2xl border flex items-center justify-center transition-all ${
                    filled
                      ? 'border-[#74D7B0] bg-[#0F6B54]/25'
                      : 'border-[#2B3B45] bg-[#0F161B]'
                  }`}
                >
                  <span
                    className={`w-3 h-3 rounded-full transition-transform ${
                      filled ? 'bg-[#74D7B0] scale-100' : 'bg-[#334155] scale-75 opacity-40'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {error && (
            <p
              role="alert"
              className="text-center text-xs font-semibold text-[#FCA5A5] bg-[#7F1D1D]/30 border border-[#991B1B]/60 rounded-xl px-3 py-2"
            >
              {error}
            </p>
          )}
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {KEYPAD.map((key) => {
            const isAction = key === 'C' || key === 'DEL';
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleKeyPress(key)}
                aria-label={key === 'DEL' ? 'Hapus digit' : key === 'C' ? 'Bersihkan PIN' : key}
                className={`h-13 rounded-2xl text-lg font-bold flex items-center justify-center transition-colors ${
                  isAction
                    ? 'bg-[#19242B] hover:bg-[#23323B] text-[#94A3B8] text-sm'
                    : 'bg-[#1B272E] hover:bg-[#253640] active:bg-[#0F6B54] text-white tabular-nums'
                }`}
              >
                {key === 'DEL' ? <Delete className="w-5 h-5" aria-hidden="true" /> : key}
              </button>
            );
          })}
        </div>

        {/* Subtle Presentation Reference */}
        <div className="pt-3 border-t border-[#223038] text-center space-y-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#74D7B0]">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Akses terpisah dari halaman pelanggan</span>
          </p>
          <p className="text-[11px] text-[#64748B] tabular-nums">
            PIN Demo · Barista: {STAFF_PINS.barista.pin} · Admin: {STAFF_PINS.admin.pin}
          </p>
        </div>
      </div>
    </div>
  );
}
