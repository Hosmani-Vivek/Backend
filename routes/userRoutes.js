const express = require('express');
const userController = require('./../Controllers/userControllers');
const { router } = require('../app');
const authController = require('./../Controllers/authController');

const Router = express.Router();

Router.post('/signup', authController.signup);
Router.post('/login', authController.login);
Router.post('/forgotPassword', authController.forgotPassword);
Router.patch('/resetPassword/:token', authController.resetPassword);

// Adding this MW helps the Routes below
// Protect all MW routes after this MW
Router.use(authController.protect);

// We dont have to put authController.protect as a MW to all below rotes as we ahve added a MW above
// so that all the routes below that MW only works if u are loggedIn, MW works in a way they are declared in code
Router.patch(
  '/updateMyPassword',
  //authController.protect, this isnt required as we have a MW declared above
  authController.updatePassword,
);

Router.get('/me', userController.getMe, userController.getUser);
Router.patch('/updateMe', userController.updateMe);
Router.delete('/deleteMe', userController.deleteMe);

Router.use(authController.restructTo('admin'));

Router.route('/')
  .get(userController.getAllUsers)
  .post(userController.createUser);

Router.route('/:id')
  .get(userController.getUser)
  .patch(userController.updateUser)
  .delete(userController.deleteUser);

module.exports = Router;
