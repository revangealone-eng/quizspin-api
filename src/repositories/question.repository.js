const { Question, GameSession } = require('../models');

function listBySet(setId) {
  return Question.findAll({ where: { question_set_id: setId }, order: [['question_id', 'ASC']] });
}

function findInSet(setId, questionId) {
  return Question.findOne({ where: { question_set_id: setId, question_id: questionId } });
}

// How many games were started with this set.
function countGames(setId) {
  return GameSession.count({ where: { question_set_id: setId } });
}

function create(data) {
  return Question.create(data);
}

function update(question, changes) {
  return question.update(changes);
}

function remove(question) {
  return question.destroy();
}

module.exports = { listBySet, findInSet, countGames, create, update, remove };