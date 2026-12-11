const express = require('express');
const { z } = require('zod');
const Campaign = require('./campaign.model');
const CampaignAccount = require('./campaignAccount.model');
const Company = require('../companies/company.model');
const Lead = require('../leads/lead.model');
const Activity = require('../activities/activity.model');
const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const ApiError = require('../../utils/ApiError');
const {
  ROLES,
  CAMPAIGN_STATUSES,
  COMPANY_SIZES,
  INTENT_LEVELS,
} = require('../../constants/domain');
const { parsePagination, buildPaginatedResponse } = require('../../utils/pagination');

const router = express.Router();
router.use(authenticate);

const targetCriteriaSchema = z.object({
  industries: z.array(z.string().trim()).optional().default([]),
  sizes: z.array(z.enum(COMPANY_SIZES)).optional().default([]),
  intentLevels: z.array(z.enum(Object.values(INTENT_LEVELS))).optional().default([]),
  minIntentScore: z.number().min(0).max(100).optional().default(0),
});

const campaignBodySchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1500).optional().default(''),
  status: z.enum(CAMPAIGN_STATUSES).optional().default('Draft'),
  targetCriteria: targetCriteriaSchema.optional().default({}),
  startDate: z.string().datetime().nullable().optional(),
  endDate: z.string().datetime().nullable().optional(),
  autoPopulate: z.boolean().optional().default(false),
  companyIds: z.array(z.string().trim()).optional().default([]),
});

function buildCriteriaCompanyFilter(criteria = {}) {
  const filter = { status: { $ne: 'Archived' } };
  if (criteria.industries?.length) {
    filter.industry = {
      $in: criteria.industries.map((ind) => new RegExp(`^${ind.trim()}$`, 'i')),
    };
  }
  if (criteria.sizes?.length) {
    filter.size = { $in: criteria.sizes };
  }
  if (criteria.intentLevels?.length) {
    filter.intentLevel = { $in: criteria.intentLevels };
  }
  if (typeof criteria.minIntentScore === 'number' && criteria.minIntentScore > 0) {
    filter.intentScore = { $gte: criteria.minIntentScore };
  }
  return filter;
}

async function computeCampaignPerformance(campaign) {
  const accounts = await CampaignAccount.find({ campaign: campaign._id })
    .populate('company', 'name industry size location intentScore intentLevel status')
    .sort('-addedAt')
    .lean();

  const companyIds = accounts
    .map((a) => a.company?._id)
    .filter(Boolean);

  let averageIntentScore = 0;
  let highIntentAccountsCount = 0;
  if (accounts.length > 0) {
    const scoreSum = accounts.reduce((acc, row) => acc + (row.company?.intentScore || 0), 0);
    averageIntentScore = Math.round(scoreSum / accounts.length);
    highIntentAccountsCount = accounts.filter(
      (row) => row.company?.intentLevel === INTENT_LEVELS.HIGH
    ).length;
  }

  const [convertedLeadsCount, engagedCompanyIds] = await Promise.all([
    companyIds.length
      ? Lead.countDocuments({ company: { $in: companyIds }, status: 'Converted' })
      : 0,
    companyIds.length
      ? Activity.distinct('company', {
          company: { $in: companyIds },
          occurredAt: { $gte: campaign.createdAt },
        })
      : [],
  ]);

  return {
    accounts,
    metrics: {
      targetedAccountsCount: accounts.length,
      highIntentAccountsCount,
      averageIntentScore,
      engagedAccountsCount: engagedCompanyIds.length,
      convertedLeadsCount,
    },
  };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parsePagination(
      req.query,
      ['name', 'status', 'createdAt', 'startDate'],
      '-createdAt'
    );

    const filter = {};
    if (req.query.status && CAMPAIGN_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ name: regex }, { description: regex }];
    }

    const [campaigns, total] = await Promise.all([
      Campaign.find(filter)
        .populate('owner', 'name email role')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Campaign.countDocuments(filter),
    ]);

    const campaignIds = campaigns.map((c) => c._id);
    const counts = await CampaignAccount.aggregate([
      { $match: { campaign: { $in: campaignIds } } },
      { $group: { _id: '$campaign', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    const enriched = campaigns.map((c) => ({
      ...c,
      targetedAccountsCount: countMap.get(String(c._id)) || 0,
    }));

    res.json({ success: true, data: buildPaginatedResponse(enriched, total, page, limit) });
  })
);

router.post(
  '/preview-audience',
  authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  validate({ body: targetCriteriaSchema }),
  asyncHandler(async (req, res) => {
    const filter = buildCriteriaCompanyFilter(req.body);
    const companies = await Company.find(filter)
      .select('name industry size location intentScore intentLevel status')
      .sort('-intentScore')
      .limit(100)
      .lean();
    res.json({ success: true, data: { companies, totalMatched: companies.length } });
  })
);

router.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  validate({ body: campaignBodySchema }),
  asyncHandler(async (req, res) => {
    const { autoPopulate, companyIds, ...campaignPayload } = req.body;
    const campaign = await Campaign.create({
      ...campaignPayload,
      owner: req.user._id,
    });

    let targetIds = [...companyIds];
    if (autoPopulate) {
      const matched = await Company.find(buildCriteriaCompanyFilter(campaign.targetCriteria))
        .select('_id')
        .lean();
      targetIds = [...new Set([...targetIds, ...matched.map((c) => String(c._id))])];
    }

    if (targetIds.length > 0) {
      const docs = targetIds.map((companyId) => ({
        campaign: campaign._id,
        company: companyId,
        addedBy: req.user._id,
      }));
      await CampaignAccount.insertMany(docs, { ordered: false }).catch(() => {});
    }

    const populated = await Campaign.findById(campaign._id).populate('owner', 'name email role');
    const perf = await computeCampaignPerformance(populated);

    res.status(201).json({
      success: true,
      data: {
        campaign: populated,
        accounts: perf.accounts,
        metrics: perf.metrics,
      },
    });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const campaign = await Campaign.findById(req.params.id).populate('owner', 'name email role');
    if (!campaign) {
      throw new ApiError(404, 'Campaign not found');
    }

    const { accounts, metrics } = await computeCampaignPerformance(campaign);
    res.json({
      success: true,
      data: { campaign, accounts, metrics },
    });
  })
);

