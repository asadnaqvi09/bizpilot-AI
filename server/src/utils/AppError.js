// Jaan-boojh kar phenkay gaye errors (status code ke saath). errorHandler inhe client ko dikhata hai.

export class AppError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    Error.captureStackTrace?.(this, AppError);
  }
}
