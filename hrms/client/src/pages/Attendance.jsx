import { useEffect, useState, useCallback } from 'react';
import { Clock, LogIn, LogOut, FileSpreadsheet, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import { formatTime, MONTH_OPTIONS } from '../utils/format';

export default function Attendance() {
  const { user } = useAuth();
  const isStaff = user?.role === 'employee';

  const now = new Date();
  const [todayRecord, setTodayRecord] = useState(null);
  const [records, setRecords] = useState([]);
  const [report, setReport] = useState([]);
  const [tab, setTab] = useState('history'); // history | report
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [loading, setLoading] = useState(true);
  const [punching, setPunching] = useState(false);

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const [todayRes, historyRes] = await Promise.all([
        api.get('/attendance/today'),
        api.get('/attendance', { params: { month, year } }),
      ]);
      setTodayRecord(todayRes.data.data || null);
      setRecords(historyRes.data.data || []);

      if (!isStaff) {
        const repRes = await api.get('/attendance/report', { params: { month, year } });
        setReport(repRes.data.data || []);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load attendance');
    } finally {
      setLoading(false);
    }
  }, [month, year, isStaff]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  const handlePunch = async (action) => {
    setPunching(true);
    try {
      const { data } = await api.post(`/attendance/${action}`);
      toast.success(data.message);
      loadAttendance();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Attendance action failed');
    } finally {
      setPunching(false);
    }
  };

  const downloadReportCSV = () => {
    const headers = ['Employee ID', 'Name', 'Department', 'Present', 'Late', 'Half Day', 'Absent', 'On Leave', 'Days Attended', 'Total Hours'];
    const rows = report.map((r) => [
      r.employee.employeeId,
      `"${r.employee.name}"`,
      `"${r.employee.department}"`,
      r.present,
      r.late,
      r.halfDay,
      r.absent,
      r.onLeave,
      r.daysAttended,
      r.totalHours,
    ].join(','));
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_report_${year}_${String(month).padStart(2, '0')}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Attendance Management</h1>
        <p className="mt-1 text-sm text-slate-500">
          Daily check-in / check-out tracking, working hours calculation, and monthly reports.
        </p>
      </div>

      {/* Live Punch Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Today • {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                <span className="text-slate-600">
                  Check-In: <strong className="text-slate-900">{formatTime(todayRecord?.checkIn)}</strong>
                </span>
                <span className="text-slate-600">
                  Check-Out: <strong className="text-slate-900">{formatTime(todayRecord?.checkOut)}</strong>
                </span>
                <span className="text-slate-600">
                  Hours: <strong className="text-slate-900">{todayRecord?.workingHours || 0} hrs</strong>
                </span>
                {todayRecord?.status && <StatusBadge value={todayRecord.status} />}
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              disabled={punching || Boolean(todayRecord?.checkIn)}
              onClick={() => handlePunch('checkin')}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <LogIn className="h-4 w-4" /> Check In
            </button>
            <button
              type="button"
              disabled={punching || !todayRecord?.checkIn || Boolean(todayRecord?.checkOut)}
              onClick={() => handlePunch('checkout')}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <LogOut className="h-4 w-4" /> Check Out
            </button>
          </div>
        </div>
      </div>

      {/* Controls & Tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`rounded-md px-4 py-1.5 text-sm font-semibold transition ${
              tab === 'history' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Attendance History
          </button>
          {!isStaff && (
            <button
              type="button"
              onClick={() => setTab('report')}
              className={`inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-sm font-semibold transition ${
                tab === 'report' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileSpreadsheet className="h-4 w-4" /> Monthly Report
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
          >
            {MONTH_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
          >
            {[2024, 2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          {tab === 'report' && report.length > 0 && (
            <button
              type="button"
              onClick={downloadReportCSV}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" /> Export CSV
            </button>
          )}
        </div>
      </div>

      {/* History Table */}
      {tab === 'history' ? (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Date</th>
                  {!isStaff && <th className="px-5 py-3.5">Employee</th>}
                  <th className="px-5 py-3.5">Check In</th>
                  <th className="px-5 py-3.5">Check Out</th>
                  <th className="px-5 py-3.5">Working Hours</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">Loading attendance...</td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                      No attendance records for this month.
                    </td>
                  </tr>
                ) : (
                  records.map((rec) => (
                    <tr key={rec._id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-700">{rec.date}</td>
                      {!isStaff && (
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900">{rec.employee?.name}</p>
                          <p className="text-xs text-slate-400">
                            {rec.employee?.employeeId} • {rec.employee?.department?.name || 'General'}
                          </p>
                        </td>
                      )}
                      <td className="px-5 py-3 text-slate-600">{formatTime(rec.checkIn)}</td>
                      <td className="px-5 py-3 text-slate-600">{formatTime(rec.checkOut)}</td>
                      <td className="px-5 py-3 font-semibold text-slate-800">{rec.workingHours || 0} hrs</td>
                      <td className="px-5 py-3"><StatusBadge value={rec.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Monthly Report Table */
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-4 py-3.5 text-center">Present</th>
                  <th className="px-4 py-3.5 text-center">Late</th>
                  <th className="px-4 py-3.5 text-center">Half Day</th>
                  <th className="px-4 py-3.5 text-center">Days Attended</th>
                  <th className="px-5 py-3.5 text-right">Total Hours</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.map((row) => (
                  <tr key={row.employee._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{row.employee.name}</p>
                      <p className="font-mono text-xs text-slate-400">{row.employee.employeeId}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{row.employee.department}</td>
                    <td className="px-4 py-3 text-center font-semibold text-emerald-700">{row.present}</td>
                    <td className="px-4 py-3 text-center font-semibold text-amber-600">{row.late}</td>
                    <td className="px-4 py-3 text-center text-slate-600">{row.halfDay}</td>
                    <td className="px-4 py-3 text-center font-bold text-slate-900">{row.daysAttended}</td>
                    <td className="px-5 py-3 text-right font-semibold text-blue-700">{row.totalHours}h</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
