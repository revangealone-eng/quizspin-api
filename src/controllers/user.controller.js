const { matchedData } = require('express-validator');
const userService = require('../services/user.service');

async function list(req, res, next) {
  try {
    res.status(200).json({ data: await userService.list() });
  } catch (error) {
    next(error);
  }
}

async function changeRole(req, res, next) {
  try {
    const { id, role } = matchedData(req);
    res.status(200).json({ user: await userService.changeRole(id, role, req.user) });
  } catch (error) {
    next(error);
  }
}

module.exports = { list, changeRole };