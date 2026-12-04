const { body, param } = require('express-validator');

const text = (field) => body(field)
  .exists().withMessage(`${field} is required`)
  .bail()
  .isString().withMessage(`${field} must be text`)
  .bail();

const registerRules = [
  text('school_id').trim().matches(/^\d{4}-\d{4}$/).withMessage('school_id looks like 2026-0001'),
  text('full_name').trim().isLength({ min: 2, max: 100 }).withMessage('full_name must be 2 to 100 characters long'),
  text('email').trim().isEmail().withMessage('email must be a valid address').isLength({ max: 255 }),
  text('password')
    .isLength({ min: 8, max: 72 }).withMessage('password must be 8 to 72 characters long')
    .bail()
    .matches(/[A-Za-z]/).withMessage('password needs a letter')
    .matches(/\d/).withMessage('password needs a number'),
  // No rule for role: matchedData drops it, so a role in the body never reaches the service.
];

const loginRules = [text('school_id').trim(), text('password')];

const roleRules = [
  param('id').isInt({ min: 1 }).withMessage('id must be a positive whole number').toInt(),
  body('role').isIn(['PLAYER', 'HOST', 'ADMIN']).withMessage('role must be PLAYER, HOST or ADMIN'),
];

module.exports = { registerRules, loginRules, roleRules };