import { useEffect, useState } from 'react';
import { Building2, Plus, Edit2, Trash2, Users, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency } from '../utils/format';

const EMPTY = { name: '', code: '', description: '', manager: '', budget: 0 };

export default function Departments() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const deptRes = await api.get('/departments');
      setDepartments(deptRes.data.data || []);
      if (isAdmin) {
        const empRes = await api.get('/employees');
        setEmployees(empRes.data.data || []);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load departments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isAdmin]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditing(dept);
    setForm({
      name: dept.name,
      code: dept.code,
      description: dept.description || '',
      manager: dept.manager?._id || '',
      budget: dept.budget || 0,
    });
    setModalOpen(true);
  };

  const handleViewEmployees = async (dept) => {
    try {
      const { data } = await api.get(`/departments/${dept._id}`);
      setDetail(data.data);
    } catch {
      toast.error('Failed to load department details');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/departments/${editing._id}`, form);
        toast.success('Department updated');
      } else {
        await api.post('/departments', form);
        toast.success('Department created');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dept) => {
    if (!window.confirm(`Delete department "${dept.name}"? Employees in this department will become unassigned.`)) return;
    try {
      await api.delete(`/departments/${dept._id}`);
      toast.success('Department deleted');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Department Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Organize teams, assign managers, and view department rosters.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" /> New Department
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-16 text-center text-slate-400">Loading departments...</div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {departments.map((dept) => (
            <div
              key={dept._id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{dept.name}</h3>
                      <span className="font-mono text-xs font-semibold text-slate-400">{dept.code}</span>
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(dept)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(dept)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="mt-3 text-sm text-slate-600 line-clamp-2">
                  {dept.description || 'No description added yet.'}
                </p>

                <div className="mt-4 space-y-2 rounded-lg bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <UserCheck className="h-3.5 w-3.5" /> Manager
                    </span>
                    <span className="font-semibold text-slate-800">
                      {dept.manager?.name || 'Not assigned'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <Users className="h-3.5 w-3.5" /> Headcount
                    </span>
                    <span className="font-semibold text-slate-800">
                      {dept.employeeCount} employee{dept.employeeCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  {isAdmin && dept.budget > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Annual Budget</span>
                      <span className="font-semibold text-emerald-700">{formatCurrency(dept.budget)}</span>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleViewEmployees(dept)}
                className="mt-4 w-full rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 transition"
              >
                View Department Roster →
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Department Roster Modal */}
      <Modal
        isOpen={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={`${detail?.name || ''} (${detail?.code || ''})`}
        subtitle={`Manager: ${detail?.manager?.name || 'Not assigned'} • ${detail?.employees?.length || 0} member(s)`}
      >
        {detail?.employees?.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">No employees assigned to this department yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {detail?.employees?.map((emp) => (
              <div key={emp._id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {emp.name}{' '}
                    <span className="ml-1 font-mono text-xs font-normal text-slate-400">{emp.employeeId}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {emp.designation} • {emp.email}
                  </p>
                </div>
                <StatusBadge value={emp.status} />
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Department' : 'Create Department'}
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Department Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Operations"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Code *</label>
              <input
                required
                maxLength={10}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="OPS"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Department Manager</label>
            <select
              value={form.manager}
              onChange={(e) => setForm({ ...form, manager: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
            >
              <option value="">No Manager Assigned</option>
              {employees.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.name} ({e.employeeId}) — {e.designation}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Annual Budget (INR)</label>
            <input
              type="number"
              min="0"
              value={form.budget}
              onChange={(e) => setForm({ ...form, budget: Number(e.target.value) || 0 })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Department'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
