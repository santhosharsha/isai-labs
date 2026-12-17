import { describe, expect, it } from 'vitest';
import { PitchPractice, shuffledTargets } from './pitch-practice';

describe('pitch blending', () => {
  it('includes two E targets and one of each remaining target in every round', () => {
    expect(shuffledTargets().sort()).toEqual([1, 2, 2, 3, 4, 5, 6, 7]);
  });

  it('accepts the full slider range and keeps zero silent', async () => {
    const practice = new PitchPractice();
    for (const seconds of [10, 7.5, 0]) {
      practice.setSustain(seconds);
      expect(practice.sustain()).toBe(seconds);
    }
    await practice.play();
    expect(practice.playing()).toBe(false);
    expect(practice.status()).toContain('above 0');
  });

  it('raises only the upper C into the next octave', () => {
    const practice = new PitchPractice();
    for (const octave of [3, 4] as const) {
      practice.selectOctave(octave);
      expect(practice.notes.map((_, i) => practice.label(i))).toEqual([
        ...'CDEFGAB'.split('').map(note => note + octave), 'C' + (octave + 1),
      ]);
    }
  });
});
