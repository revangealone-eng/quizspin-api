const { body, param } = require('express-validator');

const idParam = param('id')
  .isInt({ min: 1 }).withMessage('id must be a positive whole number')
  .toInt();

const questionIdParam = param('questionId')
  .isInt({ min: 1 }).withMessage('questionId must be a positive whole number')
  .toInt();

const text = (field, min, max) => body(field)
  .exists().withMessage(`${field} is required`)
  .bail()
  .isString().withMessage(`${field} must be text`)
  .bail()
  .trim()
  .isLength({ min, max }).withMessage(`${field} must be ${min} to ${max} characters long`);

const optionalChoice = (field) => body(field)
  .optional({ values: 'null' })
  .isString().withMessage(`${field} must be text`)
  .bail()
  .trim()
  .isLength({ min: 1, max: 255 }).withMessage(`${field} must be 1 to 255 characters long`);

const points = () => body('points')
  .optional()
  .isInt({ min: 1, max: 100 }).withMessage('points must be a whole number from 1 to 100')
  .toInt();

const correctChoice = () => body('correct_choice')
  .exists().withMessage('correct_choice is required')
  .bail()
  .isIn(['A', 'B', 'C', 'D']).withMessage('correct_choice must be exactly one of A, B, C, D')
  .bail()
  .custom((value, { req }) => {
    if (!req.body[`choice_${value.toLowerCase()}`]) {
      throw new Error(`the correct choice ${value} has no text`);
    }
    return true;
  });

const createRules = [
  idParam,
  text('question_text', 3, 500),
  text('choice_a', 1, 255),
  text('choice_b', 1, 255),
  optionalChoice('choice_c'),
  optionalChoice('choice_d'),
  correctChoice(),
  points(),
];

const FIELDS = ['question_text', 'choice_a', 'choice_b', 'choice_c', 'choice_d', 'correct_choice', 'points'];

// PATCH changes only what is sent, but not nothing. The service checks that the
// correct choice still has text after the change.
const updateRules = [
  idParam,
  questionIdParam,
  text('question_text', 3, 500).optional(),
  text('choice_a', 1, 255).optional(),
  text('choice_b', 1, 255).optional(),
  optionalChoice('choice_c'),
  optionalChoice('choice_d'),
  body('correct_choice').optional()
    .isIn(['A', 'B', 'C', 'D']).withMessage('correct_choice must be exactly one of A, B, C, D'),
  points(),
  body().custom((value) => {
    if (!Object.keys(value || {}).some((key) => FIELDS.includes(key))) {
      throw new Error(`send at least one of: ${FIELDS.join(', ')}`);
    }
    return true;
  }),
];

const listRules = [idParam];
const deleteRules = [idParam, questionIdParam];

module.exports = { createRules, updateRules, listRules, deleteRules };