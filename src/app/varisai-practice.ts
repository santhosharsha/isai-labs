import { exercises } from './varisai-score';
import { Component, computed, OnDestroy, signal } from '@angular/core';
import { loadSamples, soundNote } from './piano';

const ragas = [
  {
    name: 'Shankarabharanam',
    offsets: [0, 2, 4, 5, 7, 9, 11, 12],
    labels: ['Sa', 'Ri₂', 'Ga₃', 'Ma₁', 'Pa', 'Dha₂', 'Ni₃', 'Ṡa'],
  },
  {
    name: 'Mayamalavagowla',
    offsets: [0, 1, 4, 5, 7, 8, 11, 12],
    labels: ['Sa', 'Ri₁', 'Ga₃', 'Ma₁', 'Pa', 'Dha₁', 'Ni₃', 'Ṡa'],
  },
];
@Component({
  selector: 'app-varisai-practice',
  templateUrl: './varisai-practice.html',
})
export class VarisaiPractice implements OnDestroy {
  readonly exercises = exercises;
  readonly selected = signal(0);
  readonly current = computed(() => exercises[this.selected()]);
  readonly line = signal(0);
  readonly visibleSlots = computed(() =>
    this.current().slots.slice(this.line() * 8, this.line() * 8 + 16),
  );

  chooseExercise(index: number): void {
    this.stop();
    this.selected.set(index);
    this.line.set(0);
  }

  readonly ragas = ragas;
  readonly raga = signal(0);
  readonly tonic = signal(0);
  readonly octaves = [1, 2, 3, 4, 5, 6, 7, 8];
  readonly thalas = [
    { name: 'Adi', beats: 8 },
    { name: 'Rupaka', beats: 6 },
    { name: 'Eka', beats: 4 },
  ];
  readonly thala = signal(0);
  readonly beat = computed(() =>
    this.position() < 0
      ? -1
      : Math.floor(this.position() / this.speed()) % this.thalas[this.thala()].beats,
  );
  readonly scale = computed(() =>
    ragas[this.raga()].offsets.map((offset) => offset + this.tonic()),
  );
  readonly notes = computed(() =>
    exercises[this.selected()].degrees.map((degree) => this.scale()[degree]),
  );
  readonly swaras = computed(() => {
    const labels = Array<string>(15).fill('');
    this.scale().forEach((key, index) => (labels[key] = ragas[this.raga()].labels[index]));
    return labels;
  });
  readonly speed = signal(1);
  readonly autoSpeed = signal(false);
  readonly autoNext = signal(false);
  readonly sustain = signal(1);
  readonly interval = computed(() => this.sustain() / this.speed());
  readonly octave = signal(4);
  readonly position = signal(-1);
  readonly active = signal(-1);
  readonly playing = signal(false);
  readonly status = signal('');
  readonly breakSeconds = 3;
  readonly remaining = signal(0);
  readonly countdown = computed(() => Math.ceil(this.remaining()));
  readonly western = [
    'C',
    'C♯',
    'D',
    'D♯',
    'E',
    'F',
    'F♯',
    'G',
    'G♯',
    'A',
    'A♯',
    'B',
    'C',
    'C♯',
    'D',
  ];
  readonly whites = computed(() =>
    this.tonic() ? [0, 2, 4, 5, 7, 9, 11, 12, 14] : [0, 2, 4, 5, 7, 9, 11, 12],
  );
  readonly blacks = computed(() => (this.tonic() ? [1, 3, 6, 8, 10, 13] : [1, 3, 6, 8, 10]));
  private audio?: AudioContext;
  private frame = 0;

  async play(key?: number): Promise<void> {
    this.stop();
    if (key === undefined && this.autoSpeed()) this.speed.set(1);
    this.playing.set(key === undefined);
    let audio: AudioContext | undefined;
    try {
      audio = new AudioContext();
      this.audio = audio;
      this.status.set('Loading piano…');
      const [, buffers] = await Promise.all([audio.resume(), loadSamples(audio)]);
      if (audio !== this.audio) return;
      this.playPass(audio, buffers, key);
    } catch {
      if (audio !== this.audio) return;
      this.stop();
      this.status.set('Could not load the piano. Please retry.');
    }
  }

  private playPass(context: AudioContext, buffers: AudioBuffer[], key?: number, rest = 0): void {
    const sequence = key === undefined ? this.notes() : [key];
    const interval = key === undefined ? this.interval() : this.sustain();
    const start = context.currentTime + (rest || 0.04);
    const events =
      key === undefined ? this.current().events : [{ start: 0, length: 1, accent: false }];
    for (const event of events) {
      const time = start + event.start * interval;
      const pitch = sequence[event.start] + (this.octave() - 3) * 12;
      soundNote(
        context,
        buffers,
        pitch,
        time,
        time + interval * event.length,
        event.accent ? 1.12 : 1,
      );
    }
    if (key === undefined) this.line.set(0);
    this.position.set(-1);
    this.active.set(-1);
    this.status.set('');
    const update = () => {
      const elapsed = context.currentTime - start;
      const index = Math.floor(elapsed / interval);
      if (index >= sequence.length) {
        if (key === undefined && this.autoSpeed() && this.speed() < 4) {
          this.speed.update((rate) => rate * 2);
          this.playPass(context, buffers);
        } else if (key === undefined && this.autoNext() && this.selected() < exercises.length - 1) {
          this.selected.update((index) => index + 1);
          if (this.autoSpeed()) this.speed.set(1);
          this.playPass(context, buffers, undefined, this.breakSeconds);
        } else {
          this.stop();
          if (key === undefined) this.status.set('Exercise complete');
        }
        return;
      }
      if (elapsed < 0 && rest > 0) {
        this.remaining.set(-elapsed);
      } else if (index >= 0) {
        this.remaining.set(0);
        this.active.set(sequence[index]);
        if (key === undefined) {
          this.position.set(index);
          this.line.set(Math.floor(index / 16) * 2);
        }
      }
      this.frame = requestAnimationFrame(update);
    };
    update();
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.remaining.set(0);
    if (this.audio) void this.audio.close();
    this.audio = undefined;
    this.active.set(-1);
    this.position.set(-1);
    this.playing.set(false);
    this.status.set('');
  }

  ngOnDestroy(): void {
    this.stop();
  }
}
