import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Layers,
  Radio,
  Search,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getDashboardPath } from '../utils/roleRedirect';

const STEPS = [
  {
    step: '01',
    title: 'Find a Queue',
    description: 'Browse active service queues, check current waiting counts, and view estimated wait times.',
    icon: Search,
  },
  {
    step: '02',
    title: 'Get Your Token',
    description: 'Join with one click to receive a unique sequential digital token—no paper tickets.',
    icon: Ticket,
  },
  {
    step: '03',
    title: 'Track Your Turn',
    description: 'Watch live serving updates and your exact position in line until you are called.',
    icon: Radio,
  },
];

const FEATURES = [
  {
    title: 'Live Queue Tracking',
    description: 'Customers see real-time serving numbers and people ahead without refreshing.',
    icon: Radio,
  },
  {
    title: 'Digital Tokens',
    description: 'Concurrency-safe sequential token allocation prevents duplicates and confusion.',
    icon: Ticket,
  },
  {
    title: 'Real-Time Updates',
    description: 'Powered by Socket.IO rooms so every status change syncs across dashboards.',
    icon: Bell,
  },
  {
    title: 'Estimated Waiting Time',
    description: 'Automatic wait-time estimates based on queue length and average service duration.',
    icon: Clock,
  },
  {
    title: 'Simplified Queue Management',
    description: 'Staff can call next, serve, skip, recall, and pause queues from one clean desk.',
    icon: ShieldCheck,
  },
];

function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const exploreTarget = isAuthenticated ? getDashboardPath(user.role) : '/customer';

  return (
    <div className="space-y-24 pb-12">
      {/* Hero Section */}
      <section className="grid grid-cols-1 items-center gap-12 pt-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <span className="inline-flex items-center gap-2 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Real-Time Queue Management
          </span>
          <h1 className="mt-5 text-4xl leading-[1.12] font-bold tracking-tight text-slate-900 sm:text-5xl">
            Your Time Matters. <span className="text-indigo-600">Skip the Wait.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Ordo replaces crowded waiting rooms with digital tokens, live queue tracking, and
            effortless staff coordination.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to={isAuthenticated ? getDashboardPath(user.role) : '/signup'}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <span>{isAuthenticated ? 'Go to Dashboard' : 'Get Started'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to={exploreTarget}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              Explore Queues
            </Link>
          </div>
        </div>

        {/* Product-Inspired Digital Token Visual */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_16px_40px_-16px_rgba(15,23,42,0.12)]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-medium tracking-wider text-slate-500 uppercase">
                  Active Digital Token
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  Main Service Desk · Counter 2
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                Live
              </span>
            </div>

            <div className="mt-5 flex items-baseline justify-between">
              <div>
                <span className="font-mono text-4xl font-bold tracking-tight text-indigo-600">
                  #14
                </span>
                <p className="mt-1 text-xs text-slate-500">Your token number</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-900">2 people ahead</p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-600">
                  <Clock className="h-3.5 w-3.5 text-indigo-600" />
                  Est. wait ~10 min
                </p>
              </div>
            </div>

            <div className="mt-5">
              <div className="flex justify-between text-xs font-medium text-slate-500">
                <span>Now serving: #12</span>
                <span>85%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-indigo-50">
                <div className="h-full w-[85%] rounded-full bg-indigo-600" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="scroll-mt-20 space-y-8">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            How It Works
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Three steps to a calmer wait
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 bg-white p-6 transition hover:border-indigo-200"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 space-y-8">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">Features</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Built for speed, clarity, and reliability
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="rounded-xl border border-slate-200 bg-white p-6">
                <Icon className="h-5 w-5 text-indigo-600" />
                <h3 className="mt-3 text-base font-semibold text-slate-900">{feat.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{feat.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Product Preview */}
      <section className="space-y-8">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Product Preview
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Dedicated workspaces for every role
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Customer Dashboard
            </p>
            <h3 className="mt-1 text-lg font-bold text-slate-900">Live Token &amp; Wait Tracker</h3>
            <p className="mt-2 text-sm text-slate-600">
              Customers browse active queues, join with one click, monitor people ahead, and cancel
              waiting tokens anytime.
            </p>
            <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs text-slate-600">
              Active Token <span className="font-mono font-bold text-indigo-600">#14</span> ·
              Serving <span className="font-mono font-semibold text-slate-900">#12</span> · 2 ahead
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
              Staff Control Desk
            </p>
            <h3 className="mt-1 text-lg font-bold text-slate-900">Streamlined Token Operations</h3>
            <p className="mt-2 text-sm text-slate-600">
              Staff manage assigned queues with atomic Call Next, Mark as Served, Skip, Recall, and
              Pause/Resume controls.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white">
                Call Next
              </span>
              <span className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white">
                Mark as Served
              </span>
              <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
                Recall
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-8">
          <div className="flex items-center gap-2 text-indigo-600">
            <Users className="h-5 w-5" />
            <h3 className="text-lg font-bold text-slate-900">For Customers</h3>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Join queues remotely without standing in line</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Clear visibility into people ahead and estimated wait time</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Cancel anytime if plans change</span>
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-8">
          <div className="flex items-center gap-2 text-indigo-600">
            <ShieldCheck className="h-5 w-5" />
            <h3 className="text-lg font-bold text-slate-900">For Service Providers</h3>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Eliminate duplicate tokens and manual calling errors</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Assign staff to specific queues with role-based access</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Track daily served counts and queue performance</span>
            </li>
          </ul>
        </div>
      </section>

      {/* CTA Section */}
      <section className="rounded-2xl bg-slate-900 px-6 py-14 text-center text-white">
        <h2 className="text-3xl font-bold tracking-tight">
          Ready to leave the waiting line behind?
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-sm text-slate-300">
          Create your Ordo account in seconds and experience real-time digital queue management.
        </p>
        <div className="mt-7">
          <Link
            to={isAuthenticated ? getDashboardPath(user.role) : '/signup'}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            <span>{isAuthenticated ? 'Open Dashboard' : 'Get Started'}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-8 text-sm text-slate-500">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <Layers className="h-4 w-4 text-indigo-600" />
          <span>Ordo</span>
        </div>
        <div className="flex items-center gap-6">
          <a href="#how-it-works" className="hover:text-slate-900">
            How It Works
          </a>
          <a href="#features" className="hover:text-slate-900">
            Features
          </a>
          <Link to="/login" className="hover:text-slate-900">
            Login
          </Link>
          <Link to="/signup" className="hover:text-slate-900">
            Sign Up
          </Link>
        </div>
        <p className="text-xs">© {new Date().getFullYear()} Ordo. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default LandingPage;
