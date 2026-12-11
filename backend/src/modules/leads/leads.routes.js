const express = require('express');
const { z } = require('zod');
const Lead = require('./lead.model');
const Company = require('../companies/company.model');
const Contact = require('../contacts/contact.model');
const NotificationService = require('../notifications/notifications.service');
const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const ApiError = require('../../utils/ApiError');
const { ROLES, LEAD_STATUSES, LEAD_PRIORITIES } = require('../../constants/domain');
const { parsePagination, buildPaginatedResponse } = require('../../utils/pagination');

const router = express.Router();
router.use(authenticate);

const leadBodySchema = z.object({
  title: z.string().trim().min(2).max(160),
  company: z.string().trim().min(1),
  contact: z.string().trim().nullable().optional(),
  source: z.string().trim().max(80).optional().default('Website'),
  owner: z.string().trim().nullable().optional(),
  status: z.enum(LEAD_STATUSES).optional().default('New'),
  priority: z.enum(LEAD_PRIORITIES).optional().default('Medium'),
  estimatedValue: z.number().min(0).optional().default(0),
  notes: z.string().trim().max(2000).optional().default(''),
  nextFollowUpAt: z.string().datetime().nullable().optional(),
});

const noteSchema = {
  body: z.object({
    text: z.string().trim().min(1).max(1000),
  }),
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parsePagination(
      req.query,
      ['title', 'status', 'priority', 'estimatedValue', 'createdAt'],
      '-createdAt'
    );

    const filter = {};
    if (req.query.status && LEAD_STATUSES.includes(req.query.status)) filter.status = req.query.status;
    if (req.query.priority && LEAD_PRIORITIES.includes(req.query.priority)) {
      filter.priority = req.query.priority;
    }
    if (req.query.company) filter.company = req.query.company;
    if (req.query.owner) filter.owner = req.query.owner;
    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ title: regex }, { source: regex }, { notes: regex }];
    }

    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .populate('company', 'name industry intentScore intentLevel')
        .populate('contact', 'name email jobTitle')
        .populate('owner', 'name email role')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Lead.countDocuments(filter),
    ]);

    res.json({ success: true, data: buildPaginatedResponse(leads, total, page, limit) });
  })
);

router.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate({ body: leadBodySchema }),
  asyncHandler(async (req, res) => {
    const company = await Company.findById(req.body.company);
    if (!company) {
      throw new ApiError(404, 'Associated company not found');
    }

    if (req.body.contact) {
      const contact = await Contact.findById(req.body.contact);
      if (!contact || String(contact.company) !== String(company._id)) {
        throw new ApiError(400, 'Selected contact does not belong to the selected company');
      }
    }

    const ownerId = req.body.owner || req.user._id;
    const lead = await Lead.create({
      ...req.body,
      owner: ownerId,
      noteHistory: req.body.notes
        ? [{ text: req.body.notes, author: req.user._id }]
        : [],
    });

    if (String(ownerId) !== String(req.user._id)) {
      await NotificationService.createAndEmit({
        recipient: ownerId,
        type: 'LEAD_ASSIGNED',
        title: `New lead assigned: ${lead.title}`,
        message: `${req.user.name} assigned you a lead for ${company.name}.`,
        relatedModel: 'Lead',
        relatedId: lead._id,
      });
    }

    const populated = await Lead.findById(lead._id)
      .populate('company', 'name industry intentScore intentLevel')
      .populate('contact', 'name email jobTitle')
      .populate('owner', 'name email role');

    res.status(201).json({ success: true, data: { lead: populated } });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const lead = await Lead.findById(req.params.id)
      .populate('company', 'name industry intentScore intentLevel')
      .populate('contact', 'name email phone jobTitle')
      .populate('owner', 'name email role')
      .populate('noteHistory.author', 'name role');

    if (!lead) {
      throw new ApiError(404, 'Lead not found');
    }
    res.json({ success: true, data: { lead } });
  })
);

router.patch(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate({ body: leadBodySchema.partial() }),
  asyncHandler(async (req, res) => {
    const existing = await Lead.findById(req.params.id);
    if (!existing) {
      throw new ApiError(404, 'Lead not found');
    }

    // Sales Representatives can only modify leads assigned to them or unassigned leads
    if (
      req.user.role === ROLES.SALES_REP &&
      existing.owner &&
      String(existing.owner) !== String(req.user._id)
    ) {
      throw new ApiError(403, 'Sales Representatives can only update their own assigned leads');
    }

    if (
      existing.status === 'Converted' &&
      req.body.status &&
      req.body.status !== 'Converted' &&
      ![ROLES.ADMIN, ROLES.SALES_MANAGER].includes(req.user.role)
    ) {
      throw new ApiError(403, 'Only Sales Managers or Admins can reopen a converted lead');
    }

    if (req.body.owner && String(req.body.owner) !== String(existing.owner) && req.user.role === ROLES.SALES_REP) {
      throw new ApiError(403, 'Only Sales Managers or Admins can reassign leads');
    }

    const updated = await Lead.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate('company', 'name industry intentScore intentLevel')
      .populate('contact', 'name email jobTitle')
      .populate('owner', 'name email role');

    res.json({ success: true, data: { lead: updated } });
  })
);

router.post(
  '/:id/notes',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate(noteSchema),
  asyncHandler(async (req, res) => {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      throw new ApiError(404, 'Lead not found');
    }
    lead.noteHistory.unshift({
      text: req.body.text,
      author: req.user._id,
      createdAt: new Date(),
    });
    lead.notes = req.body.text;
    await lead.save();

    const populated = await Lead.findById(lead._id)
      .populate('company', 'name industry intentScore intentLevel')
      .populate('contact', 'name email jobTitle')
      .populate('owner', 'name email role')
      .populate('noteHistory.author', 'name role');

    res.status(201).json({ success: true, data: { lead: populated } });
  })
);

router.delete(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER),
  asyncHandler(async (req, res) => {
    const lead = await Lead.findByIdAndDelete(req.params.id);
    if (!lead) {
      throw new ApiError(404, 'Lead not found');
    }
    res.json({ success: true, data: { deletedId: req.params.id } });
  })
);

module.exports = router;
