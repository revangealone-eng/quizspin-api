// What players see while a game runs: the current question and the leaderboard.
const sessionService = require('./session.service');
const questionRepository = require('../repositories/question.repository');
const playerRepository = require('../repositories/player.repository');
const { TIME_LIMIT_MS } = require('../utils/scoring');
const { conflict } = require('../errors/app-error');

function assertActive(session) {
  if (session.status !== 'active') {
    throw conflict('SESSION_NOT_ACTIVE', `A ${session.status} game has no current question.`);
  }
}

// The question the game is on right now (the server keeps the position).
async function getCurrent(session) {
  const question = await questionRepository.findByPosition(session.question_set_id, session.current_position);
  const total = await questionRepository.countBySet(session.question_set_id);
  return { question, total };
}

async function currentQuestion(code) {
  const session = await sessionService.findOrFail(code);
  assertActive(session);
  const { question, total } = await getCurrent(session);
  const elapsedMs = Date.now() - new Date(session.question_started_at).getTime();
  const secondsLeft = Math.max(0, Math.ceil((TIME_LIMIT_MS - elapsedMs) / 1000));
  return { session, question, total, secondsLeft };
}

// Ties share a rank: 1, 2, 2, 4.
async function leaderboard(code, limit) {
  const session = await sessionService.findOrFail(code);
  const players = await playerRepository.listBySession(session.session_id); // best score first
  let rank = 0;
  const ranked = players.map((player, index) => {
    if (index === 0 || player.score !== players[index - 1].score) rank = index + 1;
    return { rank, nickname: player.nickname, score: player.score };
  });
  return ranked.slice(0, limit);
}

module.exports = { assertActive, getCurrent, currentQuestion, leaderboard };