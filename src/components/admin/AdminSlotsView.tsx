import React, { useState } from 'react';
import { useCafe } from '../../context/CafeContext';
import { getSlotUsedCount } from '../../domain/cafeLogic';
import type { PickupSlot } from '../../domain/types';

const DATE_OPTIONS = ['Hari ini', 'Besok'];
const TIME_OPTIONS = [
  '11.30',
  '11.45',
  '12.00',
  '12.15',
  '12.30',
  '12.45',
  '13.00',
  '13.15',
  '13.30',
  '13.45',
  '14.00',
  '14.30',
  '15.00',
];

export function AdminSlotsView() {
  const { state, addPickupSlot, updatePickupSlot } = useCafe();
  const [editingSlot, setEditingSlot] = useState<PickupSlot | null>(null);
  const [dateLabel, setDateLabel] = useState('Hari ini');
  const [startTime, setStartTime] = useState('13.00');
  const [capacity, setCapacity] = useState('8');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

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
    setStartTime('13.00');
    setCapacity('8');
    setFeedback(null);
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
      setStartTime('13.00');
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

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141E30]">
        Jadwal &amp; kapasitas slot pickup
      </h1>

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
                  <th className="py-3.5 px-5">Tanggal</th>
                  <th className="py-3.5 px-4">Jam mulai</th>
                  <th className="py-3.5 px-4">Kapasitas</th>
                  <th className="py-3.5 px-4">Terisi</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1F7]">
                {state.slots.map((slot) => {
                  const used = getSlotUsedCount(slot, state.orders);
                  const isFull = used >= slot.capacity;
                  const isBeingEdited = editingSlot?.id === slot.id;

                  return (
                    <tr
                      key={slot.id}
                      className={`transition-colors ${
                        isBeingEdited ? 'bg-[#F5F8FE]' : 'hover:bg-[#F9FBFE]'
                      }`}
                    >
                      <td className="py-4 px-5 font-bold text-[15px] text-[#141E30] whitespace-nowrap">
                        {slot.dateLabel}
                      </td>
                      <td className="py-4 px-4 text-[15px] font-medium text-[#1E2B42] tabular-nums whitespace-nowrap">
                        {slot.startTime}
                      </td>
                      <td className="py-4 px-4 text-[15px] text-[#1E2B42] tabular-nums">
                        {slot.capacity}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums ${
                            isFull
                              ? 'bg-[#FCEAEA] text-[#A6222B]'
                              : 'bg-[#E2F5EC] text-[#0E6A4C]'
                          }`}
                        >
                          {used} dari {slot.capacity}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          aria-label={`Ubah slot ${slot.startTime}`}
                          onClick={() => handleStartEdit(slot)}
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
        </section>

        {/* Right Panel: Tambah / Ubah Slot Form matching Concept Page 7 */}
        <aside className="xl:col-span-4 bg-white rounded-2xl border border-[#DFE6F0] p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#141E30]">
              {editingSlot ? `Ubah slot ${editingSlot.startTime}` : 'Tambah slot'}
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
                Jam mulai
              </label>
              <select
                id="slot-time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] bg-white text-sm text-[#141E30] tabular-nums focus:outline-none focus:border-[#294D9E]"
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

          <p className="mt-5 text-xs text-[#5B6B82] leading-relaxed">
            Kolom Terisi dihitung dari pesanan aktif. Pesanan yang dibatalkan otomatis mengosongkan slot.
          </p>
        </aside>
      </div>
    </div>
  );
}
