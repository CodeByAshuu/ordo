import { Clock, Layers, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#0F172A] lg:flex-row">
      {/* Left Brand Panel (~55% on desktop, compact header on mobile) */}
      <aside className="relative flex flex-col justify-between border-b border-[#E2E8F0] bg-[#F5F4F0] px-6 py-6 sm:px-10 lg:w-[55%] lg:border-r lg:border-b-0 lg:px-14 lg:py-12">
        {/* Top Wordmark */}
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight text-[#0F172A]">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#4F46E5] text-white shadow-sm">
              <Layers className="h-5 w-5" />
            </span>
            <span>Ordo</span>
          </Link>
          <span className="hidden rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#475569] sm:inline-block">
            Real-time Queue Platform
          </span>
        </div>

        {/* Main Brand Copy & Product Visual (hidden/simplified on small mobile) */}
        <div className="my-8 hidden lg:my-auto lg:block lg:max-w-lg">
          <h1 className="text-[42px] leading-[1.14] font-bold tracking-[-0.03em] text-[#0F172A]">
            Your time matters.
            <br />
            <span className="text-[#4F46E5]">Skip the wait.</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#475569]">
            Ordo replaces crowded waiting rooms with live digital tokens, accurate wait estimates,
            and effortless staff queue orchestration.
          </p>

          {/* Product-Inspired Digital Queue Ticket Visual */}
          <div className="mt-10 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.08)]">
            <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-4">
              <div>
                <p className="text-xs font-medium tracking-wider text-[#64748B] uppercase">
                  Active Digital Token
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#0F172A]">
                  Downtown Clinic · Counter 3
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#DCFCE7] px-2.5 py-1 text-xs font-semibold text-[#15803D]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                Live
              </span>
            </div>

            <div className="mt-5 flex items-baseline justify-between">
              <div>
                <span className="font-mono text-4xl font-bold tracking-tight text-[#4F46E5]">
                  A-042
                </span>
                <p className="mt-1 text-xs text-[#64748B]">Your ticket number</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-[#0F172A]">2nd in line</p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#475569]">
                  <Clock className="h-3.5 w-3.5 text-[#4F46E5]" />
                  Est. wait ~4 min
                </p>
              </div>
            </div>

            {/* Subtle Progress Bar */}
            <div className="mt-5">
              <div className="flex justify-between text-xs font-medium text-[#64748B]">
                <span>Now serving: A-040</span>
                <span>78%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EEF2FF]">
                <div className="h-full w-[78%] rounded-full bg-[#4F46E5]" />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#F1F5F9] pt-4 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#475569]" />
                12 people in queue
              </span>
              <span>Instant SMS &amp; web updates</span>
            </div>
          </div>
        </div>

        {/* Bottom Footer Note */}
        <p className="hidden text-xs text-[#64748B] lg:block">
          Trusted by modern clinics, banks, and service centers.
        </p>
      </aside>

      {/* Right Form Panel (~45% on desktop) */}
      <main className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10 lg:w-[45%] lg:px-14">
        <div className="w-full max-w-[420px]">{children}</div>
      </main>
    </div>
  );
}

export default AuthLayout;
