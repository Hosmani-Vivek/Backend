const AppError = require('../Utils/appError');

const handleCastErrorDB = (err) => {
  const message = `Invalid ${err.path}: ${err.value}`;
  //console.log('Comming');
  return new AppError(message, 400);
};

const handleDupErrorDB = (err) => {
  const message = `Duplicate key : ${err.keyValue.name}, Please try other tour name 😊`;
  return new AppError(message, 400);
};

const handleJWTExpiredError = () =>
  new AppError('Token expired, please login again', 401);

const handleJWTError = () =>
  new AppError('invalid Token, please login again', 401);

const handleValidateErrorDB = (err) => {
  const message = `NOTE: ${err.message} `;
  return new AppError(message, 400);
};

const sendErrDev = (err, res) => {
  res.status(err.statusCode).json({
    status: err.status,
    Error: err,
    message: err.message,
    Stack: err.stack,
  });
};

const sendErrProd = (err, res) => {
  // Operational Errors : Trusted Errors: send to the client
  if (err.isOperational) {
    res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
    });
    // Other unknown Errors : Dont leak the error info
  } else {
    // log the Error
    console.error('Error 💥 :', err);

    // Send generic message
    res.status(500).json({
      status: 'Error',
      message: 'Something went wrong',
    });
  }
};

module.exports = (err, req, res, next) => {
  //console.log(err.stack)
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';
  if (process.env.NODE_ENV === 'development') {
    sendErrDev(err, res);
  } else if (process.env.NODE_ENV === 'production') {
    //console.log('Cast Error 1');
    let error = err;
    if (error.name === 'CastError') error = handleCastErrorDB(error);
    if (error.code === 11000) error = handleDupErrorDB(error);
    if (error.name === 'ValidationError') error = handleValidateErrorDB(error);
    if (error.name === 'JsonWebTokenError') error = handleJWTError();
    if (error.name === 'TokenExpiredError') error = handleJWTExpiredError();

    sendErrProd(error, res);
  }
};