router.patch(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  validate({ body: campaignBodySchema.partial() }),
  asyncHandler(async (req, res) => {
    const { autoPopulate, companyIds, ...updates } = req.body;
    const campaign = await Campaign.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('owner', 'name email role');

    if (!campaign) {
      throw new ApiError(404, 'Campaign not found');
    }

    const { accounts, metrics } = await computeCampaignPerformance(campaign);
    res.json({ success: true, data: { campaign, accounts, metrics } });
  })
);

router.post(
  '/:id/accounts',
  authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  validate({
    body: z.object({
      companyIds: z.array(z.string().trim()).optional().default([]),
      useTargetCriteria: z.boolean().optional().default(false),
    }),
  }),
  asyncHandler(async (req, res) => {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) {
      throw new ApiError(404, 'Campaign not found');
    }

    let targetIds = [...req.body.companyIds];
    if (req.body.useTargetCriteria) {
      const matched = await Company.find(buildCriteriaCompanyFilter(campaign.targetCriteria))
        .select('_id')
        .lean();
      targetIds = [...new Set([...targetIds, ...matched.map((c) => String(c._id))])];
    }

    if (targetIds.length > 0) {
      const ops = targetIds.map((companyId) => ({
        updateOne: {
          filter: { campaign: campaign._id, company: companyId },
          update: {
            $setOnInsert: {
              campaign: campaign._id,
              company: companyId,
              addedBy: req.user._id,
              addedAt: new Date(),
            },
          },
          upsert: true,
        },
      }));
      await CampaignAccount.bulkWrite(ops);
    }

    const { accounts, metrics } = await computeCampaignPerformance(campaign);
    res.json({ success: true, data: { accounts, metrics } });
  })
);

router.patch(
  '/:id/accounts/:accountId',
  authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  validate({
    body: z.object({
      status: z.enum(['Targeted', 'Contacted', 'Engaged', 'Converted']),
    }),
  }),
  asyncHandler(async (req, res) => {
    const updated = await CampaignAccount.findOneAndUpdate(
      { _id: req.params.accountId, campaign: req.params.id },
      { status: req.body.status },
      { new: true }
    ).populate('company', 'name industry size location intentScore intentLevel status');

    if (!updated) {
      throw new ApiError(404, 'Campaign account association not found');
    }
    res.json({ success: true, data: { account: updated } });
  })
);

router.delete(
  '/:id/accounts/:accountId',
  authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  asyncHandler(async (req, res) => {
    const deleted = await CampaignAccount.findOneAndDelete({
      _id: req.params.accountId,
      campaign: req.params.id,
    });
    if (!deleted) {
      throw new ApiError(404, 'Campaign account association not found');
    }
    res.json({ success: true, data: { deletedId: req.params.accountId } });
  })
);

router.delete(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  asyncHandler(async (req, res) => {
    const campaign = await Campaign.findByIdAndDelete(req.params.id);
    if (!campaign) {
      throw new ApiError(404, 'Campaign not found');
    }
    await CampaignAccount.deleteMany({ campaign: campaign._id });
    res.json({ success: true, data: { deletedId: req.params.id } });
  })
);

module.exports = router;
