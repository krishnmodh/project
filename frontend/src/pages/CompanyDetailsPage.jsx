import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Globe, MapPin, Sparkles, Activity } from 'lucide-react';
import { apiRequest } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { ACTIVITY_LABELS } from '../utils/constants';

export default function CompanyDetailsPage() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [aiSummary, setAiSummary] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const loadCompany = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/companies/${id}`);
      setDetail(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCompany();
  }, [loadCompany]);

  const generateAiSummary = async () => {
    setAiLoading(true);
    try {
      const data = await apiRequest(`/ai/company-summary/${id}`, { method: 'POST' });
      setAiSummary(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading company profile...</div>;
  }

  if (error || !detail) {
    return (
      <div className="space-y-4">
        <Link to="/companies" className="inline-flex items-center gap-2 text-sm text-blue-600 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Companies
        </Link>
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error || 'Company not found'}
        </div>
      </div>
    );
  }

  const { company, contacts, leads, activities } = detail;

  return (
    <div className="space-y-6">
      <Link to="/companies" className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Companies
      </Link>

      {/* Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">{company.name}</h1>
              <StatusBadge value={company.status} />
              <StatusBadge value={company.intentLevel} prefix="Intent: " />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <span>{company.industry}</span>
              <span>· {company.size}</span>
              {company.location ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {company.location}
                </span>
              ) : null}
              {company.website ? (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  {company.domain || company.website}
                </a>
              ) : null}
            </div>
            {company.description ? (
              <p className="mt-3 max-w-2xl text-sm text-slate-600">{company.description}</p>
            ) : null}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-center">
            <div className="text-xs font-semibold text-slate-500 uppercase">Buying Intent Score</div>
            <div className="mt-1 text-3xl font-extrabold text-slate-900">
              {company.intentScore}
              <span className="text-base font-normal text-slate-500">/100</span>
            </div>
            <div className="mt-1 h-2 w-36 overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full ${
                  company.intentScore >= 70
                    ? 'bg-rose-600'
                    : company.intentScore >= 40
                      ? 'bg-amber-500'
                      : 'bg-slate-500'
                }`}
                style={{ width: `${company.intentScore}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="text-xs text-slate-500">
            Account Owner: <span className="font-semibold text-slate-800">{company.owner?.name || 'Unassigned'}</span>
          </div>
          <button
            type="button"
            onClick={generateAiSummary}
            disabled={aiLoading}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{aiLoading ? 'Generating...' : 'Generate AI Account Summary'}</span>
          </button>
        </div>

        {aiSummary ? (
          <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-slate-800">
            <div className="mb-1 flex items-center justify-between text-xs font-semibold text-indigo-700 uppercase">
              <span>Account Intelligence Summary</span>
              <span>{aiSummary.mode}</span>
            </div>
            <p className="whitespace-pre-line">{aiSummary.summary}</p>
          </div>
        ) : null}
      </div>

      {/* Contacts & Leads */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Contacts ({contacts.length})</h2>
            <Link to="/contacts" className="text-xs font-semibold text-blue-600 hover:underline">
              Manage Contacts
            </Link>
          </div>
          {contacts.length === 0 ? (
            <p className="text-sm text-slate-500">No contacts linked to this company.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {contacts.map((ct) => (
                <div key={ct._id} className="py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">{ct.name}</span>
                    <span className="text-xs text-slate-500">{ct.jobTitle}</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {ct.email} {ct.phone ? `· ${ct.phone}` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Leads ({leads.length})</h2>
            <Link to="/leads" className="text-xs font-semibold text-blue-600 hover:underline">
              Manage Leads
            </Link>
          </div>
          {leads.length === 0 ? (
            <p className="text-sm text-slate-500">No sales leads for this company yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {leads.map((lead) => (
                <div key={lead._id} className="flex items-center justify-between py-2.5">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{lead.title}</div>
                    <div className="text-xs text-slate-500">
                      ${(lead.estimatedValue || 0).toLocaleString()} · Owner: {lead.owner?.name || 'Unassigned'}
                    </div>
                  </div>
                  <StatusBadge value={lead.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Activity Timeline */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Activity className="h-4 w-4 text-blue-600" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">
            Tracked Website Activity Timeline ({activities.length})
          </h2>
        </div>
        {activities.length === 0 ? (
          <p className="text-sm text-slate-500">
            No activities tracked yet. Open the Demonstration Website and simulate visits for {company.name}.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {activities.map((act) => (
              <div key={act._id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <span className="font-medium text-slate-900">
                    {ACTIVITY_LABELS[act.eventType] || act.eventType}
                  </span>
                  {act.pageTitle ? (
                    <span className="ml-2 text-xs text-slate-500">({act.pageTitle})</span>
                  ) : null}
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="rounded bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">
                    +{act.pointsAwarded} pts
                  </span>
                  <span>{new Date(act.occurredAt).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
