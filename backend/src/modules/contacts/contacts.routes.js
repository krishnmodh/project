const express = require('express');
const { z } = require('zod');
const Contact = require('./contact.model');
const Company = require('../companies/company.model');
const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const ApiError = require('../../utils/ApiError');
const { ROLES } = require('../../constants/domain');
const { parsePagination, buildPaginatedResponse } = require('../../utils/pagination');

const router = express.Router();
router.use(authenticate);

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().max(30).optional().default(''),
  jobTitle: z.string().trim().max(100).optional().default(''),
  company: z.string().trim().min(1),
  isPrimary: z.boolean().optional().default(false),
  notes: z.string().trim().max(500).optional().default(''),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parsePagination(
      req.query,
      ['name', 'email', 'jobTitle', 'createdAt'],
      '-createdAt'
    );

    const filter = {};
    if (req.query.company) filter.company = req.query.company;
    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { jobTitle: regex }];
    }

    const [contacts, total] = await Promise.all([
      Contact.find(filter)
        .populate('company', 'name industry intentLevel intentScore')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Contact.countDocuments(filter),
    ]);

    res.json({ success: true, data: buildPaginatedResponse(contacts, total, page, limit) });
  })
);

router.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate({ body: contactSchema }),
  asyncHandler(async (req, res) => {
    const companyExists = await Company.exists({ _id: req.body.company });
    if (!companyExists) {
      throw new ApiError(404, 'Associated company not found');
    }

    const contact = await Contact.create({
      ...req.body,
      createdBy: req.user._id,
    });
    const populated = await contact.populate('company', 'name industry intentLevel intentScore');
    res.status(201).json({ success: true, data: { contact: populated } });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const contact = await Contact.findById(req.params.id).populate(
      'company',
      'name industry intentLevel intentScore'
    );
    if (!contact) {
      throw new ApiError(404, 'Contact not found');
    }
    res.json({ success: true, data: { contact } });
  })
);

router.patch(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate({ body: contactSchema.partial() }),
  asyncHandler(async (req, res) => {
    if (req.body.company) {
      const companyExists = await Company.exists({ _id: req.body.company });
      if (!companyExists) {
        throw new ApiError(404, 'Associated company not found');
      }
    }

    const contact = await Contact.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('company', 'name industry intentLevel intentScore');

    if (!contact) {
      throw new ApiError(404, 'Contact not found');
    }
    res.json({ success: true, data: { contact } });
  })
);

router.delete(
  '/:id',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  asyncHandler(async (req, res) => {
    const contact = await Contact.findByIdAndDelete(req.params.id);
    if (!contact) {
      throw new ApiError(404, 'Contact not found');
    }
    res.json({ success: true, data: { deletedId: req.params.id } });
  })
);

module.exports = router;
