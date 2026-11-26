const { connect, clear, close, api, auth } = require('./helpers');

beforeAll(connect);
afterEach(clear);
afterAll(close);

const validUser = { name: 'Riya Shah', email: 'riya@example.com', password: 'Password1' };

describe('POST /api/v1/auth/register', () => {
  it('creates a user and returns a token', async () => {
    const res = await api().post('/api/v1/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe(validUser.email);
    expect(res.body.data.user.role).toBe('user');
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('ignores a role sent by the client', async () => {
    const res = await api().post('/api/v1/auth/register').send({ ...validUser, role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('user');
  });

  it('rejects a duplicate email', async () => {
    await api().post('/api/v1/auth/register').send(validUser);
    const res = await api().post('/api/v1/auth/register').send(validUser);
    expect(res.status).toBe(409);
  });

  it('validates input', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });
});

describe('POST /api/v1/auth/login', () => {
  beforeEach(() => api().post('/api/v1/auth/register').send(validUser));

  it('logs in with correct credentials', async () => {
    const res = await api()
      .post('/api/v1/auth/login')
      .send({ email: validUser.email, password: validUser.password });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });

  it('returns 401 for a wrong password', async () => {
    const res = await api().post('/api/v1/auth/login').send({ email: validUser.email, password: 'Wrong1234' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('blocks NoSQL operator injection', async () => {
    const res = await api()
      .post('/api/v1/auth/login')
      .send({ email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/v1/auth/me', () => {
  it('requires a token', async () => {
    const res = await api().get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('rejects a tampered token', async () => {
    const res = await api().get('/api/v1/auth/me').set(auth('abc.def.ghi'));
    expect(res.status).toBe(401);
  });

  it('returns the current user', async () => {
    const reg = await api().post('/api/v1/auth/register').send(validUser);
    const res = await api().get('/api/v1/auth/me').set(auth(reg.body.data.token));
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(validUser.email);
  });
});
