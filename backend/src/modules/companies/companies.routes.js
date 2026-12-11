const express = require('express');
const { z } = require('zod');
const Company = require('./company.model');
const Contact = require('../contacts/contact.model');
const Lead = require('../leads/lead.model');
const Activity = require('../activities/activity.model');
const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const ApiError = require('../../utils/ApiError');
const {
  ROLES,
  COMPANY_SIZES,
  COMPANY_STATUSES,
  INTENT_LEVELS,
} = require('../../constants/domain');
const { parsePagination, buildPaginatedResponse } = require('../../utils/pagination');

const router = express.Router();
router.use(authenticate);

function extractDomain(website) {
  if (!website) return '';
  try {
    const normalized = website.startsWith('http') ? website : `https://${website}`;
    return new URL(normalized).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return '';
  }
}

const companyBodySchema = z.object({
  name: z.string().trim().min(2).max(160),
  website: z.string().trim().max(255).optional().default(''),
  industry: z.string().trim().min(2).max(100),
  size: z.enum(COMPANY_SIZES).optional().default('Medium'),
  location: z.string().trim().max(120).optional().default(''),
  description: z.string().trim().max(1000).optional().default(''),
  owner: z.string().trim().nullable().optional(),
  status: z.enum(COMPANY_STATUSES).optional().default('Prospect'),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parsePagination(
      req.query,
      ['name', 'intentScore', 'industry', 'size', 'createdAt', 'lastActivityAt'],
      '-intentScore'
    );

    const filter = {};
    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ name: regex }, { industry: regex }, { location: regex }, { domain: regex }];
    }
    if (req.query.industry) filter.industry = new RegExp(`^${req.query.industry.trim()}$`, 'i');
    if (req.query.size && COMPANY_SIZES.includes(req.query.size)) filter.size = req.query.size;
    if (req.query.location) filter.location = new RegExp(req.query.location.trim(), 'i');
    if (req.query.status && COMPANY_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    } else if (req.query.includeArchived !== 'true') {
      filter.status = { $ne: 'Archived' };
    }
    if (req.query.intentLevel && Object.values(INTENT_LEVELS).includes(req.query.intentLevel)) {
      filter.intentLevel = req.query.intentLevel;
    }
    if (req.query.owner) filter.owner = req.query.owner;

    const [companies, total] = await Promise.all([
      Company.find(filter)
        .populate('owner', 'name email role')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Company.countDocuments(filter),
    ]);

    res.json({ success: true, data: buildPaginatedResponse(companies, total, page, limit) });
  })
);

router.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate({ body: companyBodySchema }),
  asyncHandler(async (req, res) => {
    const owner = req.body.owner || req.user._id;
    const domain = extractDomain(req.body.website);

    const company = await Company.create({
      ...req.body,
      domain,
      owner,
    });
    const populated = await company.populate('owner', 'name email role');
    res.status(201).json({ success: true, data: { company: populated } });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const company = await Company.findById(req.params.id).populate('owner', 'name email role');
    if (!company) {
      throw new ApiError(404, 'Company not found');
    }

    const [contacts, leads, activities] = await Promise.all([
      Contact.find({ company: company._id }).sort('-isPrimary name').lean(),
      Lead.find({ company: company._id })
        .populate('owner', 'name email')
        .populate('contact', 'name email jobTitle')
        .sort('-createdAt')
        .lean(),
      Activity.find({ company: company._id }).sort('-occurredAt').limit(50).lean(),
    ]);

    res.json({
      success: true,
      data: {
        company,
        contacts,
        leads,
        activities,
      },
    });
  })
);

router.patch(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate({ body: companyBodySchema.partial() }),
  asyncHandler(async (req, res) => {
    const updates = { ...req.body };
    if (updates.website !== undefined) {
      updates.domain = extractDomain(updates.website);
    }

    const company = await Company.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('owner', 'name email role');

    if (!company) {
      throw new ApiError(404, 'Company not found');
    }

    res.json({ success: true, data: { company } });
  })
);

router.delete(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER),
  asyncHandler(async (req, res) => {
    if (req.query.archive === 'true') {
      const archived = await Company.findByIdAndUpdate(
        req.params.id,
        { status: 'Archived' },
        { new: true }
      );
      if (!archived) throw new ApiError(404, 'Company not found');
      return res.json({ success: true, data: { company: archived, archived: true } });
    }

    const company = await Company.findByIdAndDelete(req.params.id);
    if (!company) {
      throw new ApiError(404, 'Company not found');
    }
    res.json({ success: true, data: { deletedId: req.params.id } });
  })
);

module.exports = router;
