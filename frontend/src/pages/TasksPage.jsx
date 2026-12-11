import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { TASK_PRIORITIES, TASK_STATUSES } from '../utils/constants';

export default function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [myTasksOnly, setMyTasksOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    assignee: '',
    priority: 'Medium',
    dueDate: '',
    company: '',
  });
  const [saving, setSaving] = useState(false);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/tasks', {
        params: {
          myTasks: myTasksOnly ? 'true' : undefined,
          status: statusFilter,
          limit: 50,
        },
      });
      setTasks(data.items);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [myTasksOnly, statusFilter]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    Promise.all([
      apiRequest('/companies', { params: { limit: 100 } }),
      apiRequest('/users/assignees'),
    ])
      .then(([compData, userData]) => {
        setCompanies(compData.items || []);
        setAssignees(userData.users || []);
      })
      .catch(() => {});
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiRequest('/tasks', {
        method: 'POST',
        body: {
          title: form.title,
          description: form.description,
          assignee: form.assignee || user?._id,
          priority: form.priority,
          dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
          company: form.company || null,
        },
      });
      setModalOpen(false);
      setForm({ title: '', description: '', assignee: '', priority: 'Medium', dueDate: '', company: '' });
      loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (taskId, status) => {
    try {
      await apiRequest(`/tasks/${taskId}`, { method: 'PATCH', body: { status } });
      loadTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Follow-up Tasks</h1>
          <p className="text-sm text-slate-600">Assign and complete sales follow-ups.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm((f) => ({ ...f, assignee: user?._id || '' }));
            setModalOpen(true);
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Task</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={myTasksOnly}
            onChange={(e) => setMyTasksOnly(e.target.checked)}
            className="h-4 w-4 accent-blue-600"
          />
          Assigned to me only
        </label>
        <select
          aria-label="Filter tasks by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm"
        >
          <option value="">All Statuses</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="space-y-3">
        {loading ? (
          <div className="py-10 text-center text-sm text-slate-500">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No tasks match your filters.
          </div>
        ) : (
          tasks.map((task) => (
            <div
              key={task._id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-sm font-semibold ${
                      task.status === 'Completed' ? 'text-slate-400 line-through' : 'text-slate-900'
                    }`}
                  >
                    {task.title}
                  </span>
                  <StatusBadge value={task.status} />
                  <StatusBadge value={task.priority} />
                </div>
                {task.description ? (
                  <p className="mt-1 text-xs text-slate-600">{task.description}</p>
                ) : null}
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                  <span>Assignee: {task.assignee?.name || 'Unassigned'}</span>
                  {task.company ? (
                    <Link to={`/companies/${task.company._id}`} className="text-blue-600 hover:underline">
                      Account: {task.company.name}
                    </Link>
                  ) : null}
                  {task.dueDate ? (
                    <span>Due: {new Date(task.dueDate).toLocaleDateString()}</span>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label={`Status for ${task.title}`}
                  value={task.status}
                  onChange={(e) => handleStatusChange(task._id, e.target.value)}
                  className="min-h-9 rounded-lg border border-slate-200 px-2.5 text-xs font-medium"
                >
                  {TASK_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {task.status !== 'Completed' ? (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(task._id, 'Completed')}
                    aria-label={`Mark ${task.title} completed`}
                    className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Done
                  </button>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Follow-up Task">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="task-title" className="mb-1 block text-sm font-medium text-slate-700">
              Task title *
            </label>
            <input
              id="task-title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="task-assignee" className="mb-1 block text-sm font-medium text-slate-700">
                Assign to
              </label>
              <select
                id="task-assignee"
                value={form.assignee}
                onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                {assignees.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-company" className="mb-1 block text-sm font-medium text-slate-700">
                Related company
              </label>
              <select
                id="task-company"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                <option value="">None</option>
                {companies.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="task-priority" className="mb-1 block text-sm font-medium text-slate-700">
                Priority
              </label>
              <select
                id="task-priority"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-due" className="mb-1 block text-sm font-medium text-slate-700">
                Due date
              </label>
              <input
                id="task-due"
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="task-desc" className="mb-1 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="task-desc"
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
              className="min-h-10 rounded-lg border border-slate-200 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-10 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
            >
              {saving ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
