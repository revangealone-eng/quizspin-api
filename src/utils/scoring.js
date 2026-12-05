// The server decides time and score. A client can edit anything it sends.
// points = round(base x (1 - elapsed / (2 x limit))). Wrong or late answers score 0.
// Example: base 1000, limit 20 s, correct at 10 s -> 750.
const TIME_LIMIT_SECONDS = 20;
const TIME_LIMIT_MS = TIME_LIMIT_SECONDS * 1000;

function pointsFor(question, isCorrect, elapsedMs, limitMs = TIME_LIMIT_MS) {
  if (!isCorrect) return 0;
  const elapsed = Math.max(0, elapsedMs);
  if (elapsed > limitMs) return 0;
  return Math.round(question.points * (1 - elapsed / (2 * limitMs)));
}

module.exports = { TIME_LIMIT_SECONDS, TIME_LIMIT_MS, pointsFor };