import { PracticeAudio } from './practice-audio';
import { afterEach, expect, it, vi } from 'vitest';
import { HissingPractice } from './hissing-practice';

afterEach(() => {
  vi.useRealTimers();
});

it('counts through all four rounds and completes after the last hiss', () => {
  vi.useFakeTimers();
  const practice = new HissingPractice();
  practice.start('6,5,4,3', 4, 20, false);
  for (const inhale of [6, 5, 4, 3]) {
    for (const [phase, duration] of [inhale, 4, 20].entries()) {
      expect(practice.step() % 3).toBe(phase);
      expect(practice.seconds()).toBe(duration);
      vi.advanceTimersByTime((duration - 1) * 1000);
      expect(practice.seconds()).toBe(1);
      vi.advanceTimersByTime(1000);
    }
  }
  expect(practice.complete()).toBe(true);
});

it('supports custom timings and cancels the timer on close', () => {
  vi.useFakeTimers();
  const practice = new HissingPractice();
  practice.start('2', 1, 3, false);
  vi.advanceTimersByTime(3000);
  expect(practice.seconds()).toBe(3);
  practice.stop();
  vi.advanceTimersByTime(5000);
  expect(practice.step()).toBe(-1);
  expect(practice.complete()).toBe(false);
});

it('voices the first inhale immediately, beeps once per count and speaks the last five hiss counts', () => {
  vi.useFakeTimers();
  const speak = vi.fn();
  vi.stubGlobal('speechSynthesis', { speak, cancel: vi.fn() });
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      constructor(public text: string) {}
    },
  );
  const beep = vi.spyOn(PracticeAudio.prototype, 'beep');
  const hiss = vi.spyOn(PracticeAudio.prototype, 'startHiss');
  const practice = new HissingPractice();
  try {
    practice.start('6', 4, 20, true);
    expect(speak.mock.calls[0][0].text).toBe('Inhale for 6 seconds');
    vi.advanceTimersByTime(10000);
    const mute = vi.spyOn(PracticeAudio.prototype, 'muteBreath');
    practice.toggleBreath();
    expect(mute).toHaveBeenCalledWith(true);
    vi.advanceTimersByTime(20000);
    expect(beep).toHaveBeenCalledTimes(30);
    expect(hiss).toHaveBeenCalledWith(20, false);
    expect(speak.mock.calls.map(([cue]) => cue.text)).toEqual([
      'Inhale for 6 seconds',
      'Hold',
      'Hiss',
      '5',
      '4',
      '3',
      '2',
      '1',
    ]);
  } finally {
    practice.stop();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

it('waits ten seconds between rounds and finishes directly after the last hiss', () => {
  vi.useFakeTimers();
  const practice = new HissingPractice();
  practice.start('1,2', 1, 1, false, 10);
  vi.advanceTimersByTime(3000);
  expect(practice.phase).toBe('Rest');
  expect(practice.seconds()).toBe(10);
  vi.advanceTimersByTime(9999);
  expect(practice.seconds()).toBe(1);
  vi.advanceTimersByTime(1);
  expect(practice.round).toBe(2);
  expect(practice.phase).toBe('Inhale');
  vi.advanceTimersByTime(4000);
  expect(practice.complete()).toBe(true);
});
