import { useAuth } from '../../hooks/useAuth';

function CustomerDashboard() {
  const { user } = useAuth();

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-8 shadow-xs">
      <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">Customer</p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
      <p className="mt-2 text-sm text-slate-600">
        Customer dashboard placeholder. Queue browsing and digital tokens will be added in the next
        phase.
      </p>
    </section>
  );
}

export default CustomerDashboard;
