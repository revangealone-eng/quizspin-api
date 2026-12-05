const { matchedData } = require('express-validator');
const gameplayService = require('../services/gameplay.service');
const { TIME_LIMIT_SECONDS } = require('../utils/scoring');

// The question WITHOUT its correct choice: players must never see it.
async function question(req, res) {
  const { code } = matchedData(req);
  const current = await gameplayService.currentQuestion(code);
  const q = current.question;
  res.status(200).json({
    position: current.session.current_position,
    total: current.total,
    time_limit_seconds: TIME_LIMIT_SECONDS,
    seconds_left: current.secondsLeft,
    question: {
      id: q.question_id,
      question_text: q.question_text,
      choices: { A: q.choice_a, B: q.choice_b, C: q.choice_c, D: q.choice_d },
      points: q.points,
    },
  });
}

async function leaderboard(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { limit = 10 } = matchedData(req, { locations: ['query'] });
  res.status(200).json({ data: await gameplayService.leaderboard(code, limit) });
}

module.exports = { question, leaderboard };