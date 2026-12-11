const mongoose = require('mongoose');

const campaignAccountSchema = new mongoose.Schema(
  {
    campaign: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      required: true,
      index: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['Targeted', 'Contacted', 'Engaged', 'Converted'],
      default: 'Targeted',
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

campaignAccountSchema.index({ campaign: 1, company: 1 }, { unique: true });

module.exports = mongoose.model('CampaignAccount', campaignAccountSchema);
