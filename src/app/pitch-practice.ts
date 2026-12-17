import { Component, OnDestroy, signal } from '@angular/core';

const notes = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'] as const;
const semitones = [0, 2, 4, 5, 7, 9, 11, 12];

const samples = ['C3', 'Fs3', 'C4', 'Fs4', 'C5'];

export function shuffledTargets(): number[] {
  const keys = [2, 2, 3, 4, 1, 5, 6, 7];
  for (let i = keys.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [keys[i], keys[j]] = [keys[j], keys[i]];
  }
  return keys;
}

@Component({
  selector: 'app-pitch-practice',
  templateUrl: './pitch-practice.html',
})
export class PitchPractice implements OnDestroy {
  readonly octave = signal<3 | 4>(4);
  readonly iterations = signal(1);
  readonly sustain = signal(3);
  private buffers?: Promise<AudioBuffer[]>;
  readonly active = signal(-1);
  readonly playing = signal(false);
  readonly status = signal('');
  readonly notes = notes;
  readonly swaras = ['Sa', 're', 'ga', 'ma', 'pa', 'dha', 'ne', 'śa'] as const;
  private audio?: AudioContext;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private generation = 0;

  label(key: number): string {
    return notes[key] + String(this.octave() + (key === 7 ? 1 : 0));
  }

  selectOctave(octave: 3 | 4): void {
    this.stop();
    this.octave.set(octave);
  }

  setSustain(seconds: number): void {
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 10) return;
    this.stop();
    this.sustain.set(seconds);
  }

  private loadSamples(audio: AudioContext): Promise<AudioBuffer[]> {
    return this.buffers ??= Promise.all(samples.map(async (name) => {
      const response = await fetch(new URL(`piano/${name}.mp3`, document.baseURI));
      if (!response.ok) throw new Error('Piano sample unavailable');
      return audio.decodeAudioData(await response.arrayBuffer());
    })).catch(error => {
      this.buffers = undefined;
      throw error;
    });
  }

  async play(singleKey?: number): Promise<void> {
    this.stop();
    if (this.sustain() === 0) {
      this.status.set('Set a duration above 0 s to hear the piano.');
      return;
    }
    const generation = this.generation;
    this.playing.set(singleKey === undefined);
    try {
      const audio = this.audio = new AudioContext();
      const [, buffers] = await Promise.all([audio.resume(), this.loadSamples(audio)]);
      if (this.generation !== generation) return;
      if (singleKey === undefined) {
        this.playIteration(audio, buffers, 1);
      } else {
        this.note(audio, buffers, singleKey, 0, this.label(singleKey));
        this.later(() => {
          this.stop();
          this.status.set(this.label(singleKey));
        }, this.sustain());
      }
    } catch {
      if (this.generation !== generation) return;
      this.stop();
      this.status.set('Audio could not start. Tap a key to try again.');
    }
  }

  setIterations(input: HTMLInputElement): void {
    const count = input.valueAsNumber;
    if (Number.isSafeInteger(count) && count >= 1) this.iterations.set(count);
    input.value = String(this.iterations());
  }

  private playIteration(audio: AudioContext, buffers: AudioBuffer[], iteration: number): void {
    const targets = shuffledTargets();
    const duration = this.sustain();
    const pairLength = 2 * duration + 0.1;
    const gap = 1.2;
    const stride = pairLength + gap;
    targets.forEach((target, index) => {
      const offset = index * stride;
      const description = `Round ${iteration} of ${this.iterations()} · Pair ${index + 1} of ${targets.length} · ${this.label(0)} → ${this.label(target)}`;
      this.note(audio, buffers, 0, offset, description);
      this.note(audio, buffers, target, offset + duration + 0.1, description);
    });
    if (iteration < this.iterations()) {
      this.later(() => {
        this.timers = [];
        this.playIteration(audio, buffers, iteration + 1);
      }, targets.length * stride);
    } else {
      this.later(() => {
        this.stop();
        this.status.set('Practice complete');
      }, targets.length * stride - gap);
    }
  }

  private note(audio: AudioContext, buffers: AudioBuffer[], key: number, delay: number, description: string): void {
    const start = audio.currentTime + delay;
    const end = start + this.sustain();
    const pitch = 12 * (this.octave() - 3) + semitones[key];
    const sample = Math.round(pitch / 6);
    const source = audio.createBufferSource();
    source.buffer = buffers[sample];
    source.playbackRate.value = 2 ** ((pitch - sample * 6) / 12);
    const gain = audio.createGain();
    gain.gain.setValueAtTime(1, Math.max(start, end - 0.08));
    gain.gain.linearRampToValueAtTime(0, end);
    source.connect(gain).connect(audio.destination);
    source.start(start);
    source.stop(end);
    this.later(() => {
      this.active.set(key);
      this.status.set(description);
    }, delay);
    this.later(() => this.active.set(-1), delay + this.sustain());
  }

  private later(action: () => void, seconds: number): void {
    this.timers.push(setTimeout(action, seconds * 1000));
  }

  stop(): void {
    this.generation++;
    this.timers.forEach(clearTimeout);
    this.timers = [];
    if (this.audio) void this.audio.close().catch(() => {});
    this.audio = undefined;
    this.active.set(-1);
    this.playing.set(false);
    this.status.set('');
  }

  ngOnDestroy(): void {
    this.stop();
  }
}
