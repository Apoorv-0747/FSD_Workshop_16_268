import { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  Eye,
  Mail,
  Phone,
  Building2,
  Calendar,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDate, getInitials } from '../utils/format';

const EMPTY_FORM = {
  employeeId: '',
  name: '',
  email: '',
  password: '',
  role: 'employee',
  phone: '',
  department: '',
  designation: '',
  employmentType: 'Full-Time',
  joiningDate: new Date().toISOString().split('T')[0],
  status: 'Active',
  address: '',
  salaryStructure: {
    basic: 30000,
    hra: 9000,
    allowances: 6000,
    pfDeduction: 1800,
    taxDeduction: 1200,
    otherDeductions: 0,
  },
};

export default function Employees() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [viewEmp, setViewEmp] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, deptRes] = await Promise.all([
        api.get('/employees', {
          params: {
            ...(search && { search }),
            ...(deptFilter && { department: deptFilter }),
            ...(statusFilter && { status: statusFilter }),
          },
        }),
        api.get('/departments'),
      ]);
      setEmployees(empRes.data.data || []);
      setDepartments(deptRes.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load employees');
    } finally {
      setLoading(false);
    }
  }, [search, deptFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (emp) => {
    setEditing(emp);
    setForm({
      employeeId: emp.employeeId,
      name: emp.name,
      email: emp.email,
      password: '',
      role: emp.user?.role || 'employee',
      phone: emp.phone || '',
      department: emp.department?._id || '',
      designation: emp.designation || '',
      employmentType: emp.employmentType || 'Full-Time',
      joiningDate: emp.joiningDate ? new Date(emp.joiningDate).toISOString().split('T')[0] : '',
      status: emp.status || 'Active',
      address: emp.address || '',
      salaryStructure: {
        basic: emp.salaryStructure?.basic ?? 30000,
        hra: emp.salaryStructure?.hra ?? 9000,
        allowances: emp.salaryStructure?.allowances ?? 6000,
        pfDeduction: emp.salaryStructure?.pfDeduction ?? 1800,
        taxDeduction: emp.salaryStructure?.taxDeduction ?? 1200,
        otherDeductions: emp.salaryStructure?.otherDeductions ?? 0,
      },
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/employees/${editing._id}`, form);
        toast.success('Employee updated successfully');
      } else {
        await api.post('/employees', form);
        toast.success('Employee added successfully');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save employee');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (emp) => {
    if (!window.confirm(`Delete ${emp.name} (${emp.employeeId})? This will also remove their login account.`)) return;
    try {
      await api.delete(`/employees/${emp._id}`);
      toast.success('Employee deleted');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleExportCSV = async () => {
    try {
      const response = await api.get('/employees/export/csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'employees_export.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('CSV exported successfully');
    } catch {
      toast.error('Export failed');
    }
  };

  const updateSalary = (key, val) => {
    setForm((prev) => ({
      ...prev,
      salaryStructure: {
        ...prev.salaryStructure,
        [key]: Number(val) || 0,
      },
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isAdmin ? 'Employee Management' : 'My Team Directory'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {employees.length} employee{employees.length === 1 ? '' : 's'} shown
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> Add Employee
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, ID, email or designation..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-600"
          />
        </div>
        {isAdmin && (
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
        )}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
        >
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Employee</th>
                <th className="px-5 py-3.5">ID</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Status</th>
                {isAdmin && <th className="px-5 py-3.5">Net Salary</th>}
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Loading employees...
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    No employees matched your filters.
                  </td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">
                          {getInitials(emp.name)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{emp.name}</p>
                          <p className="text-xs text-slate-500">{emp.designation}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-600">
                      {emp.employeeId}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {emp.department?.name || 'Unassigned'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge value={emp.user?.role || 'employee'} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge value={emp.status} />
                    </td>
                    {isAdmin && (
                      <td className="px-5 py-3.5 font-semibold text-slate-800">
                        {formatCurrency(emp.netMonthlySalary)}
                      </td>
                    )}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setViewEmp(emp)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                          title="View profile"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(emp)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                              title="Edit"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(emp)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Employee Modal */}
      <Modal
        isOpen={Boolean(viewEmp)}
        onClose={() => setViewEmp(null)}
        title={viewEmp?.name || 'Employee Profile'}
        subtitle={`${viewEmp?.employeeId || ''} • ${viewEmp?.designation || ''}`}
      >
        {viewEmp && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={viewEmp.status} />
              <StatusBadge value={viewEmp.user?.role || 'employee'} />
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                {viewEmp.employmentType}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl bg-slate-50 p-4 text-sm">
              <p className="flex items-center gap-2 text-slate-600">
                <Mail className="h-4 w-4 text-slate-400" /> {viewEmp.email}
              </p>
              <p className="flex items-center gap-2 text-slate-600">
                <Phone className="h-4 w-4 text-slate-400" /> {viewEmp.phone || 'Not provided'}
              </p>
              <p className="flex items-center gap-2 text-slate-600">
                <Building2 className="h-4 w-4 text-slate-400" /> {viewEmp.department?.name || 'Unassigned'}
              </p>
              <p className="flex items-center gap-2 text-slate-600">
                <Calendar className="h-4 w-4 text-slate-400" /> Joined {formatDate(viewEmp.joiningDate)}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                ['Casual Leave', viewEmp.leaveBalance?.casual ?? 0],
                ['Sick Leave', viewEmp.leaveBalance?.sick ?? 0],
                ['Earned Leave', viewEmp.leaveBalance?.earned ?? 0],
              ].map(([label, val]) => (
                <div key={label} className="rounded-xl border border-slate-200 p-3">
                  <p className="text-xl font-bold text-slate-900">{val}</p>
                  <p className="text-xs text-slate-500">{label}</p>
                </div>
              ))}
            </div>

            {isAdmin && viewEmp.salaryStructure && (
              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-3">
                  Monthly Salary Structure
                </h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <span className="text-slate-600">Basic Salary</span>
                  <span className="text-right font-semibold">{formatCurrency(viewEmp.salaryStructure.basic)}</span>
                  <span className="text-slate-600">HRA</span>
                  <span className="text-right font-semibold">{formatCurrency(viewEmp.salaryStructure.hra)}</span>
                  <span className="text-slate-600">Allowances</span>
                  <span className="text-right font-semibold">{formatCurrency(viewEmp.salaryStructure.allowances)}</span>
                  <span className="text-slate-600">PF + Tax Deductions</span>
                  <span className="text-right font-semibold text-rose-600">
                    -{formatCurrency((viewEmp.salaryStructure.pfDeduction || 0) + (viewEmp.salaryStructure.taxDeduction || 0) + (viewEmp.salaryStructure.otherDeductions || 0))}
                  </span>
                  <span className="border-t pt-2 font-bold text-slate-900">Net Monthly Salary</span>
                  <span className="border-t pt-2 text-right font-bold text-emerald-600">
                    {formatCurrency(viewEmp.netMonthlySalary)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Add / Edit Employee Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Employee — ${editing.employeeId}` : 'Add New Employee'}
        subtitle={editing ? 'Update profile, department, and salary structure.' : 'Creates both an employee record and a login account.'}
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Employee ID (optional auto)</label>
              <input
                disabled={Boolean(editing)}
                value={form.employeeId}
                onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                placeholder="e.g. EMP111"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>
            {!editing && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Initial Password</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Defaults to Welcome@123"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Designation *</label>
              <input
                required
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Department</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
              >
                <option value="">Unassigned</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">System Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
              >
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin / HR</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Employment Type</label>
              <select
                value={form.employmentType}
                onChange={(e) => setForm({ ...form, employmentType: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
              >
                <option>Full-Time</option>
                <option>Part-Time</option>
                <option>Contract</option>
                <option>Intern</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Joining Date</label>
              <input
                type="date"
                value={form.joiningDate}
                onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          {/* Salary Structure */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-600">
              Salary Structure (Monthly INR)
            </h4>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ['basic', 'Basic Salary'],
                ['hra', 'HRA'],
                ['allowances', 'Allowances'],
                ['pfDeduction', 'PF Deduction'],
                ['taxDeduction', 'Tax / TDS'],
                ['otherDeductions', 'Other Deductions'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="mb-1 block text-xs font-medium text-slate-600">{label}</label>
                  <input
                    type="number"
                    min="0"
                    value={form.salaryStructure[key]}
                    onChange={(e) => updateSalary(key, e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-blue-600"
                  />
                </div>
              ))}
            </div>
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
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Employee'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
