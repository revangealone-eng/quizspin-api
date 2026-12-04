// Answers: plain SQL, because there is no Answer model.
const { QueryTypes } = require('sequelize');
const { sequelize } = require('../models');

async function findQuestion(questionId, questionSetId) {
  const rows = await sequelize.query(
    'SELECT question_id, correct_choice FROM questions WHERE question_id = :questionId AND question_set_id = :questionSetId',
    { type: QueryTypes.SELECT, replacements: { questionId, questionSetId } }
  );
  return rows[0] || null;
}

async function findAnswer(playerId, questionId) {
  const rows = await sequelize.query(
    'SELECT answer_id FROM answers WHERE player_id = :playerId AND question_id = :questionId',
    { type: QueryTypes.SELECT, replacements: { playerId, questionId } }
  );
  return rows[0] || null;
}

// Saves the answer and adds the points to the player's score, all or nothing.
function record({ playerId, questionId, choice, isCorrect, points }) {
  return sequelize.transaction(async (transaction) => {
    await sequelize.query(
      `INSERT INTO answers (player_id, question_id, submitted_choice, is_correct, points_awarded, answered_at)
       VALUES (:playerId, :questionId, :choice, :isCorrect, :points, now())`,
      { type: QueryTypes.INSERT, replacements: { playerId, questionId, choice, isCorrect, points }, transaction }
    );
    const rows = await sequelize.query(
      'UPDATE players SET score = score + :points WHERE player_id = :playerId RETURNING score',
      { type: QueryTypes.SELECT, replacements: { playerId, points }, transaction }
    );
    return rows[0].score;
  });
}

module.exports = { findQuestion, findAnswer, record };