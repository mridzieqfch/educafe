import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Lock,
  Power,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useCafe } from '../../context/CafeContext';
import {
  formatMinutesAsTime,
  formatOrderNumber,
  formatRupiah,
  generateQuarterHourTimeOptions,
  getEarliestPickupSlotMinutes,
  getNextDailyOrderSequence,
  getSlotAvailability,
  sortPickupSlots,
} from '../../domain/cafeLogic';
import type { PickupSlot } from '../../domain/types';

const DATE_OPTIONS = ['Hari ini', 'Besok'];
const TIME_OPTIONS = generateQuarterHourTimeOptions(8, 17);
const LEAD_TIME_PRESETS = [10, 15, 20, 30];

export function AdminSlotsView() {
  const {
    state,
    serverTime,
    addPickupSlot,
    updatePickupSlot,
    toggleSlotClosed,
    deletePickupSlot,
    generateBatchSlots,
    updateMinLeadMinutes,
    toggleStoreOpen,
    addVoucher,
    toggleVoucherActive,
    deleteVoucher,
    setSimulatedServerTime,
    advanceSimulatedServerMinutes,
    syncToRealClock,
    simulateNextDay,
    pushToast,
  } = useCafe();

  const [editingSlot, setEditingSlot] = useState<PickupSlot | null>(null);
  const [dateLabel, setDateLabel] = useState('Hari ini');
  const [startTime, setStartTime] = useState('13.30');
  const [capacity, setCapacity] = useState('8');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  const [leadMinutesInput, setLeadMinutesInput] = useState(
    String(state.minLeadMinutes)
  );
  const [leadFeedback, setLeadFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  const [closedMsgInput, setClosedMsgInput] = useState(state.storeStatus.closedMessage);

  // New Voucher Form
  const [vCode, setVCode] = useState('');
  const [vTitle, setVTitle] = useState('');
  const [vType, setVType] = useState<'fixed' | 'percent'>('fixed');
  const [vValue, setVValue] = useState('5000');
  const [vMin, setVMin] = useState('20000');
  const [vError, setVError] = useState<string | null>(null);

  useEffect(() => {
    setLeadMinutesInput(String(state.minLeadMinutes));
  }, [state.minLeadMinutes]);

  const sortedSlots = useMemo(() => sortPickupSlots(state.slots), [state.slots]);

  const nextOrderPreview = useMemo(() => {
    const seq = getNextDailyOrderSequence({
      orders: state.orders,
      orderSequenceDate: state.orderSequenceDate,
      dailyOrderSequence: state.dailyOrderSequence,
      serverDate: serverTime.date,
    });
    return formatOrderNumber(seq);
  }, [state.orders, state.orderSequenceDate, state.dailyOrderSequence, serverTime.date]);

  const earliestMinutes = getEarliestPickupSlotMinutes(
    serverTime.minutes,
    state.minLeadMinutes
  );
  const earliestSlotLabel =
    earliestMinutes >= 1440 ? 'Besok' : formatMinutesAsTime(earliestMinutes);

  const handleStartEdit = (slot: PickupSlot) => {
    setEditingSlot(slot);
    setDateLabel(slot.dateLabel);
    setStartTime(slot.startTime);
    setCapacity(String(slot.capacity));
    setFeedback(null);
  };

  const handleCancelEdit = () => {
    setEditingSlot(null);
    setDateLabel('Hari ini');
    setStartTime('13.30');
    setCapacity('8');
    setFeedback(null);
  };

  const handleLeadSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const numeric = Number(leadMinutesInput);
    const result = updateMinLeadMinutes(numeric);
    if (result.error) {
      setLeadFeedback({ type: 'error', text: result.error });
      return;
    }
    const rounded = Math.round(numeric);
    setLeadMinutesInput(String(rounded));
    setLeadFeedback({
      type: 'success',
      text: `Jeda minimal pemesanan diperbarui menjadi ${rounded} menit.`,
    });
  };

  const handleLeadPreset = (minutes: number) => {
    setLeadMinutesInput(String(minutes));
    const result = updateMinLeadMinutes(minutes);
    if (!result.error) {
      setLeadFeedback({
        type: 'success',
        text: `Jeda minimal pemesanan diperbarui menjadi ${minutes} menit.`,
      });
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const numericCapacity = Number(capacity);
    if (editingSlot) {
      const result = updatePickupSlot(editingSlot.id, {
        dateLabel,
        startTime,
        capacity: numericCapacity,
      });
      if (result.error) {
        setFeedback({ type: 'error', text: result.error });
        return;
      }
      setFeedback({
        type: 'success',
        text: `Slot pukul ${startTime} berhasil diperbarui.`,
      });
      setEditingSlot(null);
      setStartTime('13.30');
      setCapacity('8');
    } else {
      const result = addPickupSlot({
        dateLabel,
        startTime,
        capacity: numericCapacity,
      });
      if (result.error) {
        setFeedback({ type: 'error', text: result.error });
        return;
      }
      setFeedback({
        type: 'success',
        text: `Slot ${dateLabel} pukul ${startTime} berhasil ditambahkan.`,
      });
    }
  };

  const handleDeleteSlot = (slot: PickupSlot) => {
    const res = deletePickupSlot(slot.id);
    if (res.error) {
      pushToast({ title: 'Slot tidak dapat dihapus', description: res.error, tone: 'error' });
    }
  };

  const handleCreateVoucher = (event: React.FormEvent) => {
    event.preventDefault();
    const res = addVoucher({
      code: vCode,
      title: vTitle.trim() || `Promo ${vCode.toUpperCase()}`,
      description:
        vType === 'percent'
          ? `Diskon ${vValue}% min. belanja ${formatRupiah(Number(vMin) || 0)}`
          : `Potongan ${formatRupiah(Number(vValue) || 0)} min. belanja ${formatRupiah(Number(vMin) || 0)}`,
      type: vType,
      value: Number(vValue),
      minSubtotal: Number(vMin) || 0,
      maxDiscount: vType === 'percent' ? 10000 : undefined,
    });
    if (res.error) {
      setVError(res.error);
      return;
    }
    setVCode('');
    setVTitle('');
    setVError(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141E30]">
          Jadwal slot pickup &amp; promo
        </h1>
        <p className="mt-1 text-sm text-[#5B6B82]">
          Kelola status buka toko, jeda minimal 15 menit, kapasitas slot pickup, dan voucher kampus.
        </p>
      </div>

      {/* Store Operational Control Strip */}
      <section className="bg-white rounded-2xl border border-[#DFE6F0] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                state.storeStatus.isOpen ? 'bg-[#16A34A]' : 'bg-[#D97706]'
              }`}
            />
            <h2 className="text-base font-bold text-[#141E30]">
              Status Pemesanan Online:{' '}
              {state.storeStatus.isOpen ? 'Dibuka' : 'Dijeda Sementara'}
            </h2>
          </div>
          <input
            type="text"
            aria-label="Pesan saat toko tutup sementara"
            value={closedMsgInput}
            onChange={(e) => setClosedMsgInput(e.target.value)}
            placeholder="Pesan untuk pelanggan jika pemesanan dijeda..."
            className="w-full max-w-xl h-9 px-3 rounded-lg border border-[#D8E1EE] text-xs text-[#33435B] focus:outline-none focus:border-[#294D9E]"
          />
        </div>

        <button
          type="button"
          onClick={() => toggleStoreOpen(closedMsgInput)}
          className={`h-11 px-5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
            state.storeStatus.isOpen
              ? 'bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] border border-[#FCD34D]'
              : 'bg-[#0E6A4C] hover:bg-[#0A533B] text-white'
          }`}
        >
          <Power className="w-4 h-4" aria-hidden="true" />
          <span>{state.storeStatus.isOpen ? 'Jeda Pemesanan Online' : 'Buka Kembali EduCafe'}</span>
        </button>
      </section>

      {/* Top Config Cards: Lead Time Setting + Server Clock Simulator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Minimum Lead Time Configuration */}
        <section
          aria-label="Pengaturan jeda minimal pemesanan"
          className="xl:col-span-7 bg-white rounded-2xl border border-[#DFE6F0] p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#141E30] inline-flex items-center gap-2">
                <SlidersHorizontal
                  className="w-4 h-4 text-[#294D9E]"
                  aria-hidden="true"
                />
                Jeda minimal sebelum pickup
              </h2>
              <p className="mt-1 text-xs text-[#5B6B82] leading-relaxed">
                Menentukan slot 15 menit paling cepat yang boleh dipilih pelanggan. Jam server{' '}
                <strong className="font-mono text-[#141E30] tabular-nums">
                  {serverTime.timeLabel}
                </strong>{' '}
                → slot paling cepat{' '}
                <strong className="font-mono text-[#294D9E] tabular-nums">
                  {earliestSlotLabel}
                </strong>
                .
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#E9F0FC] text-[#224391] text-xs font-bold tabular-nums whitespace-nowrap">
              {state.minLeadMinutes} menit
            </span>
          </div>

          <form
            onSubmit={handleLeadSubmit}
            className="mt-4 flex flex-wrap items-center gap-3"
          >
            <div className="flex items-center gap-2">
              <label htmlFor="min-lead-minutes" className="sr-only">
                Jeda minimal (menit)
              </label>
              <input
                id="min-lead-minutes"
                type="number"
                min={0}
                max={120}
                value={leadMinutesInput}
                onChange={(e) => {
                  setLeadMinutesInput(e.target.value);
                  setLeadFeedback(null);
                }}
                className="w-24 h-10 px-3 rounded-xl border border-[#D4DFEE] text-sm font-semibold text-[#141E30] tabular-nums focus:outline-none focus:border-[#294D9E]"
              />
              <span className="text-sm text-[#5B6B82]">menit</span>
            </div>

            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-sm font-semibold transition-colors focus-ring-admin"
            >
              Simpan jeda
            </button>

            <div className="flex flex-wrap items-center gap-1.5 ml-auto">
              {LEAD_TIME_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleLeadPreset(preset)}
                  className={`h-8 px-2.5 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                    state.minLeadMinutes === preset
                      ? 'bg-[#141F33] text-white'
                      : 'bg-[#F3F6FA] text-[#475870] hover:bg-[#E9F0FC] hover:text-[#224391]'
                  }`}
                >
                  {preset} mnt
                </button>
              ))}
            </div>
          </form>

          {leadFeedback && (
            <p
              role={leadFeedback.type === 'error' ? 'alert' : 'status'}
              className={`mt-3 rounded-xl px-3 py-2 text-xs font-semibold ${
                leadFeedback.type === 'error'
                  ? 'bg-[#FCEAEA] text-[#A6222B]'
                  : 'bg-[#E2F5EC] text-[#0E6A4C]'
              }`}
            >
              {leadFeedback.text}
            </p>
          )}
        </section>

        {/* Server Clock Prototype Controls */}
        <section
          aria-label="Simulasi jam server prototipe"
          className="xl:col-span-5 bg-white rounded-2xl border border-[#DFE6F0] p-5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#141E30] inline-flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#294D9E]" aria-hidden="true" />
                Jam server (prototipe)
              </h2>
              <p className="mt-1 text-xs text-[#5B6B82]">
                Uji aturan 15 menit &amp; reset nomor order harian (berikutnya{' '}
                <strong className="font-mono text-[#141E30]">#{nextOrderPreview}</strong>).
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-lg font-extrabold font-mono text-[#224391] tabular-nums leading-none">
                {serverTime.timeLabel}
              </p>
              <p className="mt-1 text-[11px] font-mono text-[#5B6B82] tabular-nums">
                {serverTime.date}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSimulatedServerTime(12 * 60)}
              className="h-8 px-3 rounded-lg bg-[#F3F6FA] hover:bg-[#E9F0FC] text-[#1E2B42] text-xs font-semibold font-mono tabular-nums"
            >
              12.00
            </button>
            <button
              type="button"
              onClick={() => setSimulatedServerTime(12 * 60 + 10)}
              className="h-8 px-3 rounded-lg bg-[#F3F6FA] hover:bg-[#E9F0FC] text-[#1E2B42] text-xs font-semibold font-mono tabular-nums"
            >
              12.10
            </button>
            <button
              type="button"
              onClick={() => advanceSimulatedServerMinutes(5)}
              className="h-8 px-3 rounded-lg bg-[#F3F6FA] hover:bg-[#E9F0FC] text-[#1E2B42] text-xs font-semibold tabular-nums"
            >
              +5 mnt
            </button>
            <button
              type="button"
              onClick={syncToRealClock}
              className="h-8 px-3 rounded-lg bg-[#F3F6FA] hover:bg-[#E9F0FC] text-[#1E2B42] text-xs font-semibold"
            >
              Jam asli
            </button>
            <button
              type="button"
              onClick={simulateNextDay}
              className="h-8 px-3 rounded-lg bg-[#E9F0FC] hover:bg-[#D8E5FB] text-[#224391] text-xs font-semibold inline-flex items-center gap-1"
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              Hari berikutnya (001)
            </button>
          </div>
        </section>
      </div>

      {/* 2-Column Layout matching Concept Page 7 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section
          aria-label="Tabel jadwal dan kapasitas slot pickup"
          className="xl:col-span-8 bg-white rounded-2xl border border-[#DFE6F0] overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8EEF6] text-xs font-semibold text-[#5B6B82]">
                  <th className="py-3.5 px-5">Tanggal &amp; Jam</th>
                  <th className="py-3.5 px-3">Terisi</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1F7]">
                {sortedSlots.map((slot) => {
                  const availability = getSlotAvailability(
                    slot,
                    state.orders,
                    serverTime.minutes,
                    state.minLeadMinutes,
                    state.storeStatus.isOpen
                  );
                  const isBeingEdited = editingSlot?.id === slot.id;

                  let statusBadge = {
                    text: 'Buka',
                    cls: 'bg-[#E2F5EC] text-[#0E6A4C]',
                  };
                  if (availability.isStoreClosed) {
                    statusBadge = { text: 'Toko dijeda', cls: 'bg-[#FEF4DF] text-[#9A5B06]' };
                  } else if (availability.isClosed) {
                    statusBadge = { text: 'Ditutup Admin', cls: 'bg-[#EDF1F7] text-[#475569]' };
                  } else if (availability.isPast) {
                    statusBadge = { text: 'Sudah lewat', cls: 'bg-[#EDF1F7] text-[#5B6B82]' };
                  } else if (availability.isTooSoon) {
                    statusBadge = {
                      text: `Tutup (< ${state.minLeadMinutes} mnt)`,
                      cls: 'bg-[#FEF4DF] text-[#9A5B06]',
                    };
                  } else if (availability.isFull) {
                    statusBadge = { text: 'Penuh', cls: 'bg-[#FCEAEA] text-[#A6222B]' };
                  }

                  return (
                    <tr
                      key={slot.id}
                      className={`transition-colors ${
                        isBeingEdited ? 'bg-[#F5F8FE]' : 'hover:bg-[#F9FBFE]'
                      }`}
                    >
                      <td className="py-4 px-5 whitespace-nowrap">
                        <span className="font-bold text-[15px] text-[#141E30]">
                          {slot.dateLabel}
                        </span>
                        <span className="ml-2 font-mono text-[15px] font-bold text-[#224391] tabular-nums">
                          {slot.startTime}
                        </span>
                      </td>

                      <td className="py-4 px-3 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-0.5">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold tabular-nums ${
                              availability.isFull
                                ? 'bg-[#FCEAEA] text-[#A6222B]'
                                : 'bg-[#E2F5EC] text-[#0E6A4C]'
                            }`}
                          >
                            {availability.used} dari {slot.capacity}
                          </span>
                          <span className="text-[11px] text-[#5B6B82] tabular-nums">
                            {availability.onlineCount} online · {availability.walkInCount} walk-in
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-md text-xs font-semibold ${statusBadge.cls}`}
                        >
                          {statusBadge.text}
                        </span>
                      </td>

                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            title={slot.isClosed ? 'Buka kembali slot' : 'Tutup slot sementara'}
                            aria-label={slot.isClosed ? `Buka slot ${slot.startTime}` : `Tutup slot ${slot.startTime}`}
                            onClick={() => toggleSlotClosed(slot.id)}
                            className="w-9 h-9 rounded-xl bg-white border border-[#D4DFEE] hover:border-[#294D9E] text-[#475870] hover:text-[#294D9E] flex items-center justify-center transition-colors"
                          >
                            {slot.isClosed ? (
                              <Unlock className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Lock className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            aria-label={`Ubah slot ${slot.startTime}`}
                            onClick={() => handleStartEdit(slot)}
                            className="min-h-[36px] px-3.5 rounded-xl bg-white border border-[#D4DFEE] hover:border-[#294D9E] hover:text-[#294D9E] text-[#1E2B42] text-xs sm:text-sm font-semibold transition-colors focus-ring-admin"
                          >
                            Ubah
                          </button>
                          <button
                            type="button"
                            title="Hapus slot"
                            aria-label={`Hapus slot ${slot.startTime}`}
                            onClick={() => handleDeleteSlot(slot)}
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
        </section>

        {/* Right Panel: Tambah / Ubah Slot + Batch Generator */}
        <aside className="xl:col-span-4 space-y-5">
          <div className="bg-white rounded-2xl border border-[#DFE6F0] p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#141E30]">
                {editingSlot ? `Ubah slot ${editingSlot.startTime}` : 'Tambah slot 15 menit'}
              </h2>
              {editingSlot && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="text-xs font-semibold text-[#5B6B82] hover:text-[#141E30]"
                >
                  Batal
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="slot-date"
                  className="block text-sm font-semibold text-[#1E2B42] mb-1.5"
                >
                  Tanggal
                </label>
                <select
                  id="slot-date"
                  value={dateLabel}
                  onChange={(e) => setDateLabel(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] bg-white text-sm text-[#141E30] focus:outline-none focus:border-[#294D9E]"
                >
                  {DATE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="slot-time"
                  className="block text-sm font-semibold text-[#1E2B42] mb-1.5"
                >
                  Jam mulai (kelipatan 15 menit)
                </label>
                <select
                  id="slot-time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] bg-white text-sm font-mono text-[#141E30] tabular-nums focus:outline-none focus:border-[#294D9E]"
                >
                  {TIME_OPTIONS.map((time) => (
                    <option key={time} value={time}>
                      {time}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="slot-capacity"
                  className="block text-sm font-semibold text-[#1E2B42] mb-1.5"
                >
                  Kapasitas pesanan
                </label>
                <input
                  id="slot-capacity"
                  type="number"
                  min={1}
                  max={100}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  placeholder="Jumlah pesanan"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] text-sm text-[#141E30] tabular-nums focus:outline-none focus:border-[#294D9E]"
                />
              </div>

              {feedback && (
                <p
                  role={feedback.type === 'error' ? 'alert' : 'status'}
                  className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                    feedback.type === 'error'
                      ? 'bg-[#FCEAEA] text-[#A6222B]'
                      : 'bg-[#E2F5EC] text-[#0E6A4C]'
                  }`}
                >
                  {feedback.text}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] active:scale-[0.99] text-white text-sm font-semibold transition-all focus-ring-admin"
              >
                {editingSlot ? 'Perbarui slot' : 'Simpan slot'}
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-[#EDF1F7]">
              <p className="text-xs font-semibold text-[#1E2B42] mb-2 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#294D9E]" aria-hidden="true" />
                Buat jadwal otomatis
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    generateBatchSlots({
                      dateLabel: 'Hari ini',
                      startHour: 13,
                      endHour: 16,
                      capacity: 8,
                    })
                  }
                  className="h-9 px-2.5 rounded-xl bg-[#F3F6FA] hover:bg-[#E9F0FC] text-xs font-semibold text-[#224391]"
                >
                  Sore ini (13–16)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    generateBatchSlots({
                      dateLabel: 'Besok',
                      startHour: 9,
                      endHour: 12,
                      capacity: 10,
                    })
                  }
                  className="h-9 px-2.5 rounded-xl bg-[#F3F6FA] hover:bg-[#E9F0FC] text-xs font-semibold text-[#224391]"
                >
                  Besok pagi (09–12)
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Promo & Voucher Management Section */}
      <section className="bg-white rounded-2xl border border-[#DFE6F0] p-6">
        <div className="flex items-center gap-2 mb-4">
          <Tag className="w-4 h-4 text-[#294D9E]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#141E30]">
            Promo &amp; Voucher Kampus
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-2.5">
            {state.vouchers.map((voucher) => (
              <div
                key={voucher.code}
                className="rounded-xl border border-[#E6ECF5] px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-[#224391]">
                      {voucher.code}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        voucher.isActive
                          ? 'bg-[#E2F5EC] text-[#0E6A4C]'
                          : 'bg-[#EDF1F7] text-[#5B6B82]'
                      }`}
                    >
                      {voucher.isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                  <p className="text-xs text-[#5B6B82] mt-0.5">{voucher.description}</p>
                </div>
                <div className="inline-flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleVoucherActive(voucher.code)}
                    className="h-8 px-3 rounded-lg border border-[#D4DFEE] text-xs font-semibold text-[#1E2B42] hover:border-[#294D9E]"
                  >
                    {voucher.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus voucher ${voucher.code}`}
                    onClick={() => deleteVoucher(voucher.code)}
                    className="w-8 h-8 rounded-lg border border-[#F3D1D1] text-[#B91C1C] hover:bg-[#FCEAEA] flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateVoucher}
            className="lg:col-span-5 rounded-xl bg-[#F6F8FB] border border-[#E6ECF5] p-4 space-y-3"
          >
            <p className="text-sm font-bold text-[#141E30]">Tambah kode promo baru</p>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={vCode}
                onChange={(e) => setVCode(e.target.value.toUpperCase())}
                placeholder="Kode (KAMPUS20)"
                className="h-10 px-3 rounded-xl border border-[#D4DFEE] bg-white font-mono text-xs uppercase text-[#141E30]"
              />
              <input
                type="text"
                value={vTitle}
                onChange={(e) => setVTitle(e.target.value)}
                placeholder="Nama promo"
                className="h-10 px-3 rounded-xl border border-[#D4DFEE] bg-white text-xs text-[#141E30]"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={vType}
                onChange={(e) => setVType(e.target.value as 'fixed' | 'percent')}
                className="h-10 px-2.5 rounded-xl border border-[#D4DFEE] bg-white text-xs text-[#141E30]"
              >
                <option value="fixed">Rp Potongan</option>
                <option value="percent">% Diskon</option>
              </select>
              <input
                type="number"
                min={1}
                value={vValue}
                onChange={(e) => setVValue(e.target.value)}
                placeholder="Nilai"
                className="h-10 px-3 rounded-xl border border-[#D4DFEE] bg-white text-xs tabular-nums text-[#141E30]"
              />
              <input
                type="number"
                min={0}
                value={vMin}
                onChange={(e) => setVMin(e.target.value)}
                placeholder="Min Rp"
                className="h-10 px-3 rounded-xl border border-[#D4DFEE] bg-white text-xs tabular-nums text-[#141E30]"
              />
            </div>
            {vError && <p className="text-xs font-semibold text-[#A6222B]">{vError}</p>}
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[#294D9E] hover:bg-[#1F3D82] text-white text-xs font-bold"
            >
              Simpan &amp; aktifkan promo
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
