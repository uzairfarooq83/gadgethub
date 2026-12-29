import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';

export const notFound = (req, res, next) => next(new AppError(`Route not found: ${req.originalUrl}`, 404));

// Safe error responses: never leak stack traces or internals in production.
export const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  let status = err.statusCode || 500;
  let message = err.isOperational ? err.message : 'Something went wrong. Please try again.';

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier supplied.';
  } else if (err.code === 11000) {
    status = 409;
    message = `Duplicate value for: ${Object.keys(err.keyValue || {}).join(', ')}`;
  } else if (err.name === 'MulterError') {
    status = 400;
    message = err.message;
  }

  if (!env.isProd && status === 500) console.error(err);
  res.status(status).json({ success: false, message, ...(env.isProd ? {} : { stack: err.stack }) });
};
