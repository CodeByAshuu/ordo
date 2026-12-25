import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  Clock,
  Loader2,
  Pause,
  Play,
  SkipForward,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  callNextTokenRequest,
  getAssignedQueueDetailsRequest,
  getAssignedQueuesRequest,
  pauseAssignedQueueRequest,
  recallCurrentTokenRequest,
  resumeAssignedQueueRequest,
  serveCurrentTokenRequest,
  skipCurrentTokenRequest,
} from '../../services/staffService';
import { createSocketConnection } from '../../services/socket';

function StatusBadge({ status }) {
  const styles = {
    active: 'bg-emerald-100 text-emerald-800',
    paused: 'bg-amber-100 text-amber-800',
    closed: 'bg-slate-200 text-slate-700',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${
        styles[status] || styles.closed
      }`}
    >
      {status}
    </span>
  );
}

function StaffDashboard() {
  const [queues, setQueues] = useState([]);
  const [selectedQueueId, setSelectedQueueId] = useState(null);
  const [details, setDetails] = useState(null);
  const [isLoadingQueues, setIsLoadingQueues] = useState(true);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [actionLoading, setActionLoading] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadQueues = useCallback(async () => {
    try {
      const res = await getAssignedQueuesRequest();
      const list = res.data?.queues || [];
      setQueues(list);
      setSelectedQueueId((prev) => prev || list[0]?._id || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load assigned queues.');
    } finally {
      setIsLoadingQueues(false);
    }
  }, []);

  const loadQueueDetails = useCallback(async (queueId) => {
    if (!queueId) return;
    setIsLoadingDetails(true);
    try {
      const res = await getAssignedQueueDetailsRequest(queueId);
      setDetails(res.data || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load queue details.');
    } finally {
      setIsLoadingDetails(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadQueues());
  }, [loadQueues]);

  useEffect(() => {
    if (selectedQueueId) {
      Promise.resolve().then(() => loadQueueDetails(selectedQueueId));
    }
  }, [selectedQueueId, loadQueueDetails]);

  useEffect(() => {
    if (!selectedQueueId) return;
    const socket = createSocketConnection();

    const joinRoom = () => {
      socket.emit('queue:join-room', selectedQueueId);
    };

    const handleQueueUpdate = () => {
      loadQueues();
      loadQueueDetails(selectedQueueId);
    };

    socket.on('connect', () => {
      joinRoom();
      handleQueueUpdate();
    });
    socket.on('queue:updated', handleQueueUpdate);

    if (socket.connected) {
      joinRoom();
    }

    return () => {
      socket.emit('queue:leave-room', selectedQueueId);
      socket.off('queue:updated', handleQueueUpdate);
      socket.disconnect();
    };
  }, [selectedQueueId, loadQueues, loadQueueDetails]);

  async function runAction(actionKey, fn, confirmMessage) {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    setError('');
    setFeedback('');
    setActionLoading(actionKey);
    try {
      const res = await fn();
      setFeedback(res.message || 'Operation completed.');
      await Promise.all([loadQueues(), loadQueueDetails(selectedQueueId)]);
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed.');
    } finally {
      setActionLoading('');
    }
  }

  const activeQueuesCount = queues.filter((q) => q.status === 'active').length;
  const totalWaitingAll = queues.reduce((sum, q) => sum + (q.totalWaiting || 0), 0);
  const currentlyServingAll = queues.filter((q) => Boolean(q.currentlyServingToken)).length;
  const servedTodayAll = queues.reduce((sum, q) => sum + (q.servedToday || 0), 0);

  const selectedQueue = details?.queue;
  const servingToken = details?.currentlyServingToken;
  const waitingTokens = details?.waitingTokens || [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
          Staff Operations
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Queue Control Desk</h1>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Queues</span>
            <Play className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{activeQueuesCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Waiting Customers</span>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{totalWaitingAll}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Currently Serving</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{currentlyServingAll}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Served Today</span>
            <UserCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{servedTodayAll}</p>
        </div>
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

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Assigned Queues List */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Assigned Queues</h2>
          {isLoadingQueues ? (
            <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading queues...</span>
            </div>
          ) : queues.length === 0 ? (
            <p className="py-8 text-sm text-slate-500">
              No queues are currently assigned to you.
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {queues.map((q) => {
                const isSelected = q._id === selectedQueueId;
                return (
                  <li key={q._id}>
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setFeedback('');
                        setSelectedQueueId(q._id);
                      }}
                      className={`w-full rounded-lg border p-3.5 text-left transition ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/60'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">{q.name}</span>
                        <StatusBadge status={q.status} />
                      </div>
                      <p className="mt-1.5 text-xs text-slate-600">
                        {q.totalWaiting} waiting · {q.servedToday} served today
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Queue Details & Controls */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
          {!selectedQueueId ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Select an assigned queue to manage tokens.
            </p>
          ) : isLoadingDetails && !details ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading queue details...</span>
            </div>
          ) : selectedQueue ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-lg font-bold text-slate-900">{selectedQueue.name}</h2>
                    <StatusBadge status={selectedQueue.status} />
                  </div>
                  {selectedQueue.description && (
                    <p className="mt-1 text-sm text-slate-600">{selectedQueue.description}</p>
                  )}
                </div>

                {selectedQueue.status !== 'closed' && (
                  <button
                    type="button"
                    disabled={Boolean(actionLoading)}
                    onClick={() =>
                      runAction(
                        'toggleStatus',
                        () =>
                          selectedQueue.status === 'active'
                            ? pauseAssignedQueueRequest(selectedQueue._id)
                            : resumeAssignedQueueRequest(selectedQueue._id)
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    {selectedQueue.status === 'active' ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        <span>Pause Queue</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        <span>Resume Queue</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Currently Serving Card */}
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-5">
                <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
                  Currently Serving
                </p>
                {servingToken ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-3xl font-bold text-slate-900">
                        #{servingToken.tokenNumber}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        {servingToken.customer?.name || 'Customer'} (
                        {servingToken.customer?.email || ''})
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={Boolean(actionLoading)}
                        onClick={() =>
                          runAction('serve', () => serveCurrentTokenRequest(selectedQueue._id))
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{actionLoading === 'serve' ? 'Saving...' : 'Mark as Served'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(actionLoading)}
                        onClick={() =>
                          runAction(
                            'skip',
                            () => skipCurrentTokenRequest(selectedQueue._id),
                            `Skip token #${servingToken.tokenNumber}?`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
                      >
                        <SkipForward className="h-4 w-4" />
                        <span>Skip</span>
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(actionLoading)}
                        onClick={() =>
                          runAction('recall', () => recallCurrentTokenRequest(selectedQueue._id))
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                      >
                        <BellRing className="h-4 w-4" />
                        <span>Recall</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                    <p className="text-sm text-slate-600">No token is currently being served.</p>
                    <button
                      type="button"
                      disabled={
                        Boolean(actionLoading) ||
                        selectedQueue.status !== 'active' ||
                        waitingTokens.length === 0
                      }
                      onClick={() =>
                        runAction('callNext', () => callNextTokenRequest(selectedQueue._id))
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {actionLoading === 'callNext' && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>Call Next</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Waiting Tokens List */}
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Waiting Tokens ({waitingTokens.length})
                </h3>
                {waitingTokens.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">No customers waiting in this queue.</p>
                ) : (
                  <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {waitingTokens.map((token) => (
                      <div
                        key={token._id}
                        className="flex items-center justify-between px-4 py-3 text-sm"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-semibold text-indigo-600">
                            #{token.tokenNumber}
                          </span>
                          <span className="font-medium text-slate-900">
                            {token.customer?.name || 'Customer'}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500">
                          Joined {new Date(token.joinedAt).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default StaffDashboard;
