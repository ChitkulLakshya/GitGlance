const { ApiError } = require('./errors');

/**
 * Fixed-window limiter, per IP and per server instance. It is a speed bump that
 * protects the GitHub and Groq quotas, not a hard security boundary.
 */
const rateLimit = ({ windowMs = 60_000, max }) => {
  const hits = new Map();

  /** Count one request. Returns the seconds to wait when over the limit, else 0. */
  const take = (ip) => {
    const now = Date.now();
    if (hits.size > 5000) {
      for (const [old, entry] of hits) if (now > entry.resetAt) hits.delete(old);
    }
    let hit = hits.get(ip);
    if (!hit || now > hit.resetAt) {
      hit = { count: 0, resetAt: now + windowMs };
      hits.set(ip, hit);
    }
    hit.count += 1;
    return hit.count > max ? Math.ceil((hit.resetAt - now) / 1000) : 0;
  };
  const tooMany = (seconds) =>
    new ApiError(429, 'too_many_requests', `Too many requests. Try again in ${seconds} seconds.`);

  const middleware = (req, res, next) => {
    const seconds = take(req.ip);
    if (!seconds) return next();
    res.set('Retry-After', String(seconds));
    next(tooMany(seconds));
  };
  /** For work that is only sometimes expensive: throws instead of answering. */
  middleware.check = (ip) => {
    const seconds = take(ip);
    if (seconds) throw tooMany(seconds);
  };
  return middleware;
};

module.exports = { rateLimit };
