const dns = require('dns');
const mongoose = require('mongoose');
const config = require('./env');
const logger = require('../utils/logger');

mongoose.set('strictQuery', true);

async function connectDB(uri = config.mongoUri) {
  // Some ISP DNS servers don't answer the SRV lookups that "mongodb+srv://" URIs need
  // (error: "querySrv ECONNREFUSED"). DNS_SERVERS lets Node use public resolvers instead.
  if (config.dnsServers.length) {
    dns.setServers(config.dnsServers);
    logger.info(`Using DNS servers: ${config.dnsServers.join(', ')}`);
  }

  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
  mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 10,
  });

  logger.info(`MongoDB connected (${mongoose.connection.name})`);
  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.connection.close();
}

module.exports = { connectDB, disconnectDB };
