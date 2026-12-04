const { matchedData } = require('express-validator');
const questionService = require('../services/question.service');

// What a client is allowed to see of a question. Only hosts reach these routes,
// so the correct choice is included.
function toJson(question) {
  return {
    id: question.question_id,
    question_set_id: question.question_set_id,
    question_text: question.question_text,
    choices: {
      A: question.choice_a,
      B: question.choice_b,
      C: question.choice_c,
      D: question.choice_d,
    },
    correct_choice: question.correct_choice,
    points: question.points,
  };
}

async function list(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const questions = await questionService.list(id, req.user);
  res.status(200).json({ data: questions.map(toJson) });
}

async function create(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  res.status(201).json(toJson(await questionService.create(id, data, req.user)));
}

async function update(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  res.status(200).json(toJson(await questionService.update(id, questionId, changes, req.user)));
}

async function remove(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  await questionService.remove(id, questionId, req.user);
  res.status(204).end();
}

module.exports = { toJson, list, create, update, remove };