// Rules for answering: the game is active, you joined it, the question is
// in this game's set, and each question is answered once.
const sessionService = require('./session.service');
const playerRepository = require('../repositories/player.repository');
const answerRepository = require('../repositories/answer.repository');
const { notFound, forbidden, conflict } = require('../errors/app-error');

const POINTS_PER_CORRECT_ANSWER = 10;

async function submit(code, body, user) {
  const session = await sessionService.findOrFail(code);
  if (session.status !== 'active') {
    throw conflict('SESSION_NOT_ACTIVE', `A ${session.status} game does not take answers.`);
  }

  const seat = await playerRepository.findSeat(session.session_id, user.user_id);
  if (!seat) throw forbidden('You have not joined this game.');

  const question = await answerRepository.findQuestion(body.question_id, session.question_set_id);
  if (!question) {
    throw notFound('QUESTION_NOT_FOUND', 'This question is not part of this game.');
  }

  if (await answerRepository.findAnswer(seat.player_id, question.question_id)) {
    throw conflict('ALREADY_ANSWERED', 'You already answered this question.');
  }

  const isCorrect = body.choice === question.correct_choice;
  const points = isCorrect ? POINTS_PER_CORRECT_ANSWER : 0;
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
    score,
  };
}

module.exports = { submit };