const sessionRepository = require('../repositories/session.repository');
const questionSetRepository = require('../repositories/question-set.repository');
const questionRepository = require('../repositories/question.repository');
const { constraintOf } = require('../errors/db-errors');
const { notFound, forbidden, conflict } = require('../errors/app-error');

// Hub Contract rule 5: six digits. 100000 to 999999 never starts with 0.
function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// Rule: which status may follow which.
const NEXT_STATUS = {
  waiting: ['active', 'completed'],
  active: ['completed'],
  completed: [],
};

async function findOrFail(code) {
  const session = await sessionRepository.findByCode(code);
  if (!session) throw notFound('SESSION_NOT_FOUND', `No game has the code ${code}.`);
  return session;
}

// Rule: the host of a game is the host who owns its question set.
async function hostIdOf(session) {
  const questionSet = await questionSetRepository.findById(session.question_set_id);
  return questionSet.host_id;
}

// Rule: only the owner of a question set may start a game with it. The server makes the code.
async function create(questionSetId, user) {
  const questionSet = await questionSetRepository.findById(questionSetId);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${questionSetId}.`);
  }
  if (questionSet.host_id !== user.user_id) {
    throw forbidden('This question set belongs to another host.');
  }

  // A code can already be in use. The UNIQUE rule on join_code tells us, and we try again.
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      return await sessionRepository.create({
        question_set_id: questionSet.question_set_id,
        join_code: randomCode(),
        status: 'waiting',
      });
    } catch (error) {
      if (constraintOf(error) !== 'game_sessions_join_code_key') throw error;
    }
  }
  throw new Error('Could not find a free join code after 5 attempts.');
}

function get(code) {
  return findOrFail(code);
}

// Rule: only the next question may follow, and never after the last one.
async function moveToQuestion(session, position) {
  if (session.status !== 'active') {
    throw conflict('SESSION_NOT_ACTIVE', `A ${session.status} game has no current question.`);
  }
  const total = await questionRepository.countBySet(session.question_set_id);
  if (session.current_position >= total) {
    throw conflict('NO_MORE_QUESTIONS', 'This was the last question. Close the game.');
  }
  if (position !== session.current_position + 1) {
    throw conflict('NOT_NEXT_QUESTION', `The next question is number ${session.current_position + 1}.`);
  }
  return sessionRepository.update(session, { current_position: position, question_started_at: new Date() });
}

// Rule: only the host of that game may change it, and only to an allowed next step.
async function changeStatus(code, changes, user) {
  const session = await findOrFail(code);
  const hostId = await hostIdOf(session);
  if (hostId !== user.user_id) {
    throw forbidden('This game belongs to another host.');
  }

  if (changes.current_position !== undefined) {
    return moveToQuestion(session, changes.current_position);
  }

  const { status } = changes;
  if (!NEXT_STATUS[session.status].includes(status)) {
    throw conflict('INVALID_STATUS_CHANGE', `A ${session.status} game cannot become ${status}.`);
  }

  const update = { status };
  if (status === 'active') {
    if ((await questionRepository.countBySet(session.question_set_id)) === 0) {
      throw conflict('NO_QUESTIONS', 'This question set has no questions yet.');
    }
    const now = new Date();
    update.started_at = now;
    update.current_position = 1;
    update.question_started_at = now;
  }
  if (status === 'completed') update.ended_at = new Date();
  return sessionRepository.update(session, update);
}

module.exports = { findOrFail, create, get, changeStatus };