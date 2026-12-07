// HTTP tests: accounts, login and the admin routes, on the TEST database.
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

// A new school ID and email every time, so tests never collide.
let counter = 0;
function newUser(extra = {}) {
  counter += 1;
  const n = String(Date.now()).slice(-7) + String(counter);
  return {
    school_id: `${n.slice(0, 4)}-${n.slice(4, 8)}`,
    full_name: 'Test User',
    email: `u${n}@quizspin.test`,
    password: 'secret123',
    ...extra,
  };
}

test('register answers 201, makes a PLAYER even when ADMIN is asked, and hides the hash', async () => {
  const res = await request(app).post('/api/v1/auth/register').send(newUser({ role: 'ADMIN' }));
  expect(res.status).toBe(201);
  expect(res.body.user.role).toBe('PLAYER');
  expect(JSON.stringify(res.body)).not.toContain('password');
});

test('registering a taken school ID answers 409', async () => {
  const body = newUser();
  await request(app).post('/api/v1/auth/register').send(body);
  const res = await request(app).post('/api/v1/auth/register').send({ ...body, email: `x${body.email}` });
  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('SCHOOL_ID_TAKEN');
});

test('a weak password answers 400', async () => {
  const res = await request(app).post('/api/v1/auth/register').send(newUser({ password: 'abc' }));
  expect(res.status).toBe(400);
});

test('a wrong password and an unknown school ID get the same 401', async () => {
  const wrong = await request(app).post('/api/v1/auth/login').send({ school_id: '2099-0001', password: 'not-it' });
  const unknown = await request(app).post('/api/v1/auth/login').send({ school_id: '0000-0000', password: 'not-it' });
  expect(wrong.status).toBe(401);
  expect(unknown.status).toBe(401);
  expect(unknown.body).toEqual(wrong.body);
  expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
});

test('login gives a token and /auth/me answers with the account', async () => {
  const auth = await bearer('2099-0001');
  const res = await request(app).get('/api/v1/auth/me').set('Authorization', auth);
  expect(res.status).toBe(200);
  expect(res.body.user.school_id).toBe('2099-0001');
  expect(res.body.user.role).toBe('HOST');
});

test('no token and a changed token both answer 401', async () => {
  const none = await request(app).get('/api/v1/auth/me');
  expect(none.status).toBe(401);
  const auth = await bearer('2099-0001');
  const changed = await request(app).get('/api/v1/auth/me').set('Authorization', `${auth}x`);
  expect(changed.status).toBe(401);
  expect(changed.body.error.code).toBe('INVALID_TOKEN');
});

test('a player gets 403 on /users and an admin gets 200', async () => {
  const player = await request(app).get('/api/v1/users').set('Authorization', await bearer('2099-0002'));
  expect(player.status).toBe(403);
  expect(player.body.error.code).toBe('FORBIDDEN');
  const admin = await request(app).get('/api/v1/users').set('Authorization', await bearer('2099-0008'));
  expect(admin.status).toBe(200);
  expect(admin.body.data.length).toBeGreaterThan(0);
});

test('an admin cannot change their own role', async () => {
  const auth = await bearer('2099-0008');
  const me = await request(app).get('/api/v1/auth/me').set('Authorization', auth);
  const res = await request(app).patch(`/api/v1/users/${me.body.user.user_id}/role`).set('Authorization', auth).send({ role: 'PLAYER' });
  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('CANNOT_CHANGE_OWN_ROLE');
});