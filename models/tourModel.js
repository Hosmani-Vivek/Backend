const mongoose = require('mongoose');
const slugify = require('slugify');
//const User = require('./../models/userModel'); Only use thid for Embedding (Guides)

const tourSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Tour name is not specified'],
      unique: true,
      trim: true,
      minlength: [7, 'A tour name should have min of 7 characters'],
      maxlength: [40, 'A tour name should have max of 40 characters'],
      //validate: [validator.isAlpha, 'A tour must have only characters'],
    },
    slug: String,
    duration: {
      type: Number,
      required: [true, 'Duration is not specified'],
    },
    maxGroupSize: {
      type: Number,
      required: [true, 'MaxSize is not specified'],
    },
    difficulty: {
      type: String,
      required: [true, 'Difficulty is not specified'],
      enum: {
        values: ['easy', 'medium', 'difficult'],
        message: 'A difficulty must be easy, medium or difficult',
      },
    },
    ratingsAverage: {
      type: Number,
      default: 3,
      min: [1, 'A tour must have a min rating of 1.0'],
      max: [5, 'A tour must have a max rating of 5.0'],
      set: (val) => Math.round(val * 10) / 10, // 4.6666 => 46.6666 => 47 => 4.7
    },
    ratingsQuantity: {
      type: Number,
      default: 0,
    },
    price: {
      type: Number,
      required: true,
    },
    priceDiscount: {
      type: Number,
      validate: {
        validator: function (val) {
          return val < this.price;
        },
        message: 'The Discount is higher than price of tour({VALUE})',
      },
    },
    summary: {
      type: String,
      trim: true,
      required: [true, 'Description is needed'],
    },
    description: {
      type: String,
      trim: true,
    },
    imageCover: {
      type: String,
      required: [true, 'Image equired '],
    },
    secretTour: {
      type: Boolean,
      default: false,
    },
    images: [String],
    createdAt: {
      type: Date,
      default: Date.now(),
      select: false, // For not sending this data while sending back response from DB
    },
    startDates: [Date],

    //GeoJSON
    startLocation: {
      type: {
        type: String,
        default: 'Point',
        enum: ['Point'],
      },
      description: String,
      coordinates: [Number],
      address: String,
    },
    locations: [
      {
        type: {
          type: String,
          default: 'Point',
          enum: ['Point'],
        },
        description: String,
        coordinates: [Number],
        address: String,
        day: Number,
      },
    ],
    //guides: Array,  Embedding usage
    // Child reference
    guides: [
      {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Creating Indexes
tourSchema.index({ price: 1, ratingsAverage: -1 });
tourSchema.index({ slug: 1 });
tourSchema.index({ startLocation: '2dsphere' });

tourSchema.virtual('durationWeeks').get(function () {
  return this.duration / 7;
});

// Populating review with VIRTUAL POPULATE
tourSchema.virtual('reviews', {
  ref: 'Review',
  foreignField: 'tour',
  localField: '_id',
});

// DOCUMENT MIDDLEWARE: Only runs on .save() and .create()

tourSchema.pre('save', function (next) {
  this.slug = slugify(this.name, { lower: true });
  // console.log(this.slug); // just to verify
  next();
});

// Populate Guides
tourSchema.pre(/^find/, function (next) {
  this.populate({
    path: 'guides',
    select: '-__v -CreatedAt',
  });
  next();
});

// To get info about guides from user Model, Use for Embedding
// tourSchema.pre('save', async function (next) {
//   const guidePromises = this.guides.map(async (id) => await User.findById(id));
//   this.guides = await Promise.all(guidePromises);
//   next();
// });

// tourSchema.pre('save', function (next) {
//   console.log('Saving DOC');
//   next();
// });

// tourSchema.post('save', function (doc, next) {
//   console.log(doc);
//   next();
// });

// QUERY MIDDLEWARE:  /^find/ if we use this it applies for all
// eg: find findOne etc cz u have to give same find method you have given in Controllers getToursByID
tourSchema.pre(/^find/, function (next) {
  //tourSchema.pre('find', function (next) {
  this.find({ secretTour: { $ne: true } });
  this.start = Date.now();
  next();
});

tourSchema.post(/^find/, function (docs, next) {
  console.log(`Timr taken is ${Date.now() - this.start} milliSecs`);
  // console.log(docs);
  next();
});

// AGGREGATION MIDDLEWARE
// tourSchema.pre('aggregate', function (next) {
//   //console.log(this.pipeline()); gives you the pipeline (Stages) u wrote in Aggregation
//   this.pipeline().unshift({ $match: { secretTour: { $ne: true } } });
//   next();
// });

const Tour = mongoose.model('Tour', tourSchema);

module.exports = Tour;
