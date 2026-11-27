type SoundName = 'tap' | 'grab' | 'lift' | 'drop' | 'catch' | 'slip';

/** Quiet, short toy-instrument sounds, created only after a user gesture. */
export class ToyAudio {
  private context: AudioContext | null = null;
  enabled = true;

  unlock() {
    if (!this.enabled) return;
    try {
      this.context ??= new AudioContext();
      if (this.context.state === 'suspended') void this.context.resume().catch(() => {});
    } catch { /* Audio is optional; gameplay remains usable. */ }
  }

  play(name: SoundName) {
    if (!this.enabled || !this.context || this.context.state !== 'running') return;
    const notes: Record<SoundName, Array<[number, number, number]>> = {
      tap: [[587, 0, .08]],
      grab: [[392, 0, .12], [523, .1, .15]],
      lift: [[523, 0, .1], [659, .12, .15]],
      drop: [[784, 0, .16]],
      catch: [[523, 0, .18], [659, .15, .18], [784, .3, .18], [1047, .47, .4]],
      slip: [[523, 0, .14], [440, .14, .14], [392, .28, .2]],
    };
    for (const [frequency, delay, duration] of notes[name]) {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      const start = this.context.currentTime + delay;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(.065, start + .012);
      gain.gain.exponentialRampToValueAtTime(.001, start + duration);
      oscillator.connect(gain);
      gain.connect(this.context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + .02);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    }
  }

  dispose() { void this.context?.close().catch(() => {}); this.context = null; }
}
