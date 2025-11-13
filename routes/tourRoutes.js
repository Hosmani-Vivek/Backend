const express = require('express');
const tourController = require('./../Controllers/tourControllers');
const authController = require('./../Controllers/authController');
const reviewrouter = require('./reviewRoutes');

const Router = express.Router();

Router.route('/tour-stats').get(tourController.getTourStats);

Router.route('/cheap-tours').get(
  tourController.aliasCheapTours,
  tourController.getAllTours,
);

Router.route('/monthly-plans/:year').get(
  authController.protect,
  authController.restructTo('admin', 'lead-guide', 'guide'),
  tourController.getMonthlyPlans,
);

// /tours-within?distance=400&center=-40,45&unit=mil
// /tours-within/2323/center/-40,45/unit/mi
Router.route('/tours-within/:distance/center/:latlng/unit/:unit').get(
  tourController.getToursWithin,
);

Router.route('/distances/:latlng/unit/:unit').get(tourController.getDistances);

Router.route('/')
  .get(tourController.getAllTours)
  .post(
    authController.protect,
    authController.restructTo('admin', 'lead-guide'),
    tourController.createTour,
  );

Router.route('/:id')
  .get(tourController.getTour)
  .patch(
    authController.protect,
    authController.restructTo('admin', 'lead-guide'),
    tourController.updateTour,
  )
  .delete(
    authController.protect,
    authController.restructTo('admin', 'lead-guide'),
    tourController.deleteTour,
  );

// POST /tours/12334f06k/reviews
// GET /tours/12334f06k/reviews
// Get /tours/12334f06k/reviews/12435f7k7

Router.use('/:tourId/reviews', reviewrouter);

module.exports = Router;
