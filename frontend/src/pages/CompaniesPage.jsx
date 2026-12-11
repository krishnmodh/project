import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, Archive } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { COMPANY_SIZES, COMPANY_STATUSES, INTENT_LEVELS, ROLES } from '../utils/constants';

const EMPTY_FORM = {
  name: '',
  website: '',
  industry: '',
  size: 'Medium',
  location: '',
  description: '',
  status: 'Prospect',
  owner: '',
};

export default function CompaniesPage() {
  const { user } = useAuth();
  const canEdit = [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP].includes(user?.role);
  const canArchive = [ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user?.role);

  const [companies, setCompanies] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({
    search: '',
    industry: '',
    size: '',
    intentLevel: '',
    sort: '-intentScore',
    page: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/companies', { params: { ...filters, limit: 10 } });
      setCompanies(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  useEffect(() => {
    apiRequest('/users/assignees')
      .then((d) => setAssignees(d.users || []))
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, owner: user?._id || '' });
    setModalOpen(true);
  };

  const openEdit = (company) => {
    setEditingId(company._id);
    setForm({
      name: company.name || '',
      website: company.website || '',
      industry: company.industry || '',
      size: company.size || 'Medium',
      location: company.location || '',
      description: company.description || '',
      status: company.status || 'Prospect',
      owner: company.owner?._id || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { ...form, owner: form.owner || null };
      if (editingId) {
        await apiRequest(`/companies/${editingId}`, { method: 'PATCH', body: payload });
      } else {
        await apiRequest('/companies', { method: 'POST', body: payload });
      }
      setModalOpen(false);
      fetchCompanies();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (company) => {
    if (!window.confirm(`Archive "${company.name}"?`)) return;
    try {
      await apiRequest(`/companies/${company._id}?archive=true`, { method: 'DELETE' });
      fetchCompanies();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Companies & Accounts</h1>
          <p className="text-sm text-slate-600">
            Track target organizations and monitor buying intent scores.
          </p>
        </div>
        {canEdit ? (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Company</span>
          </button>
        ) : null}
      </div>

      {/* Filters */}
      <search className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search companies"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              placeholder="Search name, industry, location..."
              className="min-h-10 w-full rounded-lg border border-slate-300 pr-3 pl-9 text-sm"
            />
          </div>
          <select
            aria-label="Filter by size"
            value={filters.size}
            onChange={(e) => setFilters({ ...filters, size: e.target.value, page: 1 })}
            className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm"
          >
            <option value="">All Sizes</option>
            {COMPANY_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by intent level"
            value={filters.intentLevel}
            onChange={(e) => setFilters({ ...filters, intentLevel: e.target.value, page: 1 })}
            className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm"
          >
            <option value="">All Intent Levels</option>
            {INTENT_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl} Intent
              </option>
            ))}
          </select>
          <select
            aria-label="Sort companies"
            value={filters.sort}
            onChange={(e) => setFilters({ ...filters, sort: e.target.value, page: 1 })}
            className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm"
          >
            <option value="-intentScore">Highest Intent Score</option>
            <option value="name">Name (A–Z)</option>
            <option value="-createdAt">Newest First</option>
          </select>
        </div>
      </search>

      {error ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div tabIndex={0} role="region" aria-label="Companies list" className="table-wrapper">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Industry</th>
                <th className="px-4 py-3">Size & Location</th>
                <th className="px-4 py-3">Intent Score</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Loading companies...
                  </td>
                </tr>
              ) : companies.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No companies match your criteria.
                  </td>
                </tr>
              ) : (
                companies.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link
                        to={`/companies/${c._id}`}
                        className="font-semibold text-slate-900 hover:text-blue-600"
                      >
                        {c.name}
                      </Link>
                      {c.domain ? (
                        <div className="text-xs text-slate-500">{c.domain}</div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{c.industry}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {c.size}
                      {c.location ? ` · ${c.location}` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{c.intentScore}/100</span>
                        <StatusBadge value={c.intentLevel} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={c.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">{c.owner?.name || 'Unassigned'}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {canEdit ? (
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            aria-label={`Edit ${c.name}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                        ) : null}
                        {canArchive ? (
                          <button
                            type="button"
                            onClick={() => handleArchive(c)}
                            aria-label={`Archive ${c.name}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Archive className="h-4 w-4" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Company' : 'Add Company'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="comp-name" className="mb-1 block text-sm font-medium text-slate-700">
              Company name *
            </label>
            <input
              id="comp-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="comp-industry" className="mb-1 block text-sm font-medium text-slate-700">
                Industry *
              </label>
              <input
                id="comp-industry"
                required
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                placeholder="e.g., Jewellery, Manufacturing"
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="comp-website" className="mb-1 block text-sm font-medium text-slate-700">
                Website
              </label>
              <input
                id="comp-website"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://example.com"
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="comp-size" className="mb-1 block text-sm font-medium text-slate-700">
                Size
              </label>
              <select
                id="comp-size"
                value={form.size}
                onChange={(e) => setForm({ ...form, size: e.target.value })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                {COMPANY_SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="comp-status" className="mb-1 block text-sm font-medium text-slate-700">
                Status
              </label>
              <select
                id="comp-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                {COMPANY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="comp-location" className="mb-1 block text-sm font-medium text-slate-700">
                Location
              </label>
              <input
                id="comp-location"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="comp-owner" className="mb-1 block text-sm font-medium text-slate-700">
              Account owner
            </label>
            <select
              id="comp-owner"
              value={form.owner}
              onChange={(e) => setForm({ ...form, owner: e.target.value })}
              className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
            >
              <option value="">Unassigned</option>
              {assignees.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="comp-desc" className="mb-1 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="comp-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-10 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-10 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Company'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
