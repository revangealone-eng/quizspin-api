const userRepository = require('../repositories/user.repository');
const { toJson } = require('./auth.service');
const { notFound, conflict } = require('../errors/app-error');

async function list() {
  const users = await userRepository.findAll();
  return users.map(toJson);
}

async function changeRole(id, role, admin) {
  const user = await userRepository.findById(id);
  if (!user) throw notFound('USER_NOT_FOUND', `No account has the id ${id}.`);
  if (user.user_id === admin.user_id) {
    throw conflict('CANNOT_CHANGE_OWN_ROLE', 'An admin cannot change their own role.');
  }
  return toJson(await userRepository.update(user, { role }));
}

module.exports = { list, changeRole };