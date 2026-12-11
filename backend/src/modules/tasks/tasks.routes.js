const express = require('express');
const { z } = require('zod');
const Task = require('./task.model');
const NotificationService = require('../notifications/notifications.service');
const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const ApiError = require('../../utils/ApiError');
const { ROLES, TASK_STATUSES, TASK_PRIORITIES } = require('../../constants/domain');
const { parsePagination, buildPaginatedResponse } = require('../../utils/pagination');

const router = express.Router();
router.use(authenticate);

const taskBodySchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).optional().default(''),
  assignee: z.string().trim().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  status: z.enum(TASK_STATUSES).optional().default('Pending'),
  priority: z.enum(TASK_PRIORITIES).optional().default('Medium'),
  company: z.string().trim().nullable().optional(),
  lead: z.string().trim().nullable().optional(),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parsePagination(
      req.query,
      ['dueDate', 'status', 'priority', 'createdAt'],
      'dueDate'
    );

    const filter = {};
    if (req.query.myTasks === 'true') {
      filter.assignee = req.user._id;
    } else if (req.query.assignee) {
      filter.assignee = req.query.assignee;
    }
    if (req.query.status && TASK_STATUSES.includes(req.query.status)) filter.status = req.query.status;
    if (req.query.priority && TASK_PRIORITIES.includes(req.query.priority)) {
      filter.priority = req.query.priority;
    }
    if (req.query.company) filter.company = req.query.company;
    if (req.query.lead) filter.lead = req.query.lead;
    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .populate('assignee', 'name email role')
        .populate('assignedBy', 'name email')
        .populate('company', 'name intentScore intentLevel')
        .populate('lead', 'title status')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Task.countDocuments(filter),
    ]);

    res.json({ success: true, data: buildPaginatedResponse(tasks, total, page, limit) });
  })
);

router.post(
  '/',
  validate({ body: taskBodySchema }),
  asyncHandler(async (req, res) => {
    const assigneeId = req.body.assignee || req.user._id;
    const task = await Task.create({
      ...req.body,
      assignee: assigneeId,
      assignedBy: req.user._id,
      completedAt: req.body.status === 'Completed' ? new Date() : null,
    });

    if (String(assigneeId) !== String(req.user._id)) {
      await NotificationService.createAndEmit({
        recipient: assigneeId,
        type: 'TASK_ASSIGNED',
        title: `New task assigned: ${task.title}`,
        message: `${req.user.name} assigned you a follow-up task.`,
        relatedModel: 'Task',
        relatedId: task._id,
      });
    }

    const populated = await Task.findById(task._id)
      .populate('assignee', 'name email role')
      .populate('assignedBy', 'name email')
      .populate('company', 'name intentScore intentLevel')
      .populate('lead', 'title status');

    res.status(201).json({ success: true, data: { task: populated } });
  })
);

router.patch(
  '/:id',
  validate({ body: taskBodySchema.partial() }),
  asyncHandler(async (req, res) => {
    const existing = await Task.findById(req.params.id);
    if (!existing) {
      throw new ApiError(404, 'Task not found');
    }

    const isManagerOrAdmin = [ROLES.ADMIN, ROLES.SALES_MANAGER].includes(req.user.role);
    const isParticipant =
      String(existing.assignee) === String(req.user._id) ||
      String(existing.assignedBy) === String(req.user._id);

    if (!isManagerOrAdmin && !isParticipant) {
      throw new ApiError(403, 'You are not permitted to update this task');
    }

    const updates = { ...req.body };
    if (updates.status === 'Completed' && existing.status !== 'Completed') {
      updates.completedAt = new Date();
    } else if (updates.status && updates.status !== 'Completed') {
      updates.completedAt = null;
    }

    const updated = await Task.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    })
      .populate('assignee', 'name email role')
      .populate('assignedBy', 'name email')
      .populate('company', 'name intentScore intentLevel')
      .populate('lead', 'title status');

    if (updates.status && updates.status !== existing.status && existing.assignedBy && String(existing.assignedBy) !== String(req.user._id)) {
      await NotificationService.createAndEmit({
        recipient: existing.assignedBy,
        type: 'TASK_UPDATED',
        title: `Task updated: ${updated.title}`,
        message: `${req.user.name} marked the task as ${updated.status}.`,
        relatedModel: 'Task',
        relatedId: updated._id,
      });
    }

    res.json({ success: true, data: { task: updated } });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const existing = await Task.findById(req.params.id);
    if (!existing) {
      throw new ApiError(404, 'Task not found');
    }
    const isManagerOrAdmin = [ROLES.ADMIN, ROLES.SALES_MANAGER].includes(req.user.role);
    const isCreator = String(existing.assignedBy) === String(req.user._id);
    if (!isManagerOrAdmin && !isCreator) {
      throw new ApiError(403, 'Only admins, managers, or the task creator can delete this task');
    }

    await existing.deleteOne();
    res.json({ success: true, data: { deletedId: req.params.id } });
  })
);

module.exports = router;
