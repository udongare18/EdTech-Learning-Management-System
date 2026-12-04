import AppError from '../utils/AppError.js';

export function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

export function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'An unexpected server error occurred.';

  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    statusCode = 400;
    message = 'Request body contains invalid JSON.';
  } else if (error.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(error.errors).map(item => item.message).join(', ');
  } else if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with these details already exists.';
  } else if (error.name === 'CastError') {
    statusCode = 404;
    message = 'The requested resource was not found.';
  }

  if (statusCode >= 500) console.error(error);
  res.status(statusCode).json({ message });
}
