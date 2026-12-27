import { useEffect, useState, useCallback } from 'react';
import { Plus, Layers, FileDown, CheckCircle2, Trash2, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, MONTH_OPTIONS } from '../utils/format';

export default function Payroll() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const now = new Date();
  const [payrolls, setPayrolls] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [month, setMonth] = useState('');
  const [year, setYear] = useState(now.getFullYear());
  const [loading, setLoading] = useState(true);

  const [genOpen, setGenOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [genForm, setGenForm] = useState({
    employeeId: '',
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    bonus: 0,
    notes: '',
  });
  const [bulkForm, setBulkForm] = useState({
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/payroll', {
        params: {
          ...(month && { month }),
          ...(year && { year }),
        },
      });
      setPayrolls(res.data.data || []);

      if (isAdmin) {
        const empRes = await api.get('/employees', { params: { status: 'Active' } });
        setEmployees(empRes.data.data || []);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load payroll');
    } finally {
      setLoading(false);
    }
  }, [month, year, isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/payroll/generate', genForm);
      toast.success('Salary slip generated');
      setGenOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Generation failed');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkGenerate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/payroll/bulk-generate', bulkForm);
      toast.success(data.message);
      setBulkOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Bulk payroll failed');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkPaid = async (id) => {
    try {
      await api.put(`/payroll/${id}/status`, { status: 'Paid' });
      toast.success('Marked as Paid');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this payroll record?')) return;
    try {
      await api.delete(`/payroll/${id}`);
      toast.success('Deleted');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleDownloadPDF = async (p) => {
    try {
      const res = await api.get(`/payroll/${p._id}/payslip`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SalarySlip_${p.employee?.employeeId || 'EMP'}_${p.month}_${p.year}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('PDF salary slip downloaded');
    } catch {
      toast.error('Failed to download PDF payslip');
    }
  };

  const totalNet = payrolls.reduce((sum, p) => sum + (p.netPay || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payroll Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Generate monthly payroll, track payment status, and download PDF salary slips.
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setBulkOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Layers className="h-4 w-4" /> Bulk Run Payroll
            </button>
            <button
              type="button"
              onClick={() => setGenOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> Generate Slip
            </button>
          </div>
        )}
      </div>

      {/* Summary & Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Filtered Net Payroll ({payrolls.length} slip{payrolls.length === 1 ? '' : 's'})
            </p>
            <p className="text-xl font-bold text-slate-900">{formatCurrency(totalNet)}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
          >
            <option value="">All Months</option>
            {MONTH_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
          >
            {[2024, 2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Payroll Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                {isAdmin && <th className="px-5 py-3.5">Employee</th>}
                <th className="px-5 py-3.5">Pay Period</th>
                <th className="px-5 py-3.5 text-right">Gross</th>
                <th className="px-5 py-3.5 text-right">Deductions</th>
                <th className="px-5 py-3.5 text-right">Net Pay</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">Loading payroll...</td>
                </tr>
              ) : payrolls.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">No payroll slips found.</td>
                </tr>
              ) : (
                payrolls.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50">
                    {isAdmin && (
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{p.employee?.name}</p>
                        <p className="text-xs text-slate-400">
                          {p.employee?.employeeId} • {p.employee?.department?.name || 'General'}
                        </p>
                      </td>
                    )}
                    <td className="px-5 py-3.5 font-medium text-slate-800">{p.payPeriod}</td>
                    <td className="px-5 py-3.5 text-right text-slate-600">{formatCurrency(p.grossEarnings)}</td>
                    <td className="px-5 py-3.5 text-right text-rose-600">-{formatCurrency(p.totalDeductions)}</td>
                    <td className="px-5 py-3.5 text-right font-bold text-slate-900">{formatCurrency(p.netPay)}</td>
                    <td className="px-5 py-3.5"><StatusBadge value={p.status} /></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDownloadPDF(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                          title="Download PDF Salary Slip"
                        >
                          <FileDown className="h-3.5 w-3.5" /> PDF
                        </button>
                        {isAdmin && p.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => handleMarkPaid(p._id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Mark Paid
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDelete(p._id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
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

      {/* Single Generate Modal */}
      <Modal isOpen={genOpen} onClose={() => setGenOpen(false)} title="Generate Employee Salary Slip" size="md">
        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Employee *</label>
            <select
              required
              value={genForm.employeeId}
              onChange={(e) => setGenForm({ ...genForm, employeeId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
            >
              <option value="">Select Employee</option>
              {employees.map((e) => (
                <option key={e._id} value={e._id}>
                  {e.name} ({e.employeeId}) — Net {formatCurrency(e.netMonthlySalary)}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Month *</label>
              <select
                value={genForm.month}
                onChange={(e) => setGenForm({ ...genForm, month: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {MONTH_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Year *</label>
              <input
                type="number"
                value={genForm.year}
                onChange={(e) => setGenForm({ ...genForm, year: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Bonus / Incentive (INR)</label>
            <input
              type="number"
              min="0"
              value={genForm.bonus}
              onChange={(e) => setGenForm({ ...genForm, bonus: Number(e.target.value) || 0 })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Notes (optional)</label>
            <input
              value={genForm.notes}
              onChange={(e) => setGenForm({ ...genForm, notes: e.target.value })}
              placeholder="e.g. Q4 performance bonus included"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button type="button" onClick={() => setGenOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
              {saving ? 'Generating...' : 'Generate Slip'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Bulk Generate Modal */}
      <Modal
        isOpen={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk Generate Monthly Payroll"
        subtitle="Creates salary slips for all active employees who do not already have one for the selected month."
        size="sm"
      >
        <form onSubmit={handleBulkGenerate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Month</label>
              <select
                value={bulkForm.month}
                onChange={(e) => setBulkForm({ ...bulkForm, month: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {MONTH_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Year</label>
              <input
                type="number"
                value={bulkForm.year}
                onChange={(e) => setBulkForm({ ...bulkForm, year: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setBulkOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
              {saving ? 'Running...' : 'Run Payroll'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
