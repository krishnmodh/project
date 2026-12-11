const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const User = require('./user.model');
const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middleware/validate');
const { authenticate, authorize } = require('../../middleware/auth');
const ApiError = require('../../utils/ApiError');
const { ALL_ROLES, ROLES } = require('../../constants/domain');
const { parsePagination, buildPaginatedResponse } = require('../../utils/pagination');

const router = express.Router();

router.use(authenticate);

const createUserSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email(),
    password: z.string().min(8).max(128),
    role: z.enum(ALL_ROLES),
    jobTitle: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(30).optional(),
    department: z.string().trim().max(80).optional(),
    isActive: z.boolean().optional(),
  }),
};

const updateUserSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
    role: z.enum(ALL_ROLES).optional(),
    jobTitle: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(30).optional(),
    department: z.string().trim().max(80).optional(),
    isActive: z.boolean().optional(),
  }),
};

// Lightweight list of active team members for owner/assignee dropdowns
router.get(
  '/assignees',
  asyncHandler(async (_req, res) => {
    const users = await User.find({ isActive: true })
      .select('name email role jobTitle')
      .sort('name')
      .lean();
    res.json({ success: true, data: { users } });
  })
);

router.get(
  '/',
  authorize(ROLES.ADMIN, ROLES.SALES_MANAGER),
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parsePagination(
      req.query,
      ['name', 'email', 'role', 'createdAt'],
      '-createdAt'
    );

    const filter = {};
    if (req.query.role && ALL_ROLES.includes(req.query.role)) {
      filter.role = req.query.role;
    }
    if (req.query.isActive !== undefined) {
      filter.isActive = req.query.isActive === 'true';
    }
    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { jobTitle: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(filter).select('-passwordHash').sort(sort).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);

    res.json({ success: true, data: buildPaginatedResponse(users, total, page, limit) });
  })
);

router.post(
  '/',
  authorize(ROLES.ADMIN),
  validate(createUserSchema),
  asyncHandler(async (req, res) => {
    const existing = await User.findOne({ email: req.body.email.toLowerCase() });
    if (existing) {
      throw new ApiError(409, 'A user with this email already exists');
    }

    const passwordHash = await bcrypt.hash(req.body.password, 10);
    const user = await User.create({
      name: req.body.name,
      email: req.body.email.toLowerCase(),
      passwordHash,
      role: req.body.role,
      jobTitle: req.body.jobTitle || '',
      phone: req.body.phone || '',
      department: req.body.department || '',
      isActive: req.body.isActive !== undefined ? req.body.isActive : true,
    });

    res.status(201).json({ success: true, data: { user: user.toSafeObject() } });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const isSelf = String(req.user._id) === String(req.params.id);
    if (!isSelf && ![ROLES.ADMIN, ROLES.SALES_MANAGER].includes(req.user.role)) {
      throw new ApiError(403, 'Access denied');
    }

    const user = await User.findById(req.params.id).select('-passwordHash');
    if (!user) {
      throw new ApiError(404, 'User not found');
    }
    res.json({ success: true, data: { user } });
  })
);

router.patch(
  '/:id',
  validate(updateUserSchema),
  asyncHandler(async (req, res) => {
    const isAdmin = req.user.role === ROLES.ADMIN;
    const isSelf = String(req.user._id) === String(req.params.id);

    if (!isAdmin && !isSelf) {
      throw new ApiError(403, 'Access denied');
    }

    // Non-admins cannot alter roles or activation status, preventing privilege escalation
    if (!isAdmin && (req.body.role !== undefined || req.body.isActive !== undefined)) {
      throw new ApiError(403, 'Only administrators can change roles or account status');
    }

    if (isAdmin && isSelf && req.body.isActive === false) {
      throw new ApiError(400, 'Administrators cannot deactivate their own account');
    }

    const allowedUpdates = {};
    for (const key of ['name', 'jobTitle', 'phone', 'department']) {
      if (req.body[key] !== undefined) allowedUpdates[key] = req.body[key];
    }
    if (isAdmin) {
      if (req.body.role !== undefined) allowedUpdates.role = req.body.role;
      if (req.body.isActive !== undefined) allowedUpdates.isActive = req.body.isActive;
    }

    const user = await User.findByIdAndUpdate(req.params.id, allowedUpdates, {
      new: true,
      runValidators: true,
    }).select('-passwordHash');

    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    res.json({ success: true, data: { user } });
  })
);

router.delete(
  '/:id',
  authorize(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    if (String(req.user._id) === String(req.params.id)) {
      throw new ApiError(400, 'You cannot delete or deactivate your own account');
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    ).select('-passwordHash');
    if (!user) {
      throw new ApiError(404, 'User not found');
    }
    res.json({ success: true, data: { user } });
  })
);

module.exports = router;
