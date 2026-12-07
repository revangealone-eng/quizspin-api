// HTTP tests: one whole game, in order, on the TEST database.
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

let host;
let player;
let stranger;
let code;
let questionId;

beforeAll(async () => {
  host = await bearer('2099-0001');
  player = await bearer('2099-0002');
  stranger = await bearer('2099-0003');
});

test('a host starts a game with a six-digit code, a player cannot', async () => {
  const denied = await request(app).post('/api/v1/sessions').set('Authorization', player).send({ question_set_id: 1 });
  expect(denied.status).toBe(403);
  const res = await request(app).post('/api/v1/sessions').set('Authorization', host).send({ question_set_id: 1 });
  expect(res.status).toBe(201);
  expect(res.body.code).toMatch(/^[1-9][0-9]{5}$/);
  code = res.body.code;
});

test('a player joins (201) and joining again returns the same seat (200)', async () => {
  const first = await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', player).send({ nickname: 'Tester1' });
  expect(first.status).toBe(201);
  const again = await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', player).send({ nickname: 'Tester1' });
  expect(again.status).toBe(200);
  expect(again.body.player_id).toBe(first.body.player_id);
});

test('nobody can answer before the host starts the game (409)', async () => {
  const res = await request(app).post(`/api/v1/sessions/${code}/answers`).set('Authorization', player).send({ question_id: 1, choice: 'B' });
  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('SESSION_NOT_ACTIVE');
});

test('the host starts the game and the first question never shows the correct choice', async () => {
  const started = await request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', host).send({ status: 'active' });
  expect(started.status).toBe(200);
  expect(started.body.current_position).toBe(1);
  const res = await request(app).get(`/api/v1/sessions/${code}/question`).set('Authorization', player);
  expect(res.status).toBe(200);
  expect(JSON.stringify(res.body)).not.toContain('correct_choice');
  questionId = res.body.question.id;
});

test('a correct answer is scored by the server', async () => {
  const res = await request(app).post(`/api/v1/sessions/${code}/answers`).set('Authorization', player).send({ question_id: questionId, choice: 'B' });
  expect(res.status).toBe(201);
  expect(res.body.is_correct).toBe(true);
  expect(res.body.points_awarded).toBeGreaterThan(0);
});

test('answering twice answers 409, and a player who did not join answers 403', async () => {
  const twice = await request(app).post(`/api/v1/sessions/${code}/answers`).set('Authorization', player).send({ question_id: questionId, choice: 'B' });
  expect(twice.status).toBe(409);
  expect(twice.body.error.code).toBe('ALREADY_ANSWERED');
  const outsider = await request(app).post(`/api/v1/sessions/${code}/answers`).set('Authorization', stranger).send({ question_id: questionId, choice: 'B' });
  expect(outsider.status).toBe(403);
});

test('skipping a question answers 409 NOT_NEXT_QUESTION', async () => {
  const res = await request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', host).send({ current_position: 3 });
  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('NOT_NEXT_QUESTION');
});

test('the leaderboard puts rank 1 first', async () => {
  const res = await request(app).get(`/api/v1/sessions/${code}/leaderboard?limit=10`);
  expect(res.status).toBe(200);
  expect(res.body.data[0].rank).toBe(1);
});

test('the host ends the game, and then no more answers are taken', async () => {
  const ended = await request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', host).send({ status: 'completed' });
  expect(ended.status).toBe(200);
  const late = await request(app).post(`/api/v1/sessions/${code}/answers`).set('Authorization', player).send({ question_id: questionId, choice: 'B' });
  expect(late.status).toBe(409);
});