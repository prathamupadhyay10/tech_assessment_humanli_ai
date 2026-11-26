const fs = require('fs');
const path = require('path');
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

// Built React app (frontend/dist). When it exists, the API serves it too, so the
// whole product is one deployment on one URL and the browser talks same-origin.
const CLIENT_DIR = path.resolve(__dirname, '..', '..', 'frontend', 'dist');
const serveClient = fs.existsSync(path.join(CLIENT_DIR, 'index.html'));

const app = express();

// Render / Railway / Nginx sit in front of the app. Without this, every
// request looks like it comes from the proxy and the rate limiter breaks.
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    contentSecurityPolicy: {
      // Forcing https breaks the built app when it's run locally over plain http.
      directives: { upgradeInsecureRequests: config.isProduction ? [] : null },
    },
  })
);

const CORS_OPTIONS = {
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600,
};

app.use(
  cors((req, callback) => {
    const origin = req.header('Origin');
    const sameOrigin = origin === `${req.protocol}://${req.get('host')}`;

    // No Origin header: Postman, curl, server-to-server. Same origin: our own React build.
    if (!origin || sameOrigin || config.corsOrigins.includes(origin)) {
      return callback(null, { ...CORS_OPTIONS, origin: true });
    }
    return callback(ApiError.forbidden(`Origin ${origin} is not allowed`));
  })
);

app.use(express.json({ limit: '20kb' }));
app.use(sanitize);

if (!config.isTest) {
  app.use(morgan(config.isProduction ? 'combined' : 'dev'));
}

app.use('/api', apiLimiter);
app.use('/api/v1', routes);

if (serveClient) {
  // Vite puts a content hash in asset file names, so they can be cached forever.
  app.use('/assets', express.static(path.join(CLIENT_DIR, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use(express.static(CLIENT_DIR, { index: false }));

  // Any other GET that isn't an API call is a React Router page (/tickets/123 etc.).
  app.get(/^\/(?!api(\/|$)).*/, (req, res) => {
    res.sendFile(path.join(CLIENT_DIR, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.json({ name: 'Helpdesk API', version: '1.0.0', health: '/api/v1/health' });
  });
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
