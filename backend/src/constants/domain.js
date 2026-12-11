const ROLES = Object.freeze({
  ADMIN: 'Admin',
  SALES_MANAGER: 'Sales Manager',
  SALES_REP: 'Sales Representative',
  MARKETING_MANAGER: 'Marketing Manager',
});

const ALL_ROLES = Object.freeze(Object.values(ROLES));

const COMPANY_SIZES = Object.freeze(['Startup', 'Small', 'Medium', 'Enterprise']);
const COMPANY_STATUSES = Object.freeze(['Prospect', 'Active', 'Customer', 'Inactive', 'Archived']);

const LEAD_STATUSES = Object.freeze([
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Converted',
  'Lost',
]);

const LEAD_PRIORITIES = Object.freeze(['Low', 'Medium', 'High', 'Critical']);

const ACTIVITY_WEIGHTS = Object.freeze({
  homepage_visit: 5,
  product_visit: 10,
  pricing_visit: 20,
  brochure_download: 15,
  contact_form_submission: 30,
  repeated_visit: 10,
});

const ACTIVITY_TYPES = Object.freeze(Object.keys(ACTIVITY_WEIGHTS));

const INTENT_LEVELS = Object.freeze({
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
});

const HIGH_INTENT_THRESHOLD = 70;
const MEDIUM_INTENT_THRESHOLD = 40;
const MAX_INTENT_SCORE = 100;

const CAMPAIGN_STATUSES = Object.freeze(['Draft', 'Active', 'Paused', 'Completed']);
const TASK_STATUSES = Object.freeze(['Pending', 'In Progress', 'Completed', 'Cancelled']);
const TASK_PRIORITIES = Object.freeze(['Low', 'Medium', 'High']);

module.exports = {
  ROLES,
  ALL_ROLES,
  COMPANY_SIZES,
  COMPANY_STATUSES,
  LEAD_STATUSES,
  LEAD_PRIORITIES,
  ACTIVITY_WEIGHTS,
  ACTIVITY_TYPES,
  INTENT_LEVELS,
  HIGH_INTENT_THRESHOLD,
  MEDIUM_INTENT_THRESHOLD,
  MAX_INTENT_SCORE,
  CAMPAIGN_STATUSES,
  TASK_STATUSES,
  TASK_PRIORITIES,
};
