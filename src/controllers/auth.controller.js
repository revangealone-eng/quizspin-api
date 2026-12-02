// Thin layer: read the request, call the service, send the answer.
const authService = require('../services/auth.service');
const { unauthorized } = require('../errors/app-error');

async function register(req, res, next) {
  try {
    const user = await authService.register(req.body);
    res.status(201).json(user);
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

// currentUser already checked the token and loaded req.account.
function me(req, res, next) {
  if (!req.account) return next(unauthorized());
  return res.status(200).json(authService.publicUser(req.account));
}

module.exports = { register, login, me };