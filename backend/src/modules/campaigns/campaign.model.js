const mongoose = require('mongoose');
const { CAMPAIGN_STATUSES, COMPANY_SIZES, INTENT_LEVELS } = require('../../constants/domain');

const campaignSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: CAMPAIGN_STATUSES,
      default: 'Draft',
      index: true,
    },
    targetCriteria: {
      industries: { type: [String], default: [] },
      sizes: { type: [{ type: String, enum: COMPANY_SIZES }], default: [] },
      intentLevels: { type: [{ type: String, enum: Object.values(INTENT_LEVELS) }], default: [] },
      minIntentScore: { type: Number, min: 0, max: 100, default: 0 },
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Campaign', campaignSchema);
