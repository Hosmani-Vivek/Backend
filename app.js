const express = require('express');
const app = express();
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');

const globalErrorHandler = require('./Controllers/errorController');
const tourRouter = require('./routes/tourRoutes');
const userRouter = require('./routes/userRoutes');
const reviewRouter = require('./routes/reviewRoutes');
const AppError = require('./Utils/appError');

// 1. Global MiddleWares

// Set Security HTTP Headers
app.use(helmet());

// parsing, reading data from  Body into req.body
app.use(express.json());

// Dev logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Rate Limiting
const limiter = rateLimit({
  max: 300,
  windowms: 60 * 60 * 1000,
  message: 'Too many request from this IP, Please try again after one hour!',
});
app.use('/api', limiter); //app.use(limiter)

// DATA SANITIZATION
// Prevent NoSql query injection
app.use(mongoSanitize());

// Prevent against XSS
app.use(xss());

// Prevent parameter pollution
app.use(
  hpp({
    whiteList: [
      'duration',
      'ratingsAverage',
      'ratingsQuantity',
      'maxGroupSize',
      'difficulty',
      'price',
    ],
  }),
);

// Serving Static files
app.use(express.static(`${__dirname}/public`));

// Test MW
app.use((req, res, next) => {
  console.log('Hi from MiddleWare');
  next();
});

//Test MW2
app.use((req, res, next) => {
  req.requestTime = new Date().toISOString();
  next();
});

// 3.Routes
app.use('/api/v1/tours', tourRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/reviews', reviewRouter);

app.all('*', (req, res, next) => {
  // res.status(404).json({
  //   status: 'fail',
  //   message: `Couldnt find ${req.originalUrl} on this Server`,
  // });
  // const err = new Error(`Couldnt find ${req.originalUrl} on this Server`);
  // err.statusCode = 404;
  // err.status = 'fail';
  // next(err);
  next(new AppError(`Couldnt find ${req.originalUrl} on this Server`, 404));
});

app.use(globalErrorHandler);

module.exports = app;
