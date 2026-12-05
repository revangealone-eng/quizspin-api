const { body, param, query } = require('express-validator');

// Hub Contract rule 5: a join code is six digits and does not start with 0.
const codeParam = param('code')
  .matches(/^[1-9][0-9]{5}$/).withMessage('the join code must be six digits');

const createRules = [
  body('question_set_id')
    .exists().withMessage('question_set_id is required')
    .bail()
    .isInt({ min: 1 }).withMessage('question_set_id must be a positive whole number')
    .toInt(),
];

// PATCH sends exactly one thing: a new status, or the next question number.
const statusRules = [
  codeParam,
  body('status').optional()
    .isIn(['active', 'completed']).withMessage('status must be active or completed'),
  body('current_position').optional()
    .isInt({ min: 1 }).withMessage('current_position must be a positive whole number')
    .toInt(),
  body().custom((value) => {
    const sent = value || {};
    const hasStatus = sent.status !== undefined;
    const hasPosition = sent.current_position !== undefined;
    if (hasStatus === hasPosition) {
      throw new Error('send exactly one of: status, current_position');
    }
    return true;
  }),
];

const joinRules = [
  codeParam,
  body('nickname')                                   // nickname VARCHAR(24) NOT NULL
    .exists().withMessage('nickname is required')
    .bail()
    .isString().withMessage('nickname must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 24 }).withMessage('nickname must be 2 to 24 characters long'),
];

const leaderboardRules = [
  codeParam,
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be 1 to 50').toInt(),
];

module.exports = { codeParam, createRules, statusRules, joinRules, leaderboardRules };