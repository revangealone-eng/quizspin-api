// Rules for answering, in this order: the game is active, you joined it, it is the
// current question, the choice exists, and you have not answered it yet.
// The SERVER measures the time and scores the answer.
const sessionService = require('./session.service');
const gameplayService = require('./gameplay.service');
const playerRepository = require('../repositories/player.repository');
const answerRepository = require('../repositories/answer.repository');
const { pointsFor } = require('../utils/scoring');
const { badRequest, forbidden, conflict } = require('../errors/app-error');

async function submit(code, body, user) {
  const session = await sessionService.findOrFail(code);
  gameplayService.assertActive(session);

  const seat = await playerRepository.findSeat(session.session_id, user.user_id);
  if (!seat) throw forbidden('You have not joined this game.');

  const { question } = await gameplayService.getCurrent(session);
  if (!question || Number(body.question_id) !== question.question_id) {
    throw conflict('NOT_CURRENT_QUESTION', 'This is not the current question.');
  }

  if (!question[`choice_${body.choice.toLowerCase()}`]) {
    throw badRequest('CHOICE_NOT_AVAILABLE', `This question has no choice ${body.choice}.`);
  }

  if (await answerRepository.findAnswer(seat.player_id, question.question_id)) {
    throw conflict('ALREADY_ANSWERED', 'You already answered this question.');
  }

  const elapsedMs = Date.now() - new Date(session.question_started_at).getTime();
  const isCorrect = body.choice === question.correct_choice;
  const points = pointsFor(question, isCorrect, elapsedMs);

  // Saves the answer and adds the points in one transaction.
  const score = await answerRepository.record({
    playerId: seat.player_id,
    questionId: question.question_id,
    choice: body.choice,
    isCorrect,
    points,
  });

  return {
    question_id: question.question_id,
    submitted_choice: body.choice,
    is_correct: isCorrect,
    points_awarded: points,
    elapsed_ms: elapsedMs,
    score,
  };
}

module.exports = { submit };