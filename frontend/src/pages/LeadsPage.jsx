import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, MessageSquarePlus } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { LEAD_PRIORITIES, LEAD_STATUSES, ROLES } from '../utils/constants';

const EMPTY_FORM = {
  title: '',
  company: '',
  contact: '',
  source: 'Website',
  owner: '',
  status: 'New',
  priority: 'Medium',
  estimatedValue: 0,
  notes: '',
};

export default function LeadsPage() {
  const { user } = useAuth();
  const canEdit = [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP].includes(user?.role);

  const [leads, setLeads] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: '', priority: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [noteLead, setNoteLead] = useState(null);
  const [noteText, setNoteText] = useState('');

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/leads', { params: { ...filters, limit: 50 } });
      setLeads(data.items);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  useEffect(() => {
    Promise.all([
      apiRequest('/companies', { params: { limit: 100 } }),
      apiRequest('/contacts', { params: { limit: 100 } }),
      apiRequest('/users/assignees'),
    ])
      .then(([compData, ctData, userData]) => {
        setCompanies(compData.items || []);
        setContacts(ctData.items || []);
        setAssignees(userData.users || []);
      })
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      company: companies[0]?._id || '',
      owner: user?._id || '',
    });
    setModalOpen(true);
  };

  const openEdit = (lead) => {
    setEditingId(lead._id);
    setForm({
      title: lead.title || '',
      company: lead.company?._id || '',
      contact: lead.contact?._id || '',
      source: lead.source || 'Website',
      owner: lead.owner?._id || '',
      status: lead.status || 'New',
      priority: lead.priority || 'Medium',
      estimatedValue: lead.estimatedValue || 0,
      notes: lead.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        contact: form.contact || null,
        owner: form.owner || null,
        estimatedValue: Number(form.estimatedValue) || 0,
      };
      if (editingId) {
        await apiRequest(`/leads/${editingId}`, { method: 'PATCH', body: payload });
      } else {
        await apiRequest('/leads', { method: 'POST', body: payload });
      }
      setModalOpen(false);
      loadLeads();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (leadId, status) => {
    try {
      await apiRequest(`/leads/${leadId}`, { method: 'PATCH', body: { status } });
      loadLeads();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteLead || !noteText.trim()) return;
    try {
      await apiRequest(`/leads/${noteLead._id}/notes`, {
        method: 'POST',
        body: { text: noteText.trim() },
      });
      setNoteLead(null);
      setNoteText('');
      loadLeads();
    } catch (err) {
      setError(err.message);
    }
  };

  const companyContacts = contacts.filter((c) => c.company?._id === form.company);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Leads Pipeline</h1>
          <p className="text-sm text-slate-600">
            Track opportunities from New through Converted or Lost.
          </p>
        </div>
        {canEdit ? (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Lead</span>
          </button>
        ) : null}
      </div>

      <search className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search
              className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search leads"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search lead title, source, notes..."
              className="min-h-10 w-full rounded-lg border border-slate-300 pr-3 pl-9 text-sm"
            />
          </div>
          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm"
          >
            <option value="">All Statuses</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
            className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm"
          >
            <option value="">All Priorities</option>
            {LEAD_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </search>

      {error ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div tabIndex={0} role="region" aria-label="Leads table" className="table-wrapper">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Opportunity</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Value</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Loading leads...
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No leads found.
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{lead.title}</div>
                      <div className="text-xs text-slate-500">
                        {lead.contact?.name ? `${lead.contact.name} · ` : ''}
                        {lead.source}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {lead.company ? (
                        <Link
                          to={`/companies/${lead.company._id}`}
                          className="font-medium text-blue-600 hover:underline"
                        >
                          {lead.company.name}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {canEdit ? (
                        <select
                          aria-label={`Change stage for ${lead.title}`}
                          value={lead.status}
                          onChange={(e) => handleQuickStatus(lead._id, e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium"
                        >
                          {LEAD_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <StatusBadge value={lead.status} />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={lead.priority} />
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      ${(lead.estimatedValue || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{lead.owner?.name || 'Unassigned'}</td>
                    <td className="px-4 py-3 text-right">
                      {canEdit ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setNoteLead(lead);
                              setNoteText('');
                            }}
                            aria-label={`Add note to ${lead.title}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(lead)}
                            aria-label={`Edit ${lead.title}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Lead Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Lead' : 'Create Lead'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="lead-title" className="mb-1 block text-sm font-medium text-slate-700">
              Opportunity title *
            </label>
            <input
              id="lead-title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lead-company" className="mb-1 block text-sm font-medium text-slate-700">
                Company *
              </label>
              <select
                id="lead-company"
                required
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value, contact: '' })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                <option value="">Select company...</option>
                {companies.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="lead-contact" className="mb-1 block text-sm font-medium text-slate-700">
                Contact (optional)
              </label>
              <select
                id="lead-contact"
                value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                <option value="">None</option>
                {companyContacts.map((ct) => (
                  <option key={ct._id} value={ct._id}>
                    {ct.name} ({ct.jobTitle || ct.email})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="lead-status" className="mb-1 block text-sm font-medium text-slate-700">
                Stage
              </label>
              <select
                id="lead-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="lead-priority" className="mb-1 block text-sm font-medium text-slate-700">
                Priority
              </label>
              <select
                id="lead-priority"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                {LEAD_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="lead-val" className="mb-1 block text-sm font-medium text-slate-700">
                Est. Value ($)
              </label>
              <input
                id="lead-val"
                type="number"
                min={0}
                value={form.estimatedValue}
                onChange={(e) => setForm({ ...form, estimatedValue: e.target.value })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lead-source" className="mb-1 block text-sm font-medium text-slate-700">
                Source
              </label>
              <input
                id="lead-source"
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="lead-owner" className="mb-1 block text-sm font-medium text-slate-700">
                Owner
              </label>
              <select
                id="lead-owner"
                value={form.owner}
                onChange={(e) => setForm({ ...form, owner: e.target.value })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                <option value="">Unassigned</option>
                {assignees.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="lead-notes" className="mb-1 block text-sm font-medium text-slate-700">
              Notes
            </label>
            <textarea
              id="lead-notes"
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-10 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-10 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Lead'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Note Modal */}
      <Modal
        open={Boolean(noteLead)}
        onClose={() => setNoteLead(null)}
        title={`Add Follow-up Note: ${noteLead?.title || ''}`}
      >
        <form onSubmit={handleAddNote} className="space-y-4">
          {noteLead?.notes ? (
            <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <div className="font-semibold text-slate-700">Latest note:</div>
              <p className="mt-1">{noteLead.notes}</p>
            </div>
          ) : null}
          <div>
            <label htmlFor="lead-followup-note" className="mb-1 block text-sm font-medium text-slate-700">
              New note *
            </label>
            <textarea
              id="lead-followup-note"
              required
              rows={3}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Log call outcome or next follow-up action..."
              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setNoteLead(null)}
              className="min-h-10 rounded-lg border border-slate-200 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-10 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Save Note
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
