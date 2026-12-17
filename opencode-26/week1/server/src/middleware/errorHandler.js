import mongoose from 'mongoose';

const errorHandler = (err, _req, res, _next) => {
  let status = Number(err.status || err.statusCode) || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'Internal server error';

  if (err instanceof mongoose.Error.ValidationError || err.name === 'ValidationError') {
    status = 400;
    code = 'VALIDATION_ERROR';
    message = 'Request validation failed';
  } else if (err instanceof mongoose.Error.CastError || err.name === 'CastError') {
    status = 400;
    code = 'INVALID_IDENTIFIER';
    message = 'A request value has an invalid format';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    code = 'INVALID_JSON';
    message = 'Request body contains invalid JSON';
  }

  const production = process.env.NODE_ENV === 'production';
  const payload = {
    success: false,
    error: {
      code,
      message: production && status >= 500 ? 'Internal server error' : message,
    },
  };

  if (!production && err.stack) payload.error.stack = err.stack;
  return res.status(status).json(payload);
};

export default errorHandler;
