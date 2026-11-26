const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const User = require('../src/models/User');
const { bus } = require('../src/events');

let mongo;

async function connect() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}

async function clear() {
  await bus.flush();
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

async function close() {
  await bus.flush();
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (mongo) await mongo.stop();
}

const api = () => request(app);

async function createUserAndLogin({ role = 'user', email, name = 'Test Person' } = {}) {
  const password = 'Secret123';
  const userEmail = email || `${role}-${Date.now()}-${Math.random().toString(16).slice(2)}@test.com`;
  await User.create({ name, email: userEmail, password, role });

  const res = await api().post('/api/v1/auth/login').send({ email: userEmail, password });
  return { token: res.body.data.token, user: res.body.data.user };
}

const auth = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { connect, clear, close, api, createUserAndLogin, auth };
