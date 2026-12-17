export function databaseUrl(env = process.env) {
  const url = env.DATABASE_URL;
  if (!url || url.includes('REPLACE_ME')) {
    throw new Error('Set DATABASE_URL to your PostgreSQL connection URL.');
  }
  return url;
}

export function readConfig(env = process.env) {
  const port = Number(env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }
  const timeZone = env.APP_TIMEZONE || 'Asia/Kolkata';
  try {
    new Intl.DateTimeFormat('en', { timeZone });
  } catch {
    throw new Error('APP_TIMEZONE must be a valid IANA timezone, such as Asia/Kolkata.');
  }

  const redisUrl = env.REDIS_URL || undefined;
  if (redisUrl) {
    let protocol;
    try {
      protocol = new URL(redisUrl).protocol;
    } catch {
      throw new Error('REDIS_URL must be a valid Redis connection URL.');
    }
    if (!['redis:', 'rediss:'].includes(protocol)) throw new Error('REDIS_URL must use redis:// or rediss://.');
  }
  return {
    port, timeZone, databaseUrl: databaseUrl(env), redisUrl, redisPrefix: env.REDIS_KEY_PREFIX || 'sweety',
    ...sessionConfig(env),
  };
}

export function sessionConfig(env) {
  const secret = env.SESSION_SECRET;
  if (!secret || secret.length < 32 || secret.startsWith('REPLACE_')) {
    throw new Error('Set SESSION_SECRET to at least 32 random characters.');
  }
  const trustProxy = Number(env.TRUST_PROXY || 0);
  if (!Number.isInteger(trustProxy) || trustProxy < 0) {
    throw new Error('TRUST_PROXY must be a non-negative integer.');
  }
  const cookieSecure = env.COOKIE_SECURE ?? String(env.NODE_ENV === 'production');
  if (!['true', 'false'].includes(cookieSecure)) {
    throw new Error('COOKIE_SECURE must be true or false.');
  }
  let clientOrigin;
  try {
    const url = new URL(env.CLIENT_ORIGIN || 'http://localhost:5173');
    if (!['http:', 'https:'].includes(url.protocol) || url.href !== url.origin + '/') {
      throw new Error('Expected an origin');
    }
    clientOrigin = url.origin;
  } catch {
    throw new Error('CLIENT_ORIGIN must be an HTTP or HTTPS origin without a path.');
  }
  return { sessionSecret: secret, trustProxy, cookieSecure: cookieSecure === 'true', clientOrigin };
}
