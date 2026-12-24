import { useEffect, useState } from 'react';
import api from '../services/api';

function LandingPage() {
  const [health, setHealth] = useState({ state: 'checking', message: 'Checking API...' });

  useEffect(() => {
    let isMounted = true;

    async function checkHealth() {
      try {
        const response = await api.get('/health');
        if (!isMounted) return;
        const dbStatus = response.data?.data?.database || 'unknown';
        setHealth({
          state: 'connected',
          message: `${response.data?.message || 'API connected'} (DB: ${dbStatus})`,
        });
      } catch {
        if (!isMounted) return;
        setHealth({
          state: 'error',
          message: 'Unable to reach Ordo API',
        });
      }
    }

    checkHealth();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="flex flex-col items-center justify-center py-20 text-center">
      <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">Ordo</h1>
      <p className="mt-4 max-w-xl text-base text-slate-600 sm:text-lg">
        Real-time queue management platform.
      </p>
      <p
        className={`mt-6 rounded-full px-3 py-1 text-xs font-medium ${
          health.state === 'connected'
            ? 'bg-emerald-100 text-emerald-800'
            : health.state === 'error'
              ? 'bg-rose-100 text-rose-800'
              : 'bg-slate-200 text-slate-700'
        }`}
      >
        {health.message}
      </p>
    </section>
  );
}

export default LandingPage;
