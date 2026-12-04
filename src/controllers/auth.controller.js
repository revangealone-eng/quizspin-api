const { matchedData } = require('express-validator');
const authService = require('../services/auth.service');
const { unauthorized } = require('../errors/app-error');

async function register(req, res, next) {
  try {
    const user = await authService.register(matchedData(req, { locations: ['body'] }));
    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    res.status(200).json(await authService.login(matchedData(req, { locations: ['body'] })));
  } catch (error) {
    next(error);
  }
}

// currentUser already checked the token and loaded req.account.
function me(req, res, next) {
  if (!req.account) return next(unauthorized());
  return res.status(200).json({ user: authService.toJson(req.account) });
}

module.exports = { register, login, me };