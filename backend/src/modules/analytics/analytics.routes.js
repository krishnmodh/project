const express = require('express');
const Company = require('../companies/company.model');
const Contact = require('../contacts/contact.model');
const Lead = require('../leads/lead.model');
const Activity = require('../activities/activity.model');
const Campaign = require('../campaigns/campaign.model');
const CampaignAccount = require('../campaigns/campaignAccount.model');
const Task = require('../tasks/task.model');
const asyncHandler = require('../../utils/asyncHandler');
const { authenticate } = require('../../middleware/auth');
const { LEAD_STATUSES, INTENT_LEVELS, TASK_STATUSES } = require('../../constants/domain');

const router = express.Router();
router.use(authenticate);

router.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const activeCompanyFilter = { status: { $ne: 'Archived' } };

    const [
      totalCompanies,
      totalContacts,
      totalLeads,
      highIntentCount,
      activeCampaignsCount,
      leadsByStatusAgg,
      intentAgg,
      taskAgg,
      highIntentCompanies,
      recentActivities,
      campaigns,
    ] = await Promise.all([
      Company.countDocuments(activeCompanyFilter),
      Contact.countDocuments(),
      Lead.countDocuments(),
      Company.countDocuments({ ...activeCompanyFilter, intentLevel: INTENT_LEVELS.HIGH }),
      Campaign.countDocuments({ status: 'Active' }),
      Lead.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalValue: { $sum: '$estimatedValue' },
          },
        },
      ]),
      Company.aggregate([
        { $match: activeCompanyFilter },
        { $group: { _id: '$intentLevel', count: { $sum: 1 } } },
      ]),
      Task.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Company.find({ ...activeCompanyFilter, intentScore: { $gte: 40 } })
        .populate('owner', 'name email')
        .sort('-intentScore -lastActivityAt')
        .limit(8)
        .lean(),
      Activity.find()
        .populate('company', 'name industry intentScore intentLevel')
        .sort('-occurredAt')
        .limit(10)
        .lean(),
      Campaign.find().sort('-createdAt').limit(6).lean(),
    ]);

    const leadsMap = new Map(leadsByStatusAgg.map((r) => [r._id, r]));
    const leadsByStatus = LEAD_STATUSES.map((status) => ({
      status,
      count: leadsMap.get(status)?.count || 0,
      totalValue: leadsMap.get(status)?.totalValue || 0,
    }));

    const intentDistribution = {
      Low: 0,
      Medium: 0,
      High: 0,
    };
    for (const row of intentAgg) {
      if (row._id in intentDistribution) {
        intentDistribution[row._id] = row.count;
      }
    }

    const taskSummary = {};
    for (const status of TASK_STATUSES) {
      taskSummary[status] = 0;
    }
    for (const row of taskAgg) {
      if (row._id in taskSummary) {
        taskSummary[row._id] = row.count;
      }
    }

    // Compute campaign performance metrics from real CampaignAccount & Lead data
    const campaignPerformance = await Promise.all(
      campaigns.map(async (campaign) => {
        const accounts = await CampaignAccount.find({ campaign: campaign._id })
          .populate('company', 'intentScore intentLevel')
          .lean();
        const companyIds = accounts.map((a) => a.company?._id).filter(Boolean);
        const targetedAccountsCount = accounts.length;
        const highIntentAccountsCount = accounts.filter(
          (a) => a.company?.intentLevel === INTENT_LEVELS.HIGH
        ).length;
        const averageIntentScore = targetedAccountsCount
          ? Math.round(
              accounts.reduce((s, a) => s + (a.company?.intentScore || 0), 0) /
                targetedAccountsCount
            )
          : 0;
        const convertedLeadsCount = companyIds.length
          ? await Lead.countDocuments({ company: { $in: companyIds }, status: 'Converted' })
          : 0;

        return {
          _id: campaign._id,
          name: campaign.name,
          status: campaign.status,
          targetedAccountsCount,
          highIntentAccountsCount,
          averageIntentScore,
          convertedLeadsCount,
        };
      })
    );

    const pipelineValue = leadsByStatus
      .filter((s) => s.status !== 'Lost')
      .reduce((sum, s) => sum + s.totalValue, 0);

    const convertedCount = leadsByStatus.find((s) => s.status === 'Converted')?.count || 0;
    const conversionRate = totalLeads > 0 ? Math.round((convertedCount / totalLeads) * 100) : 0;

    res.json({
      success: true,
      data: {
        totals: {
          companies: totalCompanies,
          contacts: totalContacts,
          leads: totalLeads,
          highIntentCompanies: highIntentCount,
          activeCampaigns: activeCampaignsCount,
          pendingTasks: (taskSummary.Pending || 0) + (taskSummary['In Progress'] || 0),
          completedTasks: taskSummary.Completed || 0,
          pipelineValue,
          conversionRate,
        },
        leadsByStatus,
        intentDistribution,
        taskSummary,
        highIntentCompanies,
        recentActivities,
        campaignPerformance,
      },
    });
  })
);

module.exports = router;
