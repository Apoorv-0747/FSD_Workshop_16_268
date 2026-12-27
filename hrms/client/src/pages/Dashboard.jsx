import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  UserCheck,
  UserX,
  CalendarClock,
  Wallet,
  Clock,
  ArrowRight,
  LogIn,
  LogOut,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDate, formatTime } from '../utils/format';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const PALETTE = ['#2563eb', '#0ea5e9', '#10b981', '#f59e0b', '#6366f1', '#ec4899'];

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [punching, setPunching] = useState(false);

  const loadDashboard = async () => {
    try {
      const res = await api.get('/dashboard/stats');
      setData(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleQuickAttendance = async (action) => {
    setPunching(true);
    try {
      const res = await api.post(`/attendance/${action}`);
      toast.success(res.data.message);
      loadDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setPunching(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const charts = data?.charts || {};
  const isEmployee = user?.role === 'employee';

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isEmployee
              ? 'Track your attendance, leave balances, and salary slips at a glance.'
              : user?.role === 'manager'
              ? 'Overview of your team attendance, leave approvals, and department metrics.'
              : 'Organization-wide HR analytics across employees, attendance, leaves, and payroll.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!isEmployee && (
            <Link
              to="/employees"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-700"
            >
              <Users className="h-4 w-4" /> Manage {user?.role === 'manager' ? 'Team' : 'Employees'}
            </Link>
          )}
          <Link
            to="/leaves"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CalendarClock className="h-4 w-4" /> Leaves
          </Link>
        </div>
      </div>

      {/* Employee Dashboard */}
      {isEmployee ? (
        <>
          {/* Quick Check-In Card */}
          <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-900 to-blue-900 p-6 text-white shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                  Today&apos;s Attendance
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
                  <span>
                    Check-in:{' '}
                    <strong className="text-white">
                      {stats.todayAttendance?.checkIn ? formatTime(stats.todayAttendance.checkIn) : 'Not yet'}
                    </strong>
                  </span>
                  <span>
                    Check-out:{' '}
                    <strong className="text-white">
                      {stats.todayAttendance?.checkOut ? formatTime(stats.todayAttendance.checkOut) : '—'}
                    </strong>
                  </span>
                  {stats.todayAttendance?.workingHours > 0 && (
                    <span>
                      Hours: <strong>{stats.todayAttendance.workingHours} hrs</strong>
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-2.5">
                {!stats.todayAttendance?.checkIn && (
                  <button
                    type="button"
                    disabled={punching}
                    onClick={() => handleQuickAttendance('checkin')}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
                  >
                    <LogIn className="h-4 w-4" /> Check In
                  </button>
                )}
                {stats.todayAttendance?.checkIn && !stats.todayAttendance?.checkOut && (
                  <button
                    type="button"
                    disabled={punching}
                    onClick={() => handleQuickAttendance('checkout')}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4" /> Check Out
                  </button>
                )}
                {stats.todayAttendance?.checkOut && (
                  <span className="rounded-lg bg-white/15 px-4 py-2.5 text-sm font-semibold">
                    Shift Completed
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Days Present (Month)"
              value={stats.daysPresentThisMonth ?? 0}
              subtitle="Recorded active shifts"
              icon={UserCheck}
              color="emerald"
            />
            <StatCard
              title="Hours Logged (Month)"
              value={`${stats.hoursThisMonth ?? 0}h`}
              subtitle="Total working hours"
              icon={Clock}
              color="blue"
            />
            <StatCard
              title="Pending Leaves"
              value={stats.pendingLeaves ?? 0}
              subtitle={`Casual ${stats.leaveBalance?.casual ?? 0} • Sick ${stats.leaveBalance?.sick ?? 0} • Earned ${stats.leaveBalance?.earned ?? 0}`}
              icon={CalendarClock}
              color="amber"
            />
            <StatCard
              title="Latest Net Pay"
              value={formatCurrency(stats.latestNetPay)}
              subtitle={stats.latestPayPeriod}
              icon={Wallet}
              color="indigo"
            />
          </div>
        </>
      ) : (
        <>
          {/* Admin / Manager KPI Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <StatCard
              title="Total Employees"
              value={stats.totalEmployees ?? 0}
              subtitle={`${stats.activeEmployees ?? 0} active`}
              icon={Users}
              color="blue"
            />
            <StatCard
              title="Departments"
              value={stats.departmentCount ?? 0}
              subtitle="Active units"
              icon={Building2}
              color="indigo"
            />
            <StatCard
              title="Present Today"
              value={stats.presentToday ?? 0}
              subtitle={`${stats.lateToday ?? 0} late arrivals`}
              icon={UserCheck}
              color="emerald"
            />
            <StatCard
              title="Absent Today"
              value={stats.absentToday ?? 0}
              subtitle="Not checked in yet"
              icon={UserX}
              color="rose"
            />
            <StatCard
              title="Pending Leaves"
              value={stats.pendingLeaves ?? 0}
              subtitle="Awaiting review"
              icon={CalendarClock}
              color="amber"
            />
          </div>

          {/* Monthly Payroll Strip (Admin highlight) */}
          {user?.role === 'admin' && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Current Month Payroll Summary
                  </p>
                  <p className="text-xl font-bold text-slate-900">
                    {formatCurrency(stats.monthlyPayrollTotal)}
                    <span className="ml-2 text-xs font-medium text-slate-500">
                      ({stats.payrollPaidCount ?? 0} Paid • {stats.payrollPendingCount ?? 0} Pending)
                    </span>
                  </p>
                </div>
              </div>
              <Link
                to="/payroll"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                Open Payroll <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          {/* Interactive Charts Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* 7-Day Attendance Bar Chart */}
            <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900">7-Day Attendance Trend</h2>
              <p className="text-xs text-slate-500">Daily present vs absent employees</p>
              <div className="mt-4 h-64">
                <Bar
                  data={{
                    labels: (charts.attendanceTrend || []).map((d) => d.label),
                    datasets: [
                      {
                        label: 'Present',
                        data: (charts.attendanceTrend || []).map((d) => d.present),
                        backgroundColor: '#2563eb',
                        borderRadius: 6,
                      },
                      {
                        label: 'Absent',
                        data: (charts.attendanceTrend || []).map((d) => d.absent),
                        backgroundColor: '#e2e8f0',
                        borderRadius: 6,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'top', align: 'end' } },
                    scales: {
                      y: { beginAtZero: true, ticks: { stepSize: 1 } },
                      x: { grid: { display: false } },
                    },
                  }}
                />
              </div>
            </div>

            {/* Department Distribution Doughnut Chart */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900">Employees by Department</h2>
              <p className="text-xs text-slate-500">Headcount distribution</p>
              <div className="mt-4 h-64 flex items-center justify-center">
                {(charts.departmentDistribution || []).some((d) => d.count > 0) ? (
                  <Doughnut
                    data={{
                      labels: (charts.departmentDistribution || []).map((d) => d.name),
                      datasets: [
                        {
                          data: (charts.departmentDistribution || []).map((d) => d.count),
                          backgroundColor: PALETTE,
                          borderWidth: 2,
                          borderColor: '#fff',
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      cutout: '62%',
                      plugins: { legend: { position: 'bottom' } },
                    }}
                  />
                ) : (
                  <p className="text-sm text-slate-400">No department data yet.</p>
                )}
              </div>
            </div>
          </div>

          {/* Monthly Payroll Line Chart */}
          {(charts.payrollSummary || []).length > 0 && user?.role === 'admin' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900">Monthly Payroll Outlay</h2>
              <p className="text-xs text-slate-500">Total net salary processed by month ({new Date().getFullYear()})</p>
              <div className="mt-4 h-60">
                <Line
                  data={{
                    labels: charts.payrollSummary.map((m) => m.month),
                    datasets: [
                      {
                        label: 'Net Payroll (INR)',
                        data: charts.payrollSummary.map((m) => m.totalNetPay),
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.12)',
                        fill: true,
                        tension: 0.35,
                        pointRadius: 5,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                      y: { beginAtZero: true },
                      x: { grid: { display: false } },
                    },
                  }}
                />
              </div>
            </div>
          )}
        </>
      )}

      {/* Recent Leave Requests Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Recent Leave Requests</h2>
            <p className="text-xs text-slate-500">Latest activity across leaves</p>
          </div>
          <Link to="/leaves" className="text-xs font-semibold text-blue-600 hover:text-blue-700">
            View all →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                {!isEmployee && <th className="px-5 py-3">Employee</th>}
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Dates</th>
                <th className="px-5 py-3">Days</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.recentLeaves || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                    No leave requests recorded yet.
                  </td>
                </tr>
              ) : (
                data.recentLeaves.map((leave) => (
                  <tr key={leave._id} className="hover:bg-slate-50">
                    {!isEmployee && (
                      <td className="px-5 py-3 font-medium text-slate-900">
                        {leave.employee?.name || '—'}
                        <span className="block text-xs font-normal text-slate-400">
                          {leave.employee?.employeeId} • {leave.employee?.department?.name || 'General'}
                        </span>
                      </td>
                    )}
                    <td className="px-5 py-3">
                      <StatusBadge value={leave.leaveType} />
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {formatDate(leave.startDate)} – {formatDate(leave.endDate)}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-700">{leave.days}</td>
                    <td className="px-5 py-3">
                      <StatusBadge value={leave.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
