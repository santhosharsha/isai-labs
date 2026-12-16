import { Component, OnDestroy, signal } from '@angular/core';

import { PracticeAudio } from './practice-audio';

const cues = ['Inhale', 'Hold', 'Hiss', 'Rest'] as const;

@Component({
  selector: 'app-hissing-practice',
  templateUrl: './hissing-practice.html',
})
export class HissingPractice implements OnDestroy {
  private stepsPerRound = 3;
  get phase() {
    return cues[this.step() % this.stepsPerRound];
  }
  get round() {
    return Math.floor(this.step() / this.stepsPerRound) + 1;
  }
  readonly step = signal(-1);
  readonly seconds = signal(0);
  readonly breathMuted = signal(false);
  toggleBreath(): void {
    this.breathMuted.update((muted) => !muted);
    this.audio.muteBreath(this.breathMuted());
  }

  readonly complete = signal(false);
  private readonly audio = new PracticeAudio();
  private durations: number[] = [];
  private deadline = 0;
  private timer?: ReturnType<typeof setInterval>;

  start(inhales: string, hold: number, hiss: number, sound: boolean, gap = 0): void {
    const rounds = inhales.split(',').map(Number);
    if (![...rounds, hold, hiss].every((n) => Number.isSafeInteger(n) && n >= 1 && n <= 300))
      return;
    if (!Number.isSafeInteger(gap) || gap < 0 || gap > 300) return;
    this.stop();
    if (sound) this.audio.start();
    this.stepsPerRound = gap > 0 ? 4 : 3;
    this.durations = rounds.flatMap((inhale, index) =>
      gap > 0 && index < rounds.length - 1 ? [inhale, hold, hiss, gap] : [inhale, hold, hiss],
    );
    this.deadline = Date.now() + this.durations[0] * 1000;
    this.step.set(0);
    this.seconds.set(this.durations[0]);
    this.playCount(0, this.durations[0], true);
    this.timer = setInterval(() => this.tick(), 100);
  }

  private tick(): void {
    const now = Date.now();
    let index = this.step();
    while (now >= this.deadline) {
      if (++index === this.durations.length) {
        this.stop();
        this.complete.set(true);
        return;
      }
      this.deadline += this.durations[index] * 1000;
    }
    const seconds = Math.ceil((this.deadline - now) / 1000);
    const phaseChanged = index !== this.step();
    if (phaseChanged || seconds !== this.seconds()) {
      this.playCount(index, seconds, phaseChanged);
      this.step.set(index);
      this.seconds.set(seconds);
    }
  }

  private playCount(index: number, seconds: number, phaseChanged: boolean): void {
    const phase = cues[index % this.stepsPerRound];
    if (phase === 'Rest') {
      if (phaseChanged) this.audio.stopHiss();
      return;
    }
    const countAloud = phase === 'Hiss' && seconds <= 5;
    if (phaseChanged) {
      this.audio.stopHiss();
      if (phase === 'Inhale') {
        const duration = this.durations[index];
        this.audio.say(`Inhale for ${duration} ${duration === 1 ? 'second' : 'seconds'}`);
      } else {
        this.audio.say(countAloud ? phase + ', ' + seconds : phase);
      }
      if (phase === 'Hiss') this.audio.startHiss(seconds, this.breathMuted());
    } else if (countAloud) {
      this.audio.say(String(seconds));
    }
    this.audio.beep();
  }

  stop(): void {
    clearInterval(this.timer);
    this.audio.stop();
    this.step.set(-1);
    this.complete.set(false);
  }

  ngOnDestroy(): void {
    this.stop();
  }
}
