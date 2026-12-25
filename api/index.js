const express = require('express');
const cors = require('cors');
const { createRouter } = require('./_lib/routes');

const createApp = () => {
  const app = express();
  app.disable('x-powered-by');
  // Behind one proxy hop on Vercel, so req.ip is the visitor's.
  app.set('trust proxy', 1);

  // The site calls its own API on the same origin, which needs no CORS headers
  // whatever the domain. This list is only for other sites that call the API.
  const allowedOrigins = [process.env.CLIENT_URL].filter(Boolean);
  app.use(
    cors({
      origin: (origin, callback) =>
        callback(null, process.env.NODE_ENV !== 'production' || allowedOrigins.includes(origin)),
      methods: ['GET', 'POST', 'OPTIONS'],
    })
  );
  app.use(express.json({ limit: '10kb' }));

  app.use('/api', createRouter());
  app.get('/health', (req, res) => res.json({ status: 'ok', service: 'GitGlance API' }));

  app.use((err, req, res, _next) => {
    // Express marks its own client errors (such as malformed JSON) with a 4xx status.
    const known = Boolean(err.code && err.extra);
    const status = known || (err.status >= 400 && err.status < 500) ? err.status : 500;
    if (status === 500) console.error(err.stack);
    res.set('Cache-Control', 'no-store');
    res.status(status).json({
      error: known ? err.message : status === 500 ? 'Something went wrong on our side.' : 'That request could not be read.',
      code: known ? err.code : status === 500 ? 'internal' : 'bad_request',
      ...(known ? err.extra : {}),
    });
  });
  return app;
};

module.exports = createApp();
module.exports.createApp = createApp;
