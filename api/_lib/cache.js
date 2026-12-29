/**
 * Small in-memory cache. It stores promises, so simultaneous requests for the
 * same repo share one round of GitHub calls. Failures are never kept.
 */
const createCache = ({ ttlMs, max = 200 }) => {
  const entries = new Map();

  const get = (key, load, { maxAgeMs = ttlMs } = {}) => {
    const hit = entries.get(key);
    if (hit && Date.now() - hit.at < Math.min(maxAgeMs, ttlMs)) return hit.promise;

    const entry = { at: Date.now(), promise: Promise.resolve().then(load) };
    entries.delete(key);
    entries.set(key, entry);
    if (entries.size > max) entries.delete(entries.keys().next().value);
    entry.promise.catch(() => {
      if (entries.get(key) === entry) entries.delete(key);
    });
    return entry.promise;
  };

  return { get, clear: () => entries.clear() };
};

module.exports = { createCache };
