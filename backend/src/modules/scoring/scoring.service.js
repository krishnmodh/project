const Activity = require('../activities/activity.model');
const Company = require('../companies/company.model');
const NotificationService = require('../notifications/notifications.service');
const {
  ACTIVITY_WEIGHTS,
  INTENT_LEVELS,
  HIGH_INTENT_THRESHOLD,
  MEDIUM_INTENT_THRESHOLD,
  MAX_INTENT_SCORE,
} = require('../../constants/domain');

function classifyIntentLevel(score) {
  if (score >= HIGH_INTENT_THRESHOLD) return INTENT_LEVELS.HIGH;
  if (score >= MEDIUM_INTENT_THRESHOLD) return INTENT_LEVELS.MEDIUM;
  return INTENT_LEVELS.LOW;
}

function calculateIntentScoreFromActivities(activities = []) {
  const raw = activities.reduce((sum, activity) => {
    const points = ACTIVITY_WEIGHTS[activity.eventType] || 0;
    return sum + points;
  }, 0);
  return Math.min(MAX_INTENT_SCORE, raw);
}

/**
 * Authoritatively recalculates a company's buying intent score from all stored
 * activities, caps it at 100, updates its intent level, and triggers a
 * real-time alert when the company crosses the High Intent threshold (>= 70).
 */
async function recalculateCompanyIntent(companyId) {
  const company = await Company.findById(companyId);
  if (!company) return null;

  const activities = await Activity.find({ company: company._id })
    .select('eventType occurredAt')
    .sort('-occurredAt')
    .lean();

  const previousScore = company.intentScore || 0;
  const newScore = calculateIntentScoreFromActivities(activities);
  const newLevel = classifyIntentLevel(newScore);

  company.intentScore = newScore;
  company.intentLevel = newLevel;
  if (activities.length > 0) {
    company.lastActivityAt = activities[0].occurredAt;
  }
  await company.save();

  const crossedHighIntent =
    previousScore < HIGH_INTENT_THRESHOLD && newScore >= HIGH_INTENT_THRESHOLD;

  if (crossedHighIntent) {
    await NotificationService.notifyHighIntent(company, newScore);
  }

  return {
    companyId: company._id,
    previousScore,
    newScore,
    newLevel,
    crossedHighIntent,
  };
}

module.exports = {
  classifyIntentLevel,
  calculateIntentScoreFromActivities,
  recalculateCompanyIntent,
};
