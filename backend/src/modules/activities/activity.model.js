const mongoose = require('mongoose');
const { ACTIVITY_TYPES } = require('../../constants/domain');

const activitySchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    eventType: {
      type: String,
      enum: ACTIVITY_TYPES,
      required: true,
      index: true,
    },
    visitorId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    sessionId: {
      type: String,
      trim: true,
      default: '',
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    pageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    pageTitle: {
      type: String,
      trim: true,
      default: '',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    pointsAwarded: {
      type: Number,
      default: 0,
    },
    occurredAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

activitySchema.index({ company: 1, occurredAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
