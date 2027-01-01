import { expect, it } from 'vitest';
import { VarisaiPractice } from './varisai-practice';

it('transposes both ragas and preserves the repeated Janta notes', () => {
  const player = new VarisaiPractice();
  expect(player.scale()).toEqual([0, 2, 4, 5, 7, 9, 11, 12]);
  player.tonic.set(1);
  expect(player.scale()).toEqual([1, 3, 5, 6, 8, 10, 12, 13]);
  player.raga.set(1);
  expect(player.scale()).toEqual([1, 2, 5, 6, 8, 9, 12, 13]);
  player.tonic.set(0);
  expect(player.scale()).toEqual([0, 1, 4, 5, 7, 8, 11, 12]);
  const first = player.notes();
  player.chooseExercise(14);
  expect(player.notes()).toEqual(first.flatMap((note) => [note, note]));
});

it('groups swaras by speed and wraps at the chosen beat count', () => {
  const player = new VarisaiPractice();
  player.speed.set(4);
  player.position.set(17);
  expect(player.beat()).toBe(4);
  player.thala.set(2);
  expect(player.beat()).toBe(0);
});

it('covers all 26 scores in complete eight-slot lines', () => {
  const player = new VarisaiPractice();
  expect(player.exercises.map((item) => item.slots.length)).toEqual([
    16,
    ...Array(13).fill(32),
    32,
    80,
    ...Array(10).fill(160),
  ]);
  for (const [index, score] of player.exercises.entries()) {
    player.chooseExercise(index);
    expect(player.notes().every((note) => Number.isFinite(note))).toBe(true);
    expect(score.events.reduce((sum, event) => sum + event.length, 0)).toBe(score.slots.length);
    expect(player.visibleSlots().length).toBe(16);
  }
});

it('holds Sarali 10 and accents distinct paired strikes in Janta', () => {
  const player = new VarisaiPractice();
  player.chooseExercise(9);
  expect(
    player
      .current()
      .events.filter((event) => event.length === 4)
      .map((event) => event.start),
  ).toEqual([8, 12]);
  player.chooseExercise(14);
  expect(player.current().events.filter((event) => event.accent)).toHaveLength(16);
  player.chooseExercise(25);
  expect(player.current().slots.slice(-16).join('')).toBe('MMSSRRGGMMGGRRSS');
});

it('scales the chosen sustain at each speed', () => {
  const player = new VarisaiPractice();
  player.sustain.set(2);
  expect(player.interval()).toBe(2);
  player.speed.set(2);
  expect(player.interval()).toBe(1);
  player.speed.set(4);
  expect(player.interval()).toBe(0.5);
});
