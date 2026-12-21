export function createLimiter(limit, windowMs) {
  if (!Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(windowMs) || windowMs < 1) {
    throw new RangeError('Rate limit and window must be positive safe integers');
  }
  const windows = new Map();
  return (address, now = Date.now()) => {
    if (typeof address !== 'string' || !address.trim() || !Number.isSafeInteger(now) ||
        now < 0 || !Number.isSafeInteger(now + windowMs)) return false;
    const previous = windows.get(address);
    if (!previous || now >= previous.resetAt) {
      if (windows.size >= 4096) {
        for (const [key, entry] of windows) {
          if (now >= entry.resetAt) windows.delete(key);
        }
      }
      if (windows.size >= 4096 && !windows.has(address)) return false;
      windows.set(address, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (previous.count >= limit) return false;
    previous.count += 1;
    return true;
  };
}

