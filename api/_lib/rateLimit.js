const { ApiError } = require('./errors');

/**
 * Fixed-window limiter, per IP and per server instance. It is a speed bump that
 * protects the GitHub and Groq quotas, not a hard security boundary.
 */
const rateLimit = ({ windowMs = 60_000, max }) => {
  const hits = new Map();

  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 5000) {
      for (const [ip, hit] of hits) if (now > hit.resetAt) hits.delete(ip);
    }
    let hit = hits.get(req.ip);
    if (!hit || now > hit.resetAt) {
      hit = { count: 0, resetAt: now + windowMs };
      hits.set(req.ip, hit);
    }
    hit.count += 1;
    if (hit.count > max) {
      const seconds = Math.ceil((hit.resetAt - now) / 1000);
      res.set('Retry-After', String(seconds));
      return next(
        new ApiError(429, 'too_many_requests', `Too many requests. Try again in ${seconds} seconds.`)
      );
    }
    next();
  };
};

module.exports = { rateLimit };
