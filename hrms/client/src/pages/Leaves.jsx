import { useEffect, useState, useCallback } from 'react';
import { Plus, Check, X, Trash2, CalendarDays } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { formatDate } from '../utils/format';

export default function Leaves() {
  const { user } = useAuth();
  const canReview = ['admin', 'manager'].includes(user?.role);

  const [leaves, setLeaves] = useState([]);
  const [balance, setBalance] = useState({ casual: 0, sick: 0, earned: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [applyOpen, setApplyOpen] = useState(false);
  const [form, setForm] = useState({
    leaveType: 'Casual',
    startDate: '',
    endDate: '',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const [reviewModal, setReviewModal] = useState(null); // { leave, action }
  const [comment, setComment] = useState('');

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/leaves', {
        params: statusFilter ? { status: statusFilter } : {},
      });
      setLeaves(data.data || []);
      if (data.leaveBalance) setBalance(data.leaveBalance);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load leaves');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  const handleApply = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/leaves', form);
      toast.success('Leave request submitted');
      setApplyOpen(false);
      setForm({ leaveType: 'Casual', startDate: '', endDate: '', reason: '' });
      loadLeaves();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to apply for leave');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;
    try {
      await api.put(`/leaves/${reviewModal.leave._id}/status`, {
        status: reviewModal.action,
        reviewerComment: comment,
      });
      toast.success(`Leave ${reviewModal.action.toLowerCase()} successfully`);
      setReviewModal(null);
      setComment('');
      loadLeaves();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this pending leave request?')) return;
    try {
      await api.delete(`/leaves/${id}`);
      toast.success('Leave request cancelled');
      loadLeaves();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cancel failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Leave Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Apply for leave, track balances, and manage approvals.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setApplyOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" /> Apply for Leave
        </button>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: 'Casual Leave', key: 'casual', accent: 'text-blue-600 bg-blue-50' },
          { label: 'Sick Leave', key: 'sick', accent: 'text-rose-600 bg-rose-50' },
          { label: 'Earned Leave', key: 'earned', accent: 'text-emerald-600 bg-emerald-50' },
        ].map((item) => (
          <div key={item.key} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{item.label}</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">
                {balance[item.key] ?? 0}
                <span className="ml-1.5 text-sm font-medium text-slate-400">days left</span>
              </p>
            </div>
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.accent}`}>
              <CalendarDays className="h-5 w-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {['', 'Pending', 'Approved', 'Rejected'].map((st) => (
          <button
            key={st || 'all'}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition border ${
              statusFilter === st
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {st || 'All Requests'}
          </button>
        ))}
      </div>

      {/* Leave Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                {canReview && <th className="px-5 py-3.5">Employee</th>}
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">Period</th>
                <th className="px-5 py-3.5">Days</th>
                <th className="px-5 py-3.5">Reason</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">Loading leave requests...</td>
                </tr>
              ) : leaves.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">No leave requests found.</td>
                </tr>
              ) : (
                leaves.map((lv) => {
                  const isMine = String(lv.employee?._id) === String(user?.employee?._id || user?.employee);
                  const canApproveThis = canReview && lv.status === 'Pending' && (!isMine || user?.role === 'admin');
                  return (
                    <tr key={lv._id} className="hover:bg-slate-50">
                      {canReview && (
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{lv.employee?.name}</p>
                          <p className="text-xs text-slate-400">
                            {lv.employee?.employeeId} • {lv.employee?.department?.name || 'General'}
                          </p>
                        </td>
                      )}
                      <td className="px-5 py-3.5"><StatusBadge value={lv.leaveType} /></td>
                      <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                        {formatDate(lv.startDate)} – {formatDate(lv.endDate)}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-800">{lv.days}</td>
                      <td className="px-5 py-3.5 max-w-xs">
                        <p className="text-slate-600 line-clamp-2">{lv.reason}</p>
                        {lv.reviewerComment && (
                          <p className="mt-1 text-xs text-slate-400 italic">Note: {lv.reviewerComment}</p>
                        )}
                      </td>
                      <td className="px-5 py-3.5"><StatusBadge value={lv.status} /></td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {canApproveThis && (
                            <>
                              <button
                                type="button"
                                onClick={() => { setReviewModal({ leave: lv, action: 'Approved' }); setComment(''); }}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                              >
                                <Check className="h-3.5 w-3.5" /> Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => { setReviewModal({ leave: lv, action: 'Rejected' }); setComment(''); }}
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <X className="h-3.5 w-3.5" /> Reject
                              </button>
                            </>
                          )}
                          {lv.status === 'Pending' && (isMine || user?.role === 'admin') && (
                            <button
                              type="button"
                              onClick={() => handleCancel(lv._id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Cancel request"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Apply Leave Modal */}
      <Modal isOpen={applyOpen} onClose={() => setApplyOpen(false)} title="Apply for Leave" size="md">
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Leave Type *</label>
            <select
              value={form.leaveType}
              onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
            >
              <option value="Casual">Casual Leave (Available: {balance.casual ?? 0})</option>
              <option value="Sick">Sick Leave (Available: {balance.sick ?? 0})</option>
              <option value="Earned">Earned Leave (Available: {balance.earned ?? 0})</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Start Date *</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">End Date *</label>
              <input
                type="date"
                required
                min={form.startDate}
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Reason *</label>
            <textarea
              rows={3}
              required
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              placeholder="Briefly describe the reason for leave..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setApplyOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Approve / Reject Modal */}
      <Modal
        isOpen={Boolean(reviewModal)}
        onClose={() => setReviewModal(null)}
        title={`${reviewModal?.action === 'Approved' ? 'Approve' : 'Reject'} Leave Request`}
        subtitle={`${reviewModal?.leave?.employee?.name || ''} • ${reviewModal?.leave?.days || 0} day(s) of ${reviewModal?.leave?.leaveType || ''} leave`}
        size="sm"
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Reviewer Comment (optional)</label>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add a note for the employee..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReviewModal(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${
                reviewModal?.action === 'Approved'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              Confirm {reviewModal?.action}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
