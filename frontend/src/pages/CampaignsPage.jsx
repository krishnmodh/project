import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Users } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { CAMPAIGN_STATUSES, COMPANY_SIZES, INTENT_LEVELS, ROLES } from '../utils/constants';

export default function CampaignsPage() {
  const { user } = useAuth();
  const canManage = [ROLES.ADMIN, ROLES.MARKETING_MANAGER].includes(user?.role);

  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    status: 'Active',
    industriesText: 'Jewellery',
    sizes: ['Medium', 'Enterprise'],
    intentLevels: ['Medium', 'High'],
    minIntentScore: 40,
    autoPopulate: true,
  });
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/campaigns', { params: { limit: 50 } });
      setCampaigns(data.items);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  const toggleItem = (arr, item) =>
    arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];

  const buildCriteria = () => ({
    industries: form.industriesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    sizes: form.sizes,
    intentLevels: form.intentLevels,
    minIntentScore: Number(form.minIntentScore) || 0,
  });

  const handlePreviewAudience = async () => {
    setError('');
    try {
      const data = await apiRequest('/campaigns/preview-audience', {
        method: 'POST',
        body: buildCriteria(),
      });
      setPreview(data.companies);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiRequest('/campaigns', {
        method: 'POST',
        body: {
          name: form.name,
          description: form.description,
          status: form.status,
          targetCriteria: buildCriteria(),
          autoPopulate: form.autoPopulate,
        },
      });
      setModalOpen(false);
      setPreview(null);
      loadCampaigns();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Marketing Campaigns</h1>
          <p className="text-sm text-slate-600">
            Target accounts by industry, company size, and buying intent score.
          </p>
        </div>
        {canManage ? (
          <button
            type="button"
            onClick={() => {
              setPreview(null);
              setModalOpen(true);
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Campaign</span>
          </button>
        ) : null}
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading campaigns...</div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No campaigns yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {campaigns.map((camp) => (
            <article
              key={camp._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <Link
                    to={`/campaigns/${camp._id}`}
                    className="text-lg font-semibold text-slate-900 hover:text-blue-600"
                  >
                    {camp.name}
                  </Link>
                  <StatusBadge value={camp.status} />
                </div>
                {camp.description ? (
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">{camp.description}</p>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600">
                  {camp.targetCriteria?.industries?.length ? (
                    <span className="rounded bg-slate-100 px-2 py-1">
                      Industries: {camp.targetCriteria.industries.join(', ')}
                    </span>
                  ) : null}
                  {camp.targetCriteria?.intentLevels?.length ? (
                    <span className="rounded bg-slate-100 px-2 py-1">
                      Intent: {camp.targetCriteria.intentLevels.join(', ')}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {camp.targetedAccountsCount || 0} Target Account(s)
                </span>
                <Link
                  to={`/campaigns/${camp._id}`}
                  className="font-semibold text-blue-600 hover:underline"
                >
                  View Performance →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Marketing Campaign"
        maxWidth="700px"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="camp-name" className="mb-1 block text-sm font-medium text-slate-700">
                Campaign name *
              </label>
              <input
                id="camp-name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Jewellery ERP Promotion"
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="camp-status" className="mb-1 block text-sm font-medium text-slate-700">
                Status
              </label>
              <select
                id="camp-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                {CAMPAIGN_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="camp-desc" className="mb-1 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="camp-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
            />
          </div>

          <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <legend className="px-1 text-xs font-semibold text-slate-600 uppercase">
              Target Audience Criteria
            </legend>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="camp-ind" className="mb-1 block text-xs font-medium text-slate-700">
                  Industries (comma-separated)
                </label>
                <input
                  id="camp-ind"
                  value={form.industriesText}
                  onChange={(e) => setForm({ ...form, industriesText: e.target.value })}
                  placeholder="Jewellery, Manufacturing"
                  className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="camp-min-score" className="mb-1 block text-xs font-medium text-slate-700">
                  Minimum Intent Score (0–100)
                </label>
                <input
                  id="camp-min-score"
                  type="number"
                  min={0}
                  max={100}
                  value={form.minIntentScore}
                  onChange={(e) => setForm({ ...form, minIntentScore: e.target.value })}
                  className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 text-xs font-medium text-slate-700">Company Sizes</div>
              <div className="flex flex-wrap gap-3">
                {COMPANY_SIZES.map((sz) => (
                  <label key={sz} className="inline-flex items-center gap-1.5 text-sm">
                    <input
                      type="checkbox"
                      checked={form.sizes.includes(sz)}
                      onChange={() => setForm({ ...form, sizes: toggleItem(form.sizes, sz) })}
                      className="h-4 w-4 accent-blue-600"
                    />
                    {sz}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 text-xs font-medium text-slate-700">Intent Levels</div>
              <div className="flex flex-wrap gap-3">
                {INTENT_LEVELS.map((lvl) => (
                  <label key={lvl} className="inline-flex items-center gap-1.5 text-sm">
                    <input
                      type="checkbox"
                      checked={form.intentLevels.includes(lvl)}
                      onChange={() =>
                        setForm({ ...form, intentLevels: toggleItem(form.intentLevels, lvl) })
                      }
                      className="h-4 w-4 accent-blue-600"
                    />
                    {lvl}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.autoPopulate}
                  onChange={(e) => setForm({ ...form, autoPopulate: e.target.checked })}
                  className="h-4 w-4 accent-blue-600"
                />
                Automatically enroll matching companies
              </label>
              <button
                type="button"
                onClick={handlePreviewAudience}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Preview Matching Audience
              </button>
            </div>

            {preview ? (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-slate-700">
                <div className="font-semibold text-blue-900">
                  Matched {preview.length} company(ies):
                </div>
                {preview.length > 0 ? (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {preview.map((c) => (
                      <span key={c._id} className="rounded bg-white px-2 py-0.5 font-medium">
                        {c.name} ({c.intentScore})
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </fieldset>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-10 rounded-lg border border-slate-200 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-10 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? 'Creating...' : 'Create Campaign'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
