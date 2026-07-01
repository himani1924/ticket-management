class AppError extends Error {
  constructor(message, statusCode, details = []) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404);
  }
}

class ValidationError extends AppError {
  constructor(message = 'Validation failed', details = []) {
    super(message, 400, details);
  }
}

class InvalidTransitionError extends AppError {
  constructor(message = 'Invalid status transition') {
    super(message, 422);
  }
}

module.exports = {
  AppError,
  NotFoundError,
  ValidationError,
  InvalidTransitionError,
};
