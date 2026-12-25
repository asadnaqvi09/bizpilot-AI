// Login aur Register ka common dhancha. Do hisse:
//   Left (sirf badi screen par): BizPilot AI kya hai, kya karta hai (product ka taaruf) + ek chhota sample screen.
//   Right: form ka card (title, subtitle, children) aur neeche doosre page ka link (footer).
// Mobile par left panel nahi dikhta; sirf upar chhota logo.

import { Bot, Boxes, ClipboardList, ShieldCheck, TrendingUp, Users } from 'lucide-react';

const FEATURES = [
  {
    icon: Boxes,
    title: 'Inventory that stays accurate',
    text: 'Live stock, low-stock alerts and a full movement history.',
  },
  {
    icon: ClipboardList,
    title: 'Sales and purchases in minutes',
    text: 'Invoices, supplier bills, customers and payments in one place.',
  },
  {
    icon: Bot,
    title: 'An AI assistant that knows your business',
    text: 'Ask questions in plain words and get answers from your own data.',
  },
  {
    icon: Users,
    title: 'Your team, with the right access',
    text: 'Owner, admin, manager and staff roles with a full audit trail.',
  },
];

function Logo({ light = false }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold ${
          light ? 'bg-white text-brand-700' : 'bg-brand-600 text-white'
        }`}
      >
        B
      </div>
      <span className={`text-xl font-semibold ${light ? 'text-white' : 'text-slate-900'}`}>BizPilot AI</span>
    </div>
  );
}

// Sirf dikhane ke liye sample (asli data nahi): product ka andaza dene ke liye
function SamplePreview() {
  return (
    <div className="bp-float w-full max-w-sm rounded-2xl border border-white/15 bg-white/10 p-4 shadow-xl backdrop-blur">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-white/90 p-3 text-slate-900">
          <p className="text-xs text-slate-500">Today&apos;s sales</p>
          <p className="mt-1 text-lg font-semibold">Rs 128,400</p>
          <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-emerald-600">
            <TrendingUp className="h-3 w-3" aria-hidden="true" /> 12% vs yesterday
          </p>
        </div>
        <div className="rounded-xl bg-white/90 p-3 text-slate-900">
          <p className="text-xs text-slate-500">Low stock</p>
          <p className="mt-1 text-lg font-semibold">3 items</p>
          <p className="mt-0.5 text-xs font-medium text-amber-600">Reorder soon</p>
        </div>
      </div>
      <div className="mt-3 space-y-2 text-sm">
        <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-brand-500 px-3 py-2 text-white">
          What should I restock this week?
        </p>
        <p className="w-fit max-w-[90%] rounded-2xl rounded-bl-sm bg-white/90 px-3 py-2 text-slate-800">
          Cooking oil 5L and Basmati 25kg are below their reorder level.
        </p>
      </div>
      <p className="mt-3 text-center text-[11px] text-white/60">Sample preview</p>
    </div>
  );
}

export default function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="grid h-dvh overflow-hidden lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-slate-900 p-8 text-white lg:flex xl:p-12">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-brand-500/30 blur-3xl" />

        <div className="relative">
          <Logo light />
        </div>

        <div className="relative space-y-6">
          <div>
            <h2 className="max-w-md text-3xl leading-tight font-semibold xl:text-4xl">
              Run your whole business from one smart workspace.
            </h2>
            <p className="mt-3 hidden max-w-md text-base text-white/80 [@media(min-height:720px)]:block">
              BizPilot AI helps wholesalers and retailers manage stock, sales and purchases, and gives you an AI
              assistant that answers questions from your own numbers.
            </p>
          </div>

          <ul className="max-w-md space-y-3">
            {FEATURES.map(({ icon: Icon, title: featureTitle, text }) => (
              <li key={featureTitle} className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{featureTitle}</span>
                  <span className="block text-sm text-white/75">{text}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="hidden [@media(min-height:860px)]:block">
            <SamplePreview />
          </div>
        </div>

        <p className="relative flex items-center gap-2 text-sm text-white/70">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Built for Pakistani businesses. Your data stays private to your organization.
        </p>
      </aside>

      <main className="flex min-h-0 flex-col items-center justify-center overflow-y-auto px-4 py-4">
        <div className="mb-4 lg:hidden">
          <Logo />
        </div>

        <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-5">{children}</div>
        </div>

        {footer && <p className="mt-4 text-sm text-slate-600">{footer}</p>}
      </main>
    </div>
  );
}
