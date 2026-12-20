import { AppError } from '../utils/AppError.js';

const problem = (res, status, title, detail, type = 'about:blank') =>
  res.status(status).type('application/problem+json').json({ type, title, status, detail });

// Postgres errors caused by bad client input, mapped to 400 instead of 500.
const PG_CLIENT_ERRORS = {
  '22P02': 'A value has the wrong format',          // invalid_text_representation
  '22003': 'A numeric value is out of range',       // numeric_value_out_of_range
  '22001': 'A text value is too long',              // string_data_right_truncation
  '23502': 'A required value is missing',           // not_null_violation
  '23503': 'A referenced record does not exist',    // foreign_key_violation
  '23514': 'A value is not allowed',                // check_violation
};

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    return problem(res, err.statusCode, err.title, err.detail, err.type);
  }

  // Body parser errors (malformed JSON, payload too large, unsupported type).
  if (err && err.type === 'entity.parse.failed') {
    return problem(res, 400, 'Invalid JSON', 'The request body is not valid JSON');
  }
  if (err && err.type === 'entity.too.large') {
    return problem(res, 413, 'Payload too large', 'The request body is too large');
  }

  if (err && PG_CLIENT_ERRORS[err.code]) {
    return problem(res, 400, 'Invalid input', PG_CLIENT_ERRORS[err.code]);
  }
  if (err && err.code === '23505') {
    return problem(res, 409, 'Conflict', 'A record with this value already exists');
  }

  console.error('Unhandled error:', err);
  return problem(res, 500, 'Internal server error', 'An unexpected error occurred');
}

export function notFoundHandler(req, res) {
  return problem(res, 404, 'Not found', `No route for ${req.method} ${req.originalUrl}`);
}
