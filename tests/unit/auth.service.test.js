// UNIT tests for the account rules, with the repository and bcrypt replaced by fakes.
jest.mock('../../src/repositories/user.repository', () => ({
  findBySchoolId: jest.fn(), findByEmail: jest.fn(), findForLogin: jest.fn(), create: jest.fn(),
}));
jest.mock('../../src/security/password', () => ({ hash: jest.fn(), matches: jest.fn() }));

const userRepository = require('../../src/repositories/user.repository');
const password = require('../../src/security/password');
const authService = require('../../src/services/auth.service');

beforeEach(() => jest.resetAllMocks());

async function failureOf(promise) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('expected the call to fail');
}

test('a wrong password and an unknown school ID fail with the same error', async () => {
  userRepository.findForLogin.mockResolvedValueOnce({ password_hash: 'x' });
  password.matches.mockResolvedValueOnce(false);
  const wrongPassword = await failureOf(authService.login({ school_id: '2099-0001', password: 'nope' }));

  userRepository.findForLogin.mockResolvedValueOnce(null);
  password.matches.mockResolvedValueOnce(false);
  const unknownId = await failureOf(authService.login({ school_id: '0000-0000', password: 'nope' }));

  expect(wrongPassword.status).toBe(401);
  expect(wrongPassword.code).toBe('INVALID_CREDENTIALS');
  expect(unknownId.code).toBe(wrongPassword.code);
  expect(unknownId.message).toBe(wrongPassword.message);
});

test('login still compares a password when the account does not exist', async () => {
  userRepository.findForLogin.mockResolvedValue(null);
  password.matches.mockResolvedValue(false);
  await failureOf(authService.login({ school_id: '0000-0000', password: 'nope' }));
  expect(password.matches).toHaveBeenCalledWith('nope', null);
});

test('register always creates a PLAYER, even when ADMIN is asked', async () => {
  userRepository.findBySchoolId.mockResolvedValue(null);
  userRepository.findByEmail.mockResolvedValue(null);
  password.hash.mockResolvedValue('hashed');
  userRepository.create.mockResolvedValue({
    user_id: 1, school_id: '2026-0001', full_name: 'A', email: 'a@b.test', role: 'PLAYER',
  });
  await authService.register({
    school_id: '2026-0001', full_name: 'A', email: 'a@b.test', password: 'secret123', role: 'ADMIN',
  });
  expect(userRepository.create).toHaveBeenCalledWith(expect.objectContaining({ role: 'PLAYER' }));
});

test('a taken email is refused with 409', async () => {
  userRepository.findBySchoolId.mockResolvedValue(null);
  userRepository.findByEmail.mockResolvedValue({ user_id: 2 });
  const error = await failureOf(authService.register({
    school_id: '2026-0002', full_name: 'B', email: 'taken@b.test', password: 'secret123',
  }));
  expect(error.status).toBe(409);
  expect(error.code).toBe('EMAIL_TAKEN');
  expect(userRepository.create).not.toHaveBeenCalled();
});