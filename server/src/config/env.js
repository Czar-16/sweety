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

  return { port, timeZone, databaseUrl: databaseUrl(env) };
}
