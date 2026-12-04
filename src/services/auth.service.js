// Accounts: register and login. The rules live here, not in the controller.
const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/user.repository');
const password = require('../security/password');
const token = require('../security/token');
const { unauthorized, conflict } = require('../errors/app-error');

// toJson: the only shape of an account that leaves the API. No hash, ever.
function toJson(user) {
  return {
    user_id: user.user_id,
    school_id: user.school_id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
  };
}

async function register(data) {
  if (await userRepository.findBySchoolId(data.school_id)) {
    throw conflict('SCHOOL_ID_TAKEN', 'An account with this school ID already exists.');
  }
  if (await userRepository.findByEmail(data.email)) {
    throw conflict('EMAIL_TAKEN', 'An account with this email already exists.');
  }

  // The role is ALWAYS PLAYER here.
  const user = await userRepository.create({
    school_id: data.school_id,
    full_name: data.full_name,
    email: data.email,
    role: 'PLAYER',
    password_hash: await password.hash(data.password),
  });
  return toJson(user);
}

async function login(data) {
  const user = await userRepository.findForLogin(data.school_id);
  // matches() also runs for a missing account, so both failures take the same time.
  const ok = await password.matches(data.password, user ? user.password_hash : null);

  // One message for "no such school ID" and "wrong password".
  if (!user || !ok) {
    throw unauthorized('School ID or password is wrong.', 'INVALID_CREDENTIALS');
  }

  const signed = token.issue(user);
  const { iat, exp } = jwt.decode(signed);
  return { token: signed, token_type: 'Bearer', expires_in: exp - iat, user: toJson(user) };
}

module.exports = { register, login, toJson };