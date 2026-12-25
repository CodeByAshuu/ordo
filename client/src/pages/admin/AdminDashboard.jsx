import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  Search,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import {
  closeQueueRequest,
  createQueueRequest,
  createStaffRequest,
  getAdminOverviewRequest,
  getAdminQueuesRequest,
  getCustomerDirectoryRequest,
  getStaffDirectoryRequest,
  pauseQueueRequest,
  resumeQueueRequest,
  updateCustomerRequest,
  updateQueueRequest,
  updateStaffRequest,
} from '../../services/adminService';
import { createSocketConnection } from '../../services/socket';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'queues', label: 'Queues', icon: Layers },
  { id: 'staff', label: 'Staff', icon: UserCheck },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

function StatusBadge({ status }) {
  const styles = {
    active: 'bg-emerald-100 text-emerald-800',
    paused: 'bg-amber-100 text-amber-800',
    closed: 'bg-slate-200 text-slate-700',
  };
  return (
    <span
      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${
        styles[status] || styles.closed
      }`}
    >
      {status}
    </span>
  );
}

function AdminDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [queues, setQueues] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Create Queue form state
  const [newQueueName, setNewQueueName] = useState('');
  const [newQueueDesc, setNewQueueDesc] = useState('');
  const [newQueueServiceMins, setNewQueueServiceMins] = useState('5');

  // Create Staff form state
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');

  const loadAllData = useCallback(async () => {
    try {
      const [ovRes, qRes, sRes, cRes] = await Promise.all([
        getAdminOverviewRequest(),
        getAdminQueuesRequest(),
        getStaffDirectoryRequest(),
        getCustomerDirectoryRequest(),
      ]);
      setOverview(ovRes.data || null);
      setQueues(qRes.data?.queues || []);
      setStaffList(sRes.data?.staff || []);
      setCustomers(cRes.data?.customers || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadAllData());
  }, [loadAllData]);

  useEffect(() => {
    const socket = createSocketConnection();
    const handleUpdate = () => loadAllData();
    socket.on('queue:updated', handleUpdate);
    socket.on('connect', () => {
      queues.forEach((q) => socket.emit('queue:join-room', q._id));
    });
    return () => {
      socket.off('queue:updated', handleUpdate);
      socket.disconnect();
    };
  }, [queues, loadAllData]);

  async function handleCreateQueue(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await createQueueRequest({
        name: newQueueName,
        description: newQueueDesc,
        averageServiceTimeMinutes: Number(newQueueServiceMins) || 5,
      });
      setNewQueueName('');
      setNewQueueDesc('');
      setNewQueueServiceMins('5');
      setFeedback('Queue created successfully.');
      await loadAllData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create queue.');
    }
  }

  async function handleQueueAction(action, queue) {
    if (action === 'close' && !window.confirm(`Close queue "${queue.name}" permanently?`)) return;
    setError('');
    setFeedback('');
    try {
      if (action === 'pause') await pauseQueueRequest(queue._id);
      if (action === 'resume') await resumeQueueRequest(queue._id);
      if (action === 'close') await closeQueueRequest(queue._id);
      setFeedback(`Queue "${queue.name}" updated.`);
      await loadAllData();
    } catch (err) {
      setError(err.response?.data?.message || 'Queue action failed.');
    }
  }

  async function handleToggleStaffAssignment(queue, staffId) {
    setError('');
    setFeedback('');
    const currentIds = (queue.assignedStaff || []).map((s) => s._id || s.id);
    const nextIds = currentIds.includes(staffId)
      ? currentIds.filter((id) => id !== staffId)
      : [...currentIds, staffId];

    try {
      await updateQueueRequest(queue._id, { assignedStaff: nextIds });
      setFeedback(`Updated staff assignment for "${queue.name}".`);
      await loadAllData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update staff assignment.');
    }
  }

  async function handleCreateStaff(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await createStaffRequest({
        name: newStaffName,
        email: newStaffEmail,
        password: newStaffPassword,
      });
      setNewStaffName('');
      setNewStaffEmail('');
      setNewStaffPassword('');
      setFeedback('Staff account created.');
      await loadAllData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create staff account.');
    }
  }

  async function handleToggleUserStatus(role, targetUser) {
    setError('');
    setFeedback('');
    try {
      if (role === 'staff') {
        await updateStaffRequest(targetUser.id, { isActive: !targetUser.isActive });
      } else {
        await updateCustomerRequest(targetUser.id, { isActive: !targetUser.isActive });
      }
      setFeedback(`${targetUser.name} is now ${!targetUser.isActive ? 'active' : 'inactive'}.`);
      await loadAllData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update account status.');
    }
  }

  const summary = overview?.summary || {
    totalQueues: 0,
    activeQueues: 0,
    customersWaiting: 0,
    tokensServedToday: 0,
    avgWaitMinutes: 0,
  };

  const filteredQueues = queues.filter((q) => {
    const matchesSearch = q.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || q.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Admin Console
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search queues or users..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading admin workspace...</span>
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Total Queues</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">{summary.totalQueues}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Active Queues</p>
                  <p className="mt-2 text-2xl font-bold text-emerald-600">{summary.activeQueues}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Customers Waiting</p>
                  <p className="mt-2 text-2xl font-bold text-indigo-600">
                    {summary.customersWaiting}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Tokens Served Today</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {summary.tokensServedToday}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Recent Activity */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h2 className="text-sm font-semibold text-slate-900">Recent Token Activity</h2>
                  {overview?.recentActivity?.length ? (
                    <ul className="mt-4 divide-y divide-slate-100">
                      {overview.recentActivity.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between py-2.5 text-sm"
                        >
                          <div>
                            <span className="font-mono font-semibold text-indigo-600">
                              #{item.tokenNumber}
                            </span>{' '}
                            <span className="font-medium text-slate-900">{item.customerName}</span>{' '}
                            <span className="text-slate-500">in {item.queueName}</span>
                          </div>
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">
                            {item.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-sm text-slate-500">No recent activity.</p>
                  )}
                </div>

                {/* Queue Performance */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h2 className="text-sm font-semibold text-slate-900">Queue Performance</h2>
                  {overview?.queuePerformance?.length ? (
                    <div className="mt-4 space-y-3">
                      {overview.queuePerformance.map((qp) => (
                        <div key={qp.id} className="rounded-lg border border-slate-100 p-3">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-slate-900">{qp.name}</span>
                            <StatusBadge status={qp.status} />
                          </div>
                          <p className="mt-1 text-xs text-slate-600">
                            Waiting: {qp.waiting} · Served: {qp.served} · Skipped: {qp.skipped} ·
                            Cancelled: {qp.cancelled}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-slate-500">No queues created yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'queues' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateQueue}
                className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-4"
              >
                <input
                  type="text"
                  required
                  value={newQueueName}
                  onChange={(e) => setNewQueueName(e.target.value)}
                  placeholder="New queue name"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={newQueueDesc}
                  onChange={(e) => setNewQueueDesc(e.target.value)}
                  placeholder="Description (optional)"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  min="1"
                  max="180"
                  value={newQueueServiceMins}
                  onChange={(e) => setNewQueueServiceMins(e.target.value)}
                  placeholder="Avg mins"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Queue</span>
                </button>
              </form>

              <div className="flex items-center gap-2">
                {['all', 'active', 'paused', 'closed'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-md px-3 py-1 text-xs font-medium capitalize ${
                      statusFilter === st
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {filteredQueues.map((q) => (
                  <div
                    key={q._id}
                    className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <h3 className="font-semibold text-slate-900">{q.name}</h3>
                          <StatusBadge status={q.status} />
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          Waiting: {q.totalWaiting} · Current Token: #{q.currentTokenNumber} ·
                          Served Today: {q.servedToday}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {q.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => handleQueueAction('pause', q)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Pause className="h-3.5 w-3.5" />
                            <span>Pause</span>
                          </button>
                        )}
                        {q.status === 'paused' && (
                          <button
                            type="button"
                            onClick={() => handleQueueAction('resume', q)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                          >
                            <Play className="h-3.5 w-3.5" />
                            <span>Resume</span>
                          </button>
                        )}
                        {q.status !== 'closed' && (
                          <button
                            type="button"
                            onClick={() => handleQueueAction('close', q)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Close</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Staff Assignment Pills */}
                    <div className="border-t border-slate-100 pt-3">
                      <p className="text-xs font-medium text-slate-500">Assigned Staff:</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {staffList.map((s) => {
                          const assigned = (q.assignedStaff || []).some(
                            (a) => (a._id || a.id) === s.id
                          );
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => handleToggleStaffAssignment(q, s.id)}
                              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                                assigned
                                  ? 'bg-indigo-600 text-white'
                                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {s.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'staff' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateStaff}
                className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-4"
              >
                <input
                  type="text"
                  required
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="Staff name"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="email"
                  required
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  placeholder="Staff email"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newStaffPassword}
                  onChange={(e) => setNewStaffPassword(e.target.value)}
                  placeholder="Password (min 8 chars)"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Add Staff</span>
                </button>
              </form>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {staffList.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{s.name}</p>
                      <p className="text-xs text-slate-500">
                        {s.email} · Queues:{' '}
                        {s.assignedQueues?.map((q) => q.name).join(', ') || 'None'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleUserStatus('staff', s)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        s.isActive
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                      }`}
                    >
                      {s.isActive ? 'Active (Deactivate)' : 'Inactive (Activate)'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'customers' && (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {filteredCustomers.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">No customers found.</p>
              ) : (
                filteredCustomers.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500">
                        {c.email} · Total Tokens: {c.totalTokens} · Active: {c.activeTokens}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleUserStatus('customer', c)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        c.isActive
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                      }`}
                    >
                      {c.isActive ? 'Active (Deactivate)' : 'Inactive (Activate)'}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Daily Tokens Served (Last 7 Days)
                  </h2>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    Avg wait: {summary.avgWaitMinutes} min
                  </span>
                </div>
                {overview?.dailyTrend?.length ? (
                  <div className="mt-4 space-y-2.5">
                    {overview.dailyTrend.map((d) => (
                      <div key={d.date} className="flex items-center gap-3 text-xs">
                        <span className="w-24 font-mono text-slate-600">{d.date}</span>
                        <div className="h-3 flex-1 overflow-hidden rounded-full bg-indigo-50">
                          <div
                            className="h-full rounded-full bg-indigo-600"
                            style={{ width: `${Math.min(100, d.count * 10)}%` }}
                          />
                        </div>
                        <span className="w-8 text-right font-semibold text-slate-900">
                          {d.count}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">No served tokens in the last 7 days.</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">Waiting vs Served by Queue</h2>
                {overview?.queuePerformance?.length ? (
                  <div className="mt-4 space-y-3">
                    {overview.queuePerformance.map((qp) => (
                      <div key={qp.id} className="text-xs">
                        <div className="flex justify-between font-medium text-slate-800">
                          <span>{qp.name}</span>
                          <span>
                            {qp.waiting} waiting / {qp.served} served
                          </span>
                        </div>
                        <div className="mt-1.5 flex h-2.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="bg-amber-500"
                            style={{
                              width: `${
                                qp.waiting + qp.served > 0
                                  ? (qp.waiting / (qp.waiting + qp.served)) * 100
                                  : 0
                              }%`,
                            }}
                          />
                          <div
                            className="bg-emerald-500"
                            style={{
                              width: `${
                                qp.waiting + qp.served > 0
                                  ? (qp.served / (qp.waiting + qp.served)) * 100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">No queue data available.</p>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default AdminDashboard;
