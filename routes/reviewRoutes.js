const Express = require('express');
const reviewController = require('../Controllers/reviewController');
const authController = require('./../Controllers/authController');

const Router = Express.Router({ mergeParams: true });

Router.use(authController.protect);

Router.route('/')
  .get(reviewController.getAllReview)
  .post(
    authController.protect,
    authController.restructTo('user'),
    reviewController.setTourAndUserIds,
    reviewController.createReview,
  );

Router.route('/:id')
  .get(reviewController.getReview)
  .patch(
    authController.restructTo('admin', 'user'),
    reviewController.updateReview,
  )
  .delete(
    authController.restructTo('admin', 'user'),
    reviewController.deleteReview,
  );

module.exports = Router;
