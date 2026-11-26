const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');

const config = require('./config/env');
const routes = require('./routes');
const sanitize = require('./middlewares/sanitize');
const { apiLimiter } = require('./middlewares/rateLimiter');
const { errorHandler, notFound } = require('./middlewares/errorHandler');
const { registerListeners } = require('./events');
const ApiError = require('./utils/ApiError');

registerListeners();

const app = express();

// Render / Railway / Nginx sit in front of the app. Without this, every
// request looks like it comes from the proxy and the rate limiter breaks.
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Requests without an Origin header (Postman, curl, server-to-server) are allowed.
      if (!origin || config.corsOrigins.includes(origin)) return callback(null, true);
      return callback(ApiError.forbidden(`Origin ${origin} is not allowed`));
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  })
);

app.use(express.json({ limit: '20kb' }));
app.use(sanitize);

if (!config.isTest) {
  app.use(morgan(config.isProduction ? 'combined' : 'dev'));
}

app.get('/', (req, res) => {
  res.json({
    name: 'Helpdesk API',
    version: '1.0.0',
    health: '/api/v1/health',
  });
});

app.use('/api', apiLimiter);
app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
