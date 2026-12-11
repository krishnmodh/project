const express = require('express');
const Notification = require('./notification.model');
const asyncHandler = require('../../utils/asyncHandler');
const { authenticate } = require('../../middleware/auth');
const ApiError = require('../../utils/ApiError');
const { ROLES } = require('../../constants/domain');
const { parsePagination, buildPaginatedResponse } = require('../../utils/pagination');

const router = express.Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query, ['createdAt'], '-createdAt');

    const filter = { recipient: req.user._id };
    if (req.query.unreadOnly === 'true') {
      filter.isRead = false;
    }

    const [items, total, unreadCount] = await Promise.all([
      Notification.find(filter).sort('-createdAt').skip(skip).limit(limit).lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);

    res.json({
      success: true,
      data: {
        ...buildPaginatedResponse(items, total, page, limit),
        unreadCount,
      },
    });
  })
);

router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    const result = await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );
    res.json({
      success: true,
      data: { modifiedCount: result.modifiedCount },
    });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      throw new ApiError(404, 'Notification not found');
    }

    const isOwner = String(notification.recipient) === String(req.user._id);
    if (!isOwner && req.user.role !== ROLES.ADMIN) {
      throw new ApiError(403, 'You cannot modify another user’s notification');
    }

    notification.isRead = req.body.isRead !== undefined ? Boolean(req.body.isRead) : true;
    notification.readAt = notification.isRead ? new Date() : null;
    await notification.save();

    res.json({ success: true, data: { notification } });
  })
);

module.exports = router;
