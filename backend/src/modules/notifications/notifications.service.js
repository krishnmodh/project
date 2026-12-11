const Notification = require('./notification.model');
const User = require('../users/user.model');
const { emitToUser } = require('../../config/socket');
const { ROLES } = require('../../constants/domain');

async function createAndEmit({ recipient, type, title, message, relatedModel = null, relatedId = null }) {
  if (!recipient) return null;

  const notification = await Notification.create({
    recipient,
    type,
    title,
    message,
    relatedModel,
    relatedId,
  });

  emitToUser(recipient, 'notification:new', notification.toObject());
  return notification;
}

/**
 * Notifies the company's assigned owner (or active sales team if unassigned)
 * when a company crosses into High Intent (>= 70).
 */
async function notifyHighIntent(company, score) {
  let recipientIds = [];

  if (company.owner) {
    recipientIds = [company.owner];
  } else {
    const salesUsers = await User.find({
      isActive: true,
      role: { $in: [ROLES.SALES_REP, ROLES.SALES_MANAGER] },
    }).select('_id');
    recipientIds = salesUsers.map((u) => u._id);

    if (recipientIds.length === 0) {
      const admins = await User.find({ isActive: true, role: ROLES.ADMIN }).select('_id');
      recipientIds = admins.map((u) => u._id);
    }
  }

  const uniqueIds = [...new Set(recipientIds.map((id) => String(id)))];
  const notifications = await Promise.all(
    uniqueIds.map((recipientId) =>
      createAndEmit({
        recipient: recipientId,
        type: 'HIGH_INTENT',
        title: `High Intent Alert: ${company.name}`,
        message: `${company.name} reached an intent score of ${score}/100 (High Intent). Follow up now.`,
        relatedModel: 'Company',
        relatedId: company._id,
      })
    )
  );

  return notifications;
}

module.exports = {
  createAndEmit,
  notifyHighIntent,
};
