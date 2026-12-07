// HTTP tests: question sets (paging, search, sort) and the questions inside them.
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

let host;
let player;
let otherHost;
let setId;

const question = {
  question_text: 'Which section holds the newspapers?',
  choice_a: 'Periodicals', choice_b: 'Fiction', choice_c: 'Reference', choice_d: 'Children',
  correct_choice: 'A', points: 10,
};

beforeAll(async () => {
  host = await bearer('2099-0001');
  player = await bearer('2099-0002');
  otherHost = await bearer('2099-0007');
  const res = await request(app).post('/api/v1/question-sets').set('Authorization', host).send({ title: 'Jest test set' });
  setId = res.body.id;
});

test('a player cannot list question sets (403) and nobody gets 401', async () => {
  const forbidden = await request(app).get('/api/v1/question-sets').set('Authorization', player);
  expect(forbidden.status).toBe(403);
  expect(forbidden.body.error.code).toBe('FORBIDDEN');
  const nobody = await request(app).get('/api/v1/question-sets');
  expect(nobody.status).toBe(401);
});

test('creating a set with a bad title answers 400', async () => {
  const res = await request(app).post('/api/v1/question-sets').set('Authorization', host).send({ title: 5 });
  expect(res.status).toBe(400);
});

test('a list answers in the { data, meta } envelope', async () => {
  const res = await request(app).get('/api/v1/question-sets?page=1&limit=2').set('Authorization', host);
  expect(res.status).toBe(200);
  expect(res.body.meta).toMatchObject({ page: 1, limit: 2 });
  expect(Array.isArray(res.body.data)).toBe(true);
});

test('a search with no match is still 200 with an empty list', async () => {
  const res = await request(app).get('/api/v1/question-sets?q=zzzzqq').set('Authorization', host);
  expect(res.status).toBe(200);
  expect(res.body.data).toEqual([]);
});

test('sorting by a column that is not allowed answers 400', async () => {
  const res = await request(app).get('/api/v1/question-sets?sort=password_hash').set('Authorization', host);
  expect(res.status).toBe(400);
});

test('a set that does not exist answers 404', async () => {
  const res = await request(app).get('/api/v1/question-sets/99999').set('Authorization', host);
  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe('QUESTION_SET_NOT_FOUND');
});

test('a host creates a question and it shows up with ?include=questions', async () => {
  const created = await request(app).post(`/api/v1/question-sets/${setId}/questions`).set('Authorization', host).send(question);
  expect(created.status).toBe(201);
  const read = await request(app).get(`/api/v1/question-sets/${setId}?include=questions`).set('Authorization', host);
  expect(read.status).toBe(200);
  expect(read.body.questions.length).toBe(1);
});

test('two correct choices answer 400', async () => {
  const res = await request(app).post(`/api/v1/question-sets/${setId}/questions`).set('Authorization', host)
    .send({ ...question, correct_choice: 'AB' });
  expect(res.status).toBe(400);
});

test('a correct choice with no text answers 400', async () => {
  const res = await request(app).post(`/api/v1/question-sets/${setId}/questions`).set('Authorization', host)
    .send({ question_text: 'Only two choices here', choice_a: 'Yes', choice_b: 'No', correct_choice: 'C' });
  expect(res.status).toBe(400);
});

test('another host cannot add a question (403)', async () => {
  const res = await request(app).post(`/api/v1/question-sets/${setId}/questions`).set('Authorization', otherHost).send(question);
  expect(res.status).toBe(403);
});

test('a set that a game already used is frozen (409)', async () => {
  const res = await request(app).post('/api/v1/question-sets/1/questions').set('Authorization', host).send(question);
  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('QUESTION_SET_IN_USE');
});