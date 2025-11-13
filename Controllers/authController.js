const jwt = require('jsonwebtoken');
const { promisify } = require('util');
const catchAsync = require('../Utils/catchAsync');
const User = require('./../models/userModel');
const AppError = require('../Utils/appError');
const sendEmail = require('../Utils/mail');
const crypto = require('crypto');

const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
};

const createSendToken = (user, statusCode, res) => {
  const token = signToken(user._id);
  const cookieoptions = {
    expires: new Date(
      Date.now() + process.env.JWT_COOKIE_EXPIRES_IN * 24 * 60 * 60 * 1000,
    ),
    httpOnly: true,
  };
  if (process.env.NODE_ENV === 'production') cookieoptions.secure = true;

  res.cookie('jwt', token, cookieoptions);

  res.status(statusCode).json({
    status: 'Success',
    token,
    data: {
      user,
    },
  });
};

exports.signup = catchAsync(async (req, res, next) => {
  const newUser = await User.create({
    name: req.body.name,
    email: req.body.email,
    password: req.body.password,
    passwordConfirm: req.body.passwordConfirm,
    passwordChangedAt: req.body.passwordChangedAt,
    role: req.body.role,
  });

  createSendToken(newUser, 201, res);
});

exports.login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;
  // Check if Email and Password is present
  if (!email || !password) {
    return next(new AppError('Please provide Email and Password', 400));
  }
  // Check if user exist and password is correct
  const user = await User.findOne({ email }).select('+password');
  //console.log(user);
  if (!user || !(await user.correctPassword(password, user.password))) {
    return next(new AppError('Incorrect Email or Password', 401));
  }

  // Check everything is fine, Send token to client
  createSendToken(user, 200, res);
});

exports.protect = catchAsync(async (req, res, next) => {
  // Getting token and check if its there
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }
  //console.log(token);

  if (!token) {
    return next(
      new AppError('You are not logged in!, Please login to access', 401), // 401 Unauthorization status
    );
  }

  // Verification of token
  const decode = await promisify(jwt.verify)(token, process.env.JWT_SECRET);
  // sconsole.log(decode);

  // Check id user still exists
  const currentUser = await User.findById(decode.id);
  if (!currentUser) {
    return next(
      new AppError('The user belonging to the token doesnt exist', 401),
    );
  }

  // Check if password has been modified after issuing the token
  if (currentUser.changedPasswordAfter(decode.iat)) {
    return next(
      new AppError(
        'User recently changes the password, please login again',
        401,
      ),
    );
  }

  // GRANT ACCESS TO PROTECTED ROUTE
  req.user = currentUser;
  next();
});

exports.restructTo = (...roles) => {
  return (req, res, next) => {
    //Roles = ['admin','lead-guide']
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(
          'You dont have the permission to complete this action',
          403,
        ),
      ); // 403 Forbidden Status
    }
    next();
  };
};

exports.forgotPassword = catchAsync(async (req, res, next) => {
  // Get user based on POSTed email
  const user = await User.findOne({ email: req.body.email });
  if (!user) {
    return next(new AppError('User doesnt exist', 404)); // 404 Not Found Status
  }

  //Generate the random reset token
  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  // Send it to user's email
  const resetURL = `${req.protocol}://${req.get('host')}/api/v1/users/resetPassword/${resetToken}`;
  //console.log(resetURL);

  const message = `Forgot Password? send a new Password and confirm Password to this URL:${resetURL}.\nIf u have nor forgotten! please ignore this Email`;
  //console.log(message);
  try {
    await sendEmail({
      email: user.email,
      subject: 'Your password reset token (valid for 10 mins)',
      message,
    });
    res.status(200).json({
      status: 'Success',
      message: 'Token send to email',
    });
  } catch (err) {
    console.log(err);
    console.log(err.message);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });

    return next(new AppError('There was an Error! please try again'), 500);
  }
});

exports.resetPassword = catchAsync(async (req, res, next) => {
  // Get the user based on Token
  const hashedToken = crypto
    .createHash('sha256')
    .update(req.params.token)
    .digest('hex');
  console.log('1');

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });
  console.log('2');
  // If toe not expired, user is present, set new password
  if (!user) {
    return next(new AppError('Token expired or Invalid', 400));
  }
  user.password = req.body.password;
  user.passwordConfirm = req.body.passwordConfirm;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();
  // Update changedPasword property of the user
  // The above step is written as a middleware
  // Login user, send JWt
  createSendToken(user, 200, res);
});

exports.updatePassword = catchAsync(async (req, res, next) => {
  // Find the user
  const user = await User.findById(req.user.id).select('+password');
  //req.user.id works bcz after login in using protect MW lastly we assign currentuser to req.user💡

  // Check if POSTed password is correct
  if (
    !user ||
    !(await user.correctPassword(req.body.passwordCurrent, user.password))
  ) {
    return next(
      new AppError(
        'Email or Password Incorrect, Please enter valid credentials',
        401,
      ),
    );
  }
  // Update Password.
  // # we cannot use findByIdAndUpdate bcz 2 reasons
  // 1. No Validation will be implied on it
  // 2. no pre middlewares will work on it
  user.password = req.body.password;
  user.passwordConfirm = req.body.passwordConfirm;
  await user.save();

  // Sign In, send JWt
  createSendToken(user, 200, res);
});
