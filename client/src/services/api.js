export class ApiError extends Error {
  constructor(status, error) {
    super(error?.message || 'Unable to complete the request. Try again.');
    this.status = status;
    this.fields = error?.fields || {};
  }
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  const response = await fetch(`/api${path}`, {
    method, signal, credentials: 'same-origin',
    ...(body !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  if (response.status === 204) return null;
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) throw new ApiError(response.status, payload?.error);
  return payload.data;
}

export function reportRequest(type, date, signal) {
  return api(`/reports/${type}?${new URLSearchParams({ date })}`, { signal });
}
