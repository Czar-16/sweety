export class HttpError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function invalid(fields) {
  return new HttpError(400, 'VALIDATION_ERROR', Object.values(fields)[0], fields);
}

export function sendError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) {
    const { status, code, message, fields } = error;
    return res.status(status).json({ error: { code, message, ...(fields && { fields }) } });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Send valid JSON.' } });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: { code: 'BODY_TOO_LARGE', message: 'Request body is too large.' } });
  }
  console.error('Unexpected API error:', error.code || error.name);
  return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' } });
}
