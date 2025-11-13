const mongoose = require('mongoose');
const dotenv = require('dotenv');

process.on('uncaughtExceptions', (err) => {
  console.log(err.name, err.message);
  console.log('UNCAUGHT EXCEPTIONS...💥 Shutting Down...');
  process.exit(1);
});

dotenv.config({ path: './config.env' });
const app = require('./app');

const DB = process.env.DATABASE.replace('<PASSWORD>', process.env.DB_PASSWORD);

mongoose
  //.connect(process.env.DB_LOCAl, { if Local Provide with process.env.ConnectionString
  .connect(DB, {
    useNewUrlParser: true,
    useCreateIndex: true,
    useFindAndModify: false,
  })
  .then(() => {
    console.log('DB connection Successful');
  });

// 4.Starting The Server

const port = process.env.PORT || 3000;
const server = app.listen(port, () => {
  console.log('Listening');
});

process.on('unhandledRejection', (err) => {
  console.log(err.name, err.message);
  console.log('UNHANDLED REJECTION...💥 Shutting Down...');
  server.close(() => {
    process.exit(1);
  });
});

// console.log(x); for checking uncaught exceptions
