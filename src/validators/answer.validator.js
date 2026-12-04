const { body } = require('express-validator');
const { codeParam } = require('./session.validator');

const answerRules = [
  codeParam,
  body('question_id')
    .exists().withMessage('question_id is required')
    .bail()
    .isInt({ min: 1 }).withMessage('question_id must be a positive whole number')
    .toInt(),
  body('choice')
    .isIn(['A', 'B', 'C', 'D']).withMessage('choice must be A, B, C or D'),
];

module.exports = { answerRules };