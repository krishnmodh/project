export const ROLES = {
  ADMIN: 'Admin',
  SALES_MANAGER: 'Sales Manager',
  SALES_REP: 'Sales Representative',
  MARKETING_MANAGER: 'Marketing Manager',
};

export const ALL_ROLES = Object.values(ROLES);
export const COMPANY_SIZES = ['Startup', 'Small', 'Medium', 'Enterprise'];
export const COMPANY_STATUSES = ['Prospect', 'Active', 'Customer', 'Inactive', 'Archived'];
export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Converted',
  'Lost',
];
export const LEAD_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const INTENT_LEVELS = ['Low', 'Medium', 'High'];
export const CAMPAIGN_STATUSES = ['Draft', 'Active', 'Paused', 'Completed'];
export const TASK_STATUSES = ['Pending', 'In Progress', 'Completed', 'Cancelled'];
export const TASK_PRIORITIES = ['Low', 'Medium', 'High'];

export const ACTIVITY_LABELS = {
  homepage_visit: 'Homepage Visit (+5)',
  product_visit: 'Product Page Visit (+10)',
  pricing_visit: 'Pricing Page Visit (+20)',
  brochure_download: 'Brochure Download (+15)',
  contact_form_submission: 'Contact Form Submission (+30)',
  repeated_visit: 'Repeated Visit (+10)',
};
