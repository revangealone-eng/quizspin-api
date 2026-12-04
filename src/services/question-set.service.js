const fs = require('fs/promises');
const path = require('path');
const questionSetRepository = require('../repositories/question-set.repository');
const { notFound, forbidden } = require('../errors/app-error');

const COVERS = path.join(__dirname, '..', '..', 'uploads', 'covers');

async function findOrFail(id, withQuestions = false) {
  const questionSet = withQuestions
    ? await questionSetRepository.findByIdWithQuestions(id)
    : await questionSetRepository.findById(id);
  if (!questionSet) throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${id}.`);
  return questionSet;
}

function isOwner(questionSet, user) {
  return questionSet.host_id === user.user_id;
}

// Rule: a host sees only their own question sets.
function list(user, options) {
  return questionSetRepository.findPageByHost(user.user_id, options);
}

// Rule: a question set can be read only by the host who owns it.
async function get(id, user, withQuestions = false) {
  const questionSet = await findOrFail(id, withQuestions);
  if (!isOwner(questionSet, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  return questionSet;
}

// Rule: the owner is the caller. A client can never choose host_id.
function create(data, user) {
  return questionSetRepository.create({ ...data, host_id: user.user_id });
}

// Rule: only the owner may change a question set.
async function update(id, changes, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  return questionSetRepository.update(questionSet, changes);
}

// Rule: only the owner may delete a question set.
async function remove(id, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  await questionSetRepository.remove(questionSet);
}

async function deleteFile(name) {
  if (name) await fs.unlink(path.join(COVERS, name)).catch(() => {});
}

// Rule: only the owner may set the cover. multer already saved the file before
// this runs, so when the request is refused we delete that file again.
async function uploadCover(id, file, user) {
  let questionSet;
  try {
    questionSet = await findOrFail(id);
    if (!isOwner(questionSet, user)) {
      throw forbidden('This question set belongs to another host.');
    }
  } catch (error) {
    await deleteFile(file.filename);
    throw error;
  }
  const oldCover = questionSet.cover;
  const saved = await questionSetRepository.update(questionSet, { cover: file.filename });
  await deleteFile(oldCover);   // one cover per set: the old picture goes away
  return saved;
}

module.exports = { findOrFail, isOwner, list, get, create, update, remove, uploadCover }; 