const mongoose = require('mongoose');
const { COMPANY_SIZES, COMPANY_STATUSES, INTENT_LEVELS } = require('../../constants/domain');

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
      index: true,
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    domain: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      index: true,
    },
    industry: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    size: {
      type: String,
      enum: COMPANY_SIZES,
      default: 'Medium',
      index: true,
    },
    location: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    intentScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
      index: true,
    },
    intentLevel: {
      type: String,
      enum: Object.values(INTENT_LEVELS),
      default: INTENT_LEVELS.LOW,
      index: true,
    },
    status: {
      type: String,
      enum: COMPANY_STATUSES,
      default: 'Prospect',
      index: true,
    },
    lastActivityAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Company', companySchema);
