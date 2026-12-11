import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Users,
  TrendingUp,
  Flame,
  CheckSquare,
  Megaphone,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { useSocket } from '../context/SocketContext';
import StatusBadge from '../components/StatusBadge';
import { ACTIVITY_LABELS } from '../utils/constants';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nlQuery, setNlQuery] = useState('');
  const [nlResult, setNlResult] = useState(null);
  const [nlLoading, setNlLoading] = useState(false);
  const { lastNotification } = useSocket();

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/analytics/dashboard');
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [lastNotification]);

  const handleNlSearch = async (e) => {
    e.preventDefault();
    if (!nlQuery.trim()) return;
    setNlLoading(true);
    try {
      const res = await apiRequest('/ai/nl-search', {
        method: 'POST',
        body: { query: nlQuery.trim() },
      });
      setNlResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setNlLoading(false);
    }
  };

  if (loading && !data) {
    return <div className="py-12 text-center text-sm text-slate-600">Loading analytics...</div>;
  }

  if (error && !data) {
    return (
      <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const { totals, leadsByStatus, intentDistribution, highIntentCompanies, recentActivities, campaignPerformance } =
    data;

  const maxLeadCount = Math.max(1, ...leadsByStatus.map((s) => s.count));

  const kpis = [
    { label: 'Total Companies', value: totals.companies, icon: Building2, color: 'text-blue-600 bg-blue-50' },
    { label: 'Contacts', value: totals.contacts, icon: Users, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Active Leads', value: totals.leads, icon: TrendingUp, color: 'text-violet-600 bg-violet-50' },
    { label: 'High-Intent Accounts', value: totals.highIntentCompanies, icon: Flame, color: 'text-rose-600 bg-rose-50' },
    { label: 'Active Campaigns', value: totals.activeCampaigns, icon: Megaphone, color: 'text-amber-600 bg-amber-50' },
    { label: 'Pending / Done Tasks', value: `${totals.pendingTasks} / ${totals.completedTasks}`, icon: CheckSquare, color: 'text-emerald-600 bg-emerald-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Intelligence Dashboard</h1>
          <p className="text-sm text-slate-600">
            Pipeline value: <span className="font-semibold text-slate-900">${totals.pipelineValue.toLocaleString()}</span> · Conversion rate:{' '}
            <span className="font-semibold text-slate-900">{totals.conversionRate}%</span>
          </p>
        </div>
        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Optional AI Natural-Language Search */}
      <section aria-label="Natural language account search" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <search>
          <form onSubmit={handleNlSearch} className="flex flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <label htmlFor="nl-search" className="sr-only">
                Search companies with natural language
              </label>
              <input
                id="nl-search"
                type="search"
                value={nlQuery}
                onChange={(e) => setNlQuery(e.target.value)}
                placeholder='Try natural-language search: "high intent jewellery companies in ahmedabad"'
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={nlLoading}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{nlLoading ? 'Searching...' : 'Smart Search'}</span>
            </button>
          </form>
        </search>

        {nlResult ? (
          <div className="mt-4 border-t border-slate-200 pt-3">
            <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
              <span>
                Matched {nlResult.companies.length} account(s) ({nlResult.mode})
              </span>
              <button
                type="button"
                onClick={() => setNlResult(null)}
                className="font-medium text-blue-600 hover:underline"
              >
                Clear results
              </button>
            </div>
            {nlResult.companies.length === 0 ? (
              <p className="text-sm text-slate-600">No matching companies found.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {nlResult.companies.map((c) => (
                  <Link
                    key={c._id}
                    to={`/companies/${c._id}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm hover:border-blue-300 hover:bg-blue-50"
                  >
                    <span className="font-medium text-slate-900">{c.name}</span>
                    <StatusBadge value={`${c.intentScore}/100`} />
                  </Link>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </section>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div>
              <div className="text-sm font-medium text-slate-500">{label}</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">{value}</div>
            </div>
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        ))}
      </div>

      {/* Pipeline & Intent Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">Leads by Pipeline Stage</h2>
          <div className="mt-4 space-y-3">
            {leadsByStatus.map((stage) => (
              <div key={stage.status} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <span>{stage.status}</span>
                  <span>
                    {stage.count} lead(s) · ${stage.totalValue.toLocaleString()}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${Math.round((stage.count / maxLeadCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">Buying Intent Breakdown</h2>
          <div className="mt-4 space-y-4">
            {[
              { level: 'High', range: '70–100', bar: 'bg-rose-600', count: intentDistribution.High },
              { level: 'Medium', range: '40–69', bar: 'bg-amber-500', count: intentDistribution.Medium },
              { level: 'Low', range: '0–39', bar: 'bg-slate-400', count: intentDistribution.Low },
            ].map((item) => {
              const pct = totals.companies
                ? Math.round((item.count / totals.companies) * 100)
                : 0;
              return (
                <div key={item.level}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800">
                      {item.level} <span className="text-xs text-slate-500">({item.range})</span>
                    </span>
                    <span className="font-semibold text-slate-900">{item.count}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${item.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Priority Accounts & Recent Activities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Top Intent Companies</h2>
            <Link to="/companies" className="text-xs font-semibold text-blue-600 hover:underline">
              View all
            </Link>
          </div>
          {highIntentCompanies.length === 0 ? (
            <p className="text-sm text-slate-500">No medium or high intent accounts yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {highIntentCompanies.map((company) => (
                <div key={company._id} className="flex items-center justify-between py-3">
                  <div>
                    <Link
                      to={`/companies/${company._id}`}
                      className="text-sm font-semibold text-slate-900 hover:text-blue-600"
                    >
                      {company.name}
                    </Link>
                    <div className="text-xs text-slate-500">
                      {company.industry} · {company.location || 'N/A'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {company.intentScore}/100
                    </span>
                    <StatusBadge value={company.intentLevel} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Recent Website Activities</h2>
          {recentActivities.length === 0 ? (
            <p className="text-sm text-slate-500">No website activities recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentActivities.map((act) => (
                <div key={act._id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-900">
                      {ACTIVITY_LABELS[act.eventType] || act.eventType}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {act.company ? (
                        <Link to={`/companies/${act.company._id}`} className="text-blue-600 hover:underline">
                          {act.company.name}
                        </Link>
                      ) : (
                        `Visitor ${act.visitorId}`
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-slate-500">
                    {new Date(act.occurredAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Campaign Performance */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Campaign Performance Summary</h2>
          <Link to="/campaigns" className="text-xs font-semibold text-blue-600 hover:underline">
            Manage campaigns
          </Link>
        </div>
        {campaignPerformance.length === 0 ? (
          <p className="text-sm text-slate-500">No campaigns created yet.</p>
        ) : (
          <div tabIndex={0} role="region" aria-label="Campaign performance table" className="table-wrapper">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2.5 pr-4">Campaign</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Targeted</th>
                  <th className="py-2.5 pr-4">High Intent</th>
                  <th className="py-2.5 pr-4">Avg Score</th>
                  <th className="py-2.5">Converted Leads</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {campaignPerformance.map((c) => (
                  <tr key={c._id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      <Link to={`/campaigns/${c._id}`} className="hover:text-blue-600">
                        {c.name}
                      </Link>
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge value={c.status} />
                    </td>
                    <td className="py-3 pr-4">{c.targetedAccountsCount}</td>
                    <td className="py-3 pr-4">{c.highIntentAccountsCount}</td>
                    <td className="py-3 pr-4">{c.averageIntentScore}/100</td>
                    <td className="py-3">{c.convertedLeadsCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
