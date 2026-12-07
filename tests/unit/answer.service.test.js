// UNIT tests for the answer rules. The repositories and other services are replaced
// by fakes (jest.mock), so no database is used.
jest.mock('../../src/services/session.service', () => ({ findOrFail: jest.fn() }));
jest.mock('../../src/services/gameplay.service', () => ({ assertActive: jest.fn(), getCurrent: jest.fn() }));
jest.mock('../../src/repositories/player.repository', () => ({ findSeat: jest.fn() }));
jest.mock('../../src/repositories/answer.repository', () => ({ findAnswer: jest.fn(), record: jest.fn() }));

const sessionService = require('../../src/services/session.service');
const gameplayService = require('../../src/services/gameplay.service');
const playerRepository = require('../../src/repositories/player.repository');
const answerRepository = require('../../src/repositories/answer.repository');
const answerService = require('../../src/services/answer.service');

const user = { user_id: 5 };
const question = {
  question_id: 1, choice_a: 'one', choice_b: 'two', choice_c: null, choice_d: null, correct_choice: 'B', points: 10,
};

beforeEach(() => {
  jest.resetAllMocks();
  sessionService.findOrFail.mockResolvedValue({
    session_id: 1, status: 'active', question_set_id: 1, question_started_at: new Date(),
  });
  gameplayService.getCurrent.mockResolvedValue({ question });
});

test('an answer from a player who did not join is refused and nothing is saved', async () => {
  playerRepository.findSeat.mockResolvedValue(null);
  await expect(answerService.submit('123456', { question_id: 1, choice: 'B' }, user))
    .rejects.toMatchObject({ status: 403 });
  expect(answerRepository.record).not.toHaveBeenCalled();
});

test('answering the same question twice is refused with 409', async () => {
  playerRepository.findSeat.mockResolvedValue({ player_id: 9 });
  answerRepository.findAnswer.mockResolvedValue({ answer_id: 1 });
  await expect(answerService.submit('123456', { question_id: 1, choice: 'B' }, user))
    .rejects.toMatchObject({ status: 409, code: 'ALREADY_ANSWERED' });
  expect(answerRepository.record).not.toHaveBeenCalled();
});

test('a choice that has no text is refused with 400', async () => {
  playerRepository.findSeat.mockResolvedValue({ player_id: 9 });
  await expect(answerService.submit('123456', { question_id: 1, choice: 'C' }, user))
    .rejects.toMatchObject({ status: 400, code: 'CHOICE_NOT_AVAILABLE' });
  expect(answerRepository.record).not.toHaveBeenCalled();
});

test('a correct answer is saved once, with points scored by the server', async () => {
  playerRepository.findSeat.mockResolvedValue({ player_id: 9 });
  answerRepository.findAnswer.mockResolvedValue(null);
  answerRepository.record.mockResolvedValue(10);
  const result = await answerService.submit('123456', { question_id: 1, choice: 'B' }, user);
  expect(result.is_correct).toBe(true);
  expect(result.points_awarded).toBeGreaterThan(0);
  expect(answerRepository.record).toHaveBeenCalledTimes(1);
});