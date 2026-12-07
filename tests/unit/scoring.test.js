// UNIT tests for pointsFor: a pure function, so no database and no fakes.
const { pointsFor, TIME_LIMIT_MS } = require('../../src/utils/scoring');

const question = { points: 1000 };

test('a correct answer at 0 ms earns the full points', () => {
  expect(pointsFor(question, true, 0)).toBe(1000);
});

test('a correct answer halfway through the limit earns 750', () => {
  expect(pointsFor(question, true, TIME_LIMIT_MS / 2)).toBe(750);
});

test('a correct answer exactly at the limit earns half', () => {
  expect(pointsFor(question, true, TIME_LIMIT_MS)).toBe(500);
});

test('a correct answer 1 ms late earns 0', () => {
  expect(pointsFor(question, true, TIME_LIMIT_MS + 1)).toBe(0);
});

test('a wrong answer earns 0 even when it is instant', () => {
  expect(pointsFor(question, false, 0)).toBe(0);
});

test('a negative time is treated as 0 ms', () => {
  expect(pointsFor(question, true, -50)).toBe(1000);
});