export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const isNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

export function parseId(rawId) {
  if (!/^\d+$/.test(rawId)) {
    throw new HttpError(400, `Invalid id "${rawId}": expected a positive integer`);
  }
  return Number(rawId);
}

export function validatePostBody(body, { partial = false } = {}) {
  const errors = [];
  const data = {};

  for (const field of ['author', 'content']) {
    const value = body?.[field];
    if (value === undefined) {
      if (!partial) errors.push(`${field} is required`);
      continue;
    }
    if (!isNonEmptyString(value)) {
      errors.push(`${field} must be a non-empty string`);
      continue;
    }
    data[field] = value.trim();
  }

  if (errors.length > 0) {
    throw new HttpError(400, 'Invalid request body', errors);
  }
  if (partial && Object.keys(data).length === 0) {
    throw new HttpError(400, 'No updatable fields provided', [
      'Provide at least one of: author, content',
    ]);
  }
  return data;
}
