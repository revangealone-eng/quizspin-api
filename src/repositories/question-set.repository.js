const { Op } = require('sequelize');
const { QuestionSet, Question } = require('../models');
const { toOffset } = require('../utils/paginate');

// One page of one host's sets. "sort" was checked against an allow-list by the
// validator, so it is safe to use as a column name. "q" is bound, never glued in.
function findPageByHost(hostId, { page, limit, sort, order, q }) {
  const where = { host_id: hostId };
  if (q) where.title = { [Op.iLike]: `%${q.replace(/[%_\\]/g, '\\$&')}%` };

  return QuestionSet.findAndCountAll({
    where,
    order: [[sort, order.toUpperCase()], ['question_set_id', 'ASC']],
    ...toOffset({ page, limit }),
  });
}

function findById(id) {
  return QuestionSet.findByPk(id); // a row, or null
}

// One query loads the set and all its questions (no N+1).
function findByIdWithQuestions(id) {
  return QuestionSet.findByPk(id, {
    include: [{ model: Question, as: 'questions' }],
    order: [[{ model: Question, as: 'questions' }, 'question_id', 'ASC']],
  });
}

function create(data) {
  return QuestionSet.create(data);
}

function update(questionSet, changes) {
  return questionSet.update(changes);
}

function remove(questionSet) {
  return questionSet.destroy();
}

module.exports = { findPageByHost, findById, findByIdWithQuestions, create, update, remove };