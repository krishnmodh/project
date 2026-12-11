const express = require('express');
const { z } = require('zod');
const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const authService = require('./auth.service');

const router = express.Router();

const registerSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email(),
    password: z.string().min(8).max(128),
    jobTitle: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(30).optional(),
    department: z.string().trim().max(80).optional(),
  }),
};

const loginSchema = {
  body: z.object({
    email: z.string().trim().email(),
    password: z.string().min(1),
  }),
};

const updateMeSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
    jobTitle: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(30).optional(),
    department: z.string().trim().max(80).optional(),
    currentPassword: z.string().min(1).optional(),
    newPassword: z.string().min(8).max(128).optional(),
  }),
};

router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const result = await authService.registerUser(req.body);
    res.status(201).json({ success: true, data: result });
  })
);

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const result = await authService.loginUser(req.body);
    res.json({ success: true, data: result });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({ success: true, data: { user: req.user } });
  })
);

router.patch(
  '/me',
  authenticate,
  validate(updateMeSchema),
  asyncHandler(async (req, res) => {
    const user = await authService.updateOwnProfile(req.user._id, req.body);
    res.json({ success: true, data: { user } });
  })
);

module.exports = router;
