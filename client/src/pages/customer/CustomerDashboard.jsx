import {
  AlertCircle,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  Search,
  Ticket,
  Users,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import {
  cancelTokenRequest,
  getMyTokensRequest,
  getQueuesRequest,
  joinQueueRequest,
} from '../../services/customerService';
import { createSocketConnection } from '../../services/socket';

function QueueStatusBadge({ status }) {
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

function TokenStatusBadge({ status }) {
  const styles = {
    waiting: 'bg-indigo-100 text-indigo-800',
    serving: 'bg-emerald-100 text-emerald-800',
    served: 'bg-slate-100 text-slate-700',
    skipped: 'bg-amber-100 text-amber-800',
    cancelled: 'bg-rose-100 text-rose-800',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${
        styles[status] || styles.served
      }`}
    >
      {status}
    </span>
  );
}

function CustomerDashboard() {
  const { user } = useAuth();
  const [queues, setQueues] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [actionId, setActionId] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadDashboardData = useCallback(async () => {
    try {
      const [queuesRes, tokensRes] = await Promise.all([
        getQueuesRequest(),
        getMyTokensRequest(),
      ]);
      setQueues(queuesRes.data?.queues || []);
      setTokens(tokensRes.data?.tokens || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadDashboardData());
  }, [loadDashboardData]);

  useEffect(() => {
    const socket = createSocketConnection();

    const joinActiveRooms = () => {
      queues.forEach((q) => {
        socket.emit('queue:join-room', q._id);
      });
    };

    const handleQueueUpdate = () => {
      loadDashboardData();
    };

    socket.on('connect', () => {
      joinActiveRooms();
      loadDashboardData();
    });
    socket.on('queue:updated', handleQueueUpdate);

    if (socket.connected) {
      joinActiveRooms();
    }

    return () => {
      socket.off('queue:updated', handleQueueUpdate);
      socket.disconnect();
    };
  }, [queues, loadDashboardData]);

  async function handleJoinQueue(queueId) {
    setError('');
    setFeedback('');
    setActionId(queueId);
    try {
      const res = await joinQueueRequest(queueId);
      setFeedback(res.message || 'Joined queue successfully.');
      await loadDashboardData();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to join queue.');
    } finally {
      setActionId('');
    }
  }

  async function handleCancelToken(token) {
    if (!window.confirm(`Cancel token #${token.tokenNumber} in ${token.queue?.name || 'queue'}?`)) {
      return;
    }
    setError('');
    setFeedback('');
    setActionId(token._id);
    try {
      const res = await cancelTokenRequest(token._id);
      setFeedback(res.message || 'Token cancelled.');
      await loadDashboardData();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel token.');
    } finally {
      setActionId('');
    }
  }

  const activeTokens = tokens.filter((t) => t.status === 'waiting' || t.status === 'serving');
  const historyTokens = tokens.filter((t) => t.status !== 'waiting' && t.status !== 'serving');

  const activeQueueIds = new Set(activeTokens.map((t) => t.queue?._id));
  const totalPeopleAhead = activeTokens.reduce((sum, t) => sum + (t.peopleAhead || 0), 0);
  const totalEstWait = activeTokens.reduce((sum, t) => sum + (t.estimatedWaitMinutes || 0), 0);

  const filteredQueues = queues.filter((q) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    return (
      q.name.toLowerCase().includes(query) ||
      (q.description && q.description.toLowerCase().includes(query))
    );
  });

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Customer Portal
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
          <p className="mt-1 text-sm text-slate-600">{user?.email}</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Tokens</span>
            <Ticket className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{activeTokens.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>People Ahead</span>
            <Users className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{totalPeopleAhead}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Estimated Wait Time</span>
            <Clock className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{totalEstWait} min</p>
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

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading your queues and tokens...</span>
        </div>
      ) : (
        <>
          {/* My Active Tokens */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">My Active Tokens</h2>
            {activeTokens.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                You have no active tokens. Join a queue below to get started.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {activeTokens.map((token) => {
                  const totalInQueue = token.queue?.currentTokenNumber || token.tokenNumber;
                  const progressPct =
                    token.status === 'serving'
                      ? 100
                      : Math.max(
                          10,
                          Math.min(
                            95,
                            Math.round(
                              ((totalInQueue - (token.peopleAhead || 0)) / Math.max(totalInQueue, 1)) *
                                100
                            )
                          )
                        );

                  return (
                    <div
                      key={token._id}
                      className="rounded-xl border border-indigo-200 bg-white p-6 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs font-medium text-slate-500">
                            {token.queue?.name || 'Queue'}
                          </p>
                          <p className="mt-1 font-mono text-3xl font-bold text-indigo-600">
                            #{token.tokenNumber}
                          </p>
                        </div>
                        <TokenStatusBadge status={token.status} />
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-center text-xs">
                        <div>
                          <p className="text-slate-500">Serving</p>
                          <p className="mt-0.5 font-mono font-semibold text-slate-900">
                            {token.currentlyServingNumber ? `#${token.currentlyServingNumber}` : '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">Ahead</p>
                          <p className="mt-0.5 font-semibold text-slate-900">
                            {token.peopleAhead ?? 0}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">Est. Wait</p>
                          <p className="mt-0.5 font-semibold text-slate-900">
                            {token.estimatedWaitMinutes ?? 0} min
                          </p>
                        </div>
                      </div>

                      <div className="mt-4">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-50">
                          <div
                            className="h-full rounded-full bg-indigo-600 transition-all"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>

                      {token.status === 'waiting' && (
                        <div className="mt-4 flex justify-end">
                          <button
                            type="button"
                            disabled={actionId === token._id}
                            onClick={() => handleCancelToken(token)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>
                              {actionId === token._id ? 'Cancelling...' : 'Cancel Token'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Browse Queues */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-lg font-bold text-slate-900">Browse Queues</h2>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search queues..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 focus:outline-none"
                />
              </div>
            </div>

            {filteredQueues.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                No queues match your search.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredQueues.map((q) => {
                  const alreadyJoined = activeQueueIds.has(q._id);
                  const isUnavailable = q.status !== 'active';

                  return (
                    <div
                      key={q._id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-semibold text-slate-900">{q.name}</h3>
                          <QueueStatusBadge status={q.status} />
                        </div>
                        {q.description && (
                          <p className="mt-1.5 text-xs text-slate-600">{q.description}</p>
                        )}
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                        <span className="text-xs text-slate-600">
                          {q.totalWaiting ?? 0} waiting · ~{q.estimatedWaitingTimeMinutes ?? 0} min
                        </span>
                        <button
                          type="button"
                          disabled={alreadyJoined || isUnavailable || actionId === q._id}
                          onClick={() => handleJoinQueue(q._id)}
                          className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                        >
                          {actionId === q._id
                            ? 'Joining...'
                            : alreadyJoined
                              ? 'Joined'
                              : isUnavailable
                                ? 'Unavailable'
                                : 'Join Queue'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Queue History */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-slate-500" />
              <h2 className="text-lg font-bold text-slate-900">Queue History</h2>
            </div>
            {historyTokens.length === 0 ? (
              <p className="text-sm text-slate-500">No past tokens yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {historyTokens.map((token) => (
                  <div
                    key={token._id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-semibold text-slate-700">
                        #{token.tokenNumber}
                      </span>
                      <span className="font-medium text-slate-900">
                        {token.queue?.name || 'Queue'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-500">
                        {new Date(token.joinedAt).toLocaleDateString()}
                      </span>
                      <TokenStatusBadge status={token.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default CustomerDashboard;
