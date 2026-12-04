const answerService = require('../services/answer.service');

async function submit(req, res, next) {
  try {
    const result = await answerService.submit(req.params.code, req.body, req.user);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = { submit };