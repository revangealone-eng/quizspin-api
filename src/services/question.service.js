// Rules for the questions of a set: only the owner, never a set a game has used,
// and the correct choice must point to a choice that has text.
const questionSetService = require('./question-set.service');
const questionRepository = require('../repositories/question.repository');
const { badRequest, forbidden, notFound, conflict } = require('../errors/app-error');

async function ownedSet(setId, user) {
  const questionSet = await questionSetService.findOrFail(setId);
  if (!questionSetService.isOwner(questionSet, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  return questionSet;
}

// Rule: a set that a game already used is frozen, so finished games stay true.
async function assertNotFrozen(setId) {
  if ((await questionRepository.countGames(setId)) > 0) {
    throw conflict('QUESTION_SET_IN_USE', 'A game already used this question set, so its questions cannot change.');
  }
}

function assertCorrectChoiceHasText(question) {
  if (!question[`choice_${question.correct_choice.toLowerCase()}`]) {
    throw badRequest('CORRECT_CHOICE_EMPTY', `The correct choice ${question.correct_choice} has no text.`);
  }
}

async function list(setId, user) {
  await ownedSet(setId, user);
  return questionRepository.listBySet(setId);
}

async function create(setId, data, user) {
  await ownedSet(setId, user);
  await assertNotFrozen(setId);
  return questionRepository.create({ ...data, question_set_id: setId });
}

async function update(setId, questionId, changes, user) {
  await ownedSet(setId, user);
  await assertNotFrozen(setId);
  const question = await questionRepository.findInSet(setId, questionId);
  if (!question) throw notFound('QUESTION_NOT_FOUND', `No question ${questionId} in set ${setId}.`);

  assertCorrectChoiceHasText({ ...question.get({ plain: true }), ...changes });
  return questionRepository.update(question, changes);
}

async function remove(setId, questionId, user) {
  await ownedSet(setId, user);
  await assertNotFrozen(setId);
  const question = await questionRepository.findInSet(setId, questionId);
  if (!question) throw notFound('QUESTION_NOT_FOUND', `No question ${questionId} in set ${setId}.`);
  await questionRepository.remove(question);
}

module.exports = { list, create, update, remove };