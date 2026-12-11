/**
 * Zero-dependency Web Audio API chime generator for Barista KDS alerts
 * and Customer order-ready notifications. Gracefully no-ops in headless
 * environments or when audio is muted/blocked by autoplay policy.
 */
export function playCafeChime(kind: 'ready' | 'new-order' | 'success' = 'ready'): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes =
      kind === 'ready'
        ? [
            { freq: 587.33, start: 0, dur: 0.14 }, // D5
            { freq: 880.0, start: 0.14, dur: 0.28 }, // A5
          ]
        : kind === 'new-order'
          ? [
              { freq: 523.25, start: 0, dur: 0.11 }, // C5
              { freq: 659.25, start: 0.11, dur: 0.11 }, // E5
              { freq: 783.99, start: 0.22, dur: 0.22 }, // G5
            ]
          : [{ freq: 659.25, start: 0, dur: 0.14 }];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.08, now + note.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.02);
    }

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 800);
  } catch {
    // Ignore autoplay restrictions
  }
}
