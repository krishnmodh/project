const express = require('express');
const { z } = require('zod');
const Company = require('../companies/company.model');
const Activity = require('../activities/activity.model');
const Lead = require('../leads/lead.model');
const env = require('../../config/env');
const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const ApiError = require('../../utils/ApiError');

const router = express.Router();
router.use(authenticate);

async function callGemini(prompt) {
  if (!env.GEMINI_API_KEY) return null;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
    env.GEMINI_API_KEY
  )}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
}

router.post(
  '/company-summary/:id',
  asyncHandler(async (req, res) => {
    const company = await Company.findById(req.params.id).lean();
    if (!company) {
      throw new ApiError(404, 'Company not found');
    }
    const [activities, leads] = await Promise.all([
      Activity.find({ company: company._id }).sort('-occurredAt').limit(15).lean(),
      Lead.find({ company: company._id }).sort('-createdAt').limit(10).lean(),
    ]);

    const activityCounts = activities.reduce((acc, a) => {
      acc[a.eventType] = (acc[a.eventType] || 0) + 1;
      return acc;
    }, {});

    let summary = null;
    let mode = 'rule-based-fallback';

    if (env.GEMINI_API_KEY) {
      try {
        const prompt = [
          'Summarize this B2B prospect account concisely in 3 bullet points and recommend 2 concrete next actions for a sales representative.',
          `Company: ${company.name} (${company.industry}, ${company.size}, ${company.location || 'Unknown location'})`,
          `Intent Score: ${company.intentScore}/100 (${company.intentLevel})`,
          `Activity breakdown: ${JSON.stringify(activityCounts)}`,
          `Open leads: ${leads.map((l) => `${l.title} [${l.status}]`).join(', ') || 'None'}`,
        ].join('\n');
        const aiText = await callGemini(prompt);
        if (aiText) {
          summary = aiText;
          mode = 'gemini-llm';
        }
      } catch {
        // Gracefully fall back to deterministic summary if external AI call fails
      }
    }

    if (!summary) {
      const topSignals = Object.entries(activityCounts)
        .map(([k, v]) => `${k.replace(/_/g, ' ')} (${v}x)`)
        .join(', ');
      const recommendation =
        company.intentScore >= 70
          ? 'High buying intent detected. Schedule a discovery or pricing walkthrough call within 24 hours and assign a follow-up task.'
          : company.intentScore >= 40
            ? 'Moderate interest. Enroll this account in a targeted industry nurturing campaign and share a product case study.'
            : 'Early-stage awareness. Continue monitoring website engagement and enrich primary decision-maker contacts.';

      summary = [
        `${company.name} is a ${company.size.toLowerCase()} ${company.industry} account${
          company.location ? ` in ${company.location}` : ''
        } currently at ${company.intentScore}/100 (${company.intentLevel} Intent).`,
        topSignals
          ? `Recent tracked engagement signals: ${topSignals}.`
          : 'No website activity signals recorded yet.',
        `Active pipeline: ${leads.length} lead(s). Recommended next step: ${recommendation}`,
      ].join('\n\n');
    }

    res.json({
      success: true,
      data: {
        companyId: company._id,
        mode,
        summary,
      },
    });
  })
);

router.post(
  '/nl-search',
  validate({ body: z.object({ query: z.string().trim().min(2).max(300) }) }),
  asyncHandler(async (req, res) => {
    const q = req.body.query.toLowerCase();
    const extractedFilters = {};

    if (q.includes('high intent') || q.includes('hot')) extractedFilters.intentLevel = 'High';
    else if (q.includes('medium intent') || q.includes('warm')) {
      extractedFilters.intentLevel = 'Medium';
    } else if (q.includes('low intent') || q.includes('cold')) extractedFilters.intentLevel = 'Low';

    for (const size of ['Startup', 'Small', 'Medium', 'Enterprise']) {
      if (q.includes(size.toLowerCase())) {
        extractedFilters.size = size;
        break;
      }
    }

    const dbFilter = { status: { $ne: 'Archived' } };
    if (extractedFilters.intentLevel) dbFilter.intentLevel = extractedFilters.intentLevel;
    if (extractedFilters.size) dbFilter.size = extractedFilters.size;

    const stopWords = new Set([
      'show', 'find', 'me', 'all', 'companies', 'company', 'accounts', 'with',
      'in', 'from', 'high', 'medium', 'low', 'intent', 'hot', 'warm', 'cold',
      'startup', 'small', 'medium', 'enterprise', 'the', 'and', 'or',
    ]);
    const keywords = q
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !stopWords.has(w));

    if (keywords.length > 0) {
      dbFilter.$and = keywords.map((kw) => {
        const regex = new RegExp(kw, 'i');
        return { $or: [{ name: regex }, { industry: regex }, { location: regex }] };
      });
    }

    const companies = await Company.find(dbFilter)
      .populate('owner', 'name email')
      .sort('-intentScore')
      .limit(25)
      .lean();

    res.json({
      success: true,
      data: {
        mode: 'rule-based-nl-parser',
        extractedFilters: { ...extractedFilters, keywords },
        companies,
      },
    });
  })
);

module.exports = router;
