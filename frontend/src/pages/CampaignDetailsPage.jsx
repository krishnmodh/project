import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Trash2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import { ROLES } from '../utils/constants';

export default function CampaignDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const canManage = [ROLES.ADMIN, ROLES.MARKETING_MANAGER].includes(user?.role);

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCampaign = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/campaigns/${id}`);
      setDetail(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCampaign();
  }, [loadCampaign]);

  const handleSyncCriteria = async () => {
    try {
      const data = await apiRequest(`/campaigns/${id}/accounts`, {
        method: 'POST',
        body: { useTargetCriteria: true },
      });
      setDetail((prev) => ({ ...prev, accounts: data.accounts, metrics: data.metrics }));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAccountStatus = async (accountId, status) => {
    try {
      await apiRequest(`/campaigns/${id}/accounts/${accountId}`, {
        method: 'PATCH',
        body: { status },
      });
      loadCampaign();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemoveAccount = async (accountId) => {
    try {
      await apiRequest(`/campaigns/${id}/accounts/${accountId}`, { method: 'DELETE' });
      loadCampaign();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading campaign...</div>;
  }

  if (error || !detail) {
    return (
      <div className="space-y-4">
        <Link to="/campaigns" className="inline-flex items-center gap-2 text-sm text-blue-600 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Campaigns
        </Link>
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error || 'Campaign not found'}
        </div>
      </div>
    );
  }

  const { campaign, accounts, metrics } = detail;

  return (
    <div className="space-y-6">
      <Link to="/campaigns" className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Campaigns
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">{campaign.name}</h1>
              <StatusBadge value={campaign.status} />
            </div>
            {campaign.description ? (
              <p className="mt-2 max-w-2xl text-sm text-slate-600">{campaign.description}</p>
            ) : null}
          </div>
          {canManage ? (
            <button
              type="button"
              onClick={handleSyncCriteria}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sync Matching Companies</span>
            </button>
          ) : null}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {[
            { label: 'Targeted Accounts', value: metrics.targetedAccountsCount },
            { label: 'High-Intent Accounts', value: metrics.highIntentAccountsCount },
            { label: 'Avg Intent Score', value: `${metrics.averageIntentScore}/100` },
            { label: 'Engaged Since Launch', value: metrics.engagedAccountsCount },
            { label: 'Converted Leads', value: metrics.convertedLeadsCount },
          ].map((m) => (
            <div key={m.label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-xs text-slate-500">{m.label}</div>
              <div className="mt-1 text-xl font-bold text-slate-900">{m.value}</div>
            </div>
          ))}
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Targeted Accounts ({accounts.length})
          </h2>
        </div>
        <div tabIndex={0} role="region" aria-label="Campaign target accounts" className="table-wrapper">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Industry & Size</th>
                <th className="px-4 py-3">Intent Score</th>
                <th className="px-4 py-3">Outreach Status</th>
                {canManage ? <th className="px-4 py-3 text-right">Remove</th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accounts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No companies enrolled in this campaign yet.
                  </td>
                </tr>
              ) : (
                accounts.map((row) => (
                  <tr key={row._id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {row.company ? (
                        <Link to={`/companies/${row.company._id}`} className="hover:text-blue-600">
                          {row.company.name}
                        </Link>
                      ) : (
                        'Unknown'
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {row.company?.industry} · {row.company?.size}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{row.company?.intentScore ?? 0}/100</span>
                        {row.company?.intentLevel ? (
                          <StatusBadge value={row.company.intentLevel} />
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {canManage ? (
                        <select
                          aria-label={`Outreach status for ${row.company?.name}`}
                          value={row.status}
                          onChange={(e) => handleAccountStatus(row._id, e.target.value)}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium"
                        >
                          {['Targeted', 'Contacted', 'Engaged', 'Converted'].map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <StatusBadge value={row.status} />
                      )}
                    </td>
                    {canManage ? (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveAccount(row._id)}
                          aria-label={`Remove ${row.company?.name}`}
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    ) : null}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
