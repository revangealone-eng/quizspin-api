// Accounts: register and login. The rules live here, not in the controller.
const userRepository = require('../repositories/user.repository');
const password = require('../security/password');
const token = require('../security/token');
const { badRequest, unauthorized, conflict } = require('../errors/app-error');

// Never send the password hash back.
function publicUser(user) {
  return {
    user_id: user.user_id,
    school_id: user.school_id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
  };
}

function requireText(value, name) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw badRequest('VALIDATION_ERROR', `${name} is required.`);
  }
  return value.trim();
}

async function register(body = {}) {
  const schoolId = requireText(body.school_id, 'school_id');
  const fullName = requireText(body.full_name, 'full_name');
  const email = requireText(body.email, 'email');
  if (typeof body.password !== 'string' || body.password.length < 8) {
    throw badRequest('VALIDATION_ERROR', 'password must be at least 8 characters.');
  }

  if (await userRepository.findBySchoolId(schoolId)) {
    throw conflict('SCHOOL_ID_TAKEN', 'An account with this school ID already exists.');
  }

  // The role is ALWAYS PLAYER here, even if the body asks for ADMIN.
  const user = await userRepository.create({
    school_id: schoolId,
    full_name: fullName,
    email,
    role: 'PLAYER',
    password_hash: await password.hash(body.password),
  });
  return publicUser(user);
}

async function login(body = {}) {
  const schoolId = typeof body.school_id === 'string' ? body.school_id.trim() : '';
  const plain = typeof body.password === 'string' ? body.password : '';

  const user = schoolId ? await userRepository.findForLogin(schoolId) : null;
  // matches() also runs for a missing account, so both cases take the same time.
  const ok = await password.matches(plain, user ? user.password_hash : null);

  // One message for "no such school ID" and "wrong password".
  if (!user || !ok) {
    throw unauthorized('School ID or password is wrong.', 'INVALID_CREDENTIALS');
  }
  return { token: token.issue(user), user: publicUser(user) };
}

module.exports = { register, login, publicUser };   