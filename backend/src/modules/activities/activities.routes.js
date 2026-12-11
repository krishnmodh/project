const express = require('express');
const { z } = require('zod');
const Activity = require('./activity.model');
const Company = require('../companies/company.model');
const ScoringService = require('../scoring/scoring.service');
const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const ApiError = require('../../utils/ApiError');
const { ACTIVITY_TYPES, ACTIVITY_WEIGHTS } = require('../../constants/domain');
const { parsePagination, buildPaginatedResponse } = require('../../utils/pagination');

const router = express.Router();

const trackEventSchema = {
  body: z.object({
    eventId: z.string().trim().min(1).max(128).optional(),
    eventType: z.enum(ACTIVITY_TYPES),
    visitorId: z.string().trim().min(1).max(128),
    sessionId: z.string().trim().max(128).optional().default(''),
    companyId: z.string().trim().optional().nullable(),
    company: z.string().trim().optional().nullable(),
    companyDomain: z.string().trim().max(255).optional(),
    pageUrl: z.string().trim().max(500).optional().default(''),
    pageTitle: z.string().trim().max(200).optional().default(''),
    metadata: z.record(z.any()).optional().default({}),
    occurredAt: z.string().datetime().optional(),
  }),
};

// Public lightweight endpoint for the Demonstration Business Website company switcher
router.get(
  '/demo-companies',
  asyncHandler(async (_req, res) => {
    const companies = await Company.find({ status: { $ne: 'Archived' } })
      .select('name domain industry size intentScore intentLevel')
      .sort('name')
      .limit(50)
      .lean();
    res.json({ success: true, data: { companies } });
  })
);

// Public tracking endpoint receiving website engagement events
router.post(
  '/',
  validate(trackEventSchema),
  asyncHandler(async (req, res) => {
    const {
      eventId,
      eventType,
      visitorId,
      sessionId,
      companyId,
      company,
      companyDomain,
      pageUrl,
      pageTitle,
      metadata,
      occurredAt,
    } = req.body;

    // Idempotency check so network retries or duplicate client clicks never double-count
    if (eventId) {
      const existing = await Activity.findOne({ eventId }).lean();
      if (existing) {
        return res.status(200).json({
          success: true,
          data: {
            duplicate: true,
            activity: existing,
            scoring: null,
          },
        });
      }
    }

    let resolvedCompany = null;
    const requestedCompanyId = companyId || company;
    if (requestedCompanyId) {
      resolvedCompany = await Company.findById(requestedCompanyId);
      if (!resolvedCompany) {
        throw new ApiError(404, 'Referenced company does not exist');
      }
    } else if (companyDomain) {
      const normalized = companyDomain.replace(/^www\./i, '').toLowerCase();
      resolvedCompany = await Company.findOne({ domain: normalized });
    }

    const pointsAwarded = ACTIVITY_WEIGHTS[eventType] || 0;

    let activity;
    try {
      activity = await Activity.create({
        ...(eventId ? { eventId } : {}),
        eventType,
        visitorId,
        sessionId,
        company: resolvedCompany ? resolvedCompany._id : null,
        pageUrl,
        pageTitle,
        metadata,
        pointsAwarded,
        occurredAt: occurredAt ? new Date(occurredAt) : new Date(),
      });
    } catch (err) {
      if (err && err.code === 11000 && eventId) {
        const existing = await Activity.findOne({ eventId }).lean();
        return res.status(200).json({
          success: true,
          data: { duplicate: true, activity: existing, scoring: null },
        });
      }
      throw err;
    }

    let scoring = null;
    if (resolvedCompany) {
      scoring = await ScoringService.recalculateCompanyIntent(resolvedCompany._id);
    }

    return res.status(201).json({
      success: true,
      data: {
        duplicate: false,
        activity,
        scoring,
      },
    });
  })
);

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parsePagination(
      req.query,
      ['occurredAt', 'pointsAwarded', 'eventType'],
      '-occurredAt'
    );

    const filter = {};
    if (req.query.company) filter.company = req.query.company;
    if (req.query.eventType && ACTIVITY_TYPES.includes(req.query.eventType)) {
      filter.eventType = req.query.eventType;
    }
    if (req.query.visitorId) filter.visitorId = req.query.visitorId;

    const [items, total] = await Promise.all([
      Activity.find(filter)
        .populate('company', 'name industry intentScore intentLevel')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Activity.countDocuments(filter),
    ]);

    res.json({ success: true, data: buildPaginatedResponse(items, total, page, limit) });
  })
);

module.exports = router;
