// OTP verify hone ke baad poori screen par welcome animation: tick ka circle bantaa hai, confetti udta hai,
// "Welcome, <naam>" aur teen setup steps ek ek karke tick hote hain, progress bar bharta hai, phir onDone (dashboard).
// Saari animation CSS (index.css ke bp-* keyframes) se hai; JS sirf aakhir mein ek timer lagata hai.
// Jin users ne "reduce motion" on rakha hai unko animation nahi dikhti, sirf yehi screen thori der rehti hai.

import { useEffect, useRef } from 'react';

export const WELCOME_DURATION_MS = 4200;

const STEPS = ['Creating your workspace', 'Setting up inventory and sales', 'Getting your AI assistant ready'];
const COLORS = ['#2563eb', '#3b82f6', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6'];

// Confetti ke tukde: random nahi, index se nikalte hain (har render par ek jaisa nazar aaye)
const CONFETTI = Array.from({ length: 28 }, (_, index) => {
  const angle = (index / 28) * Math.PI * 2;
  const distance = 120 + ((index * 37) % 90);
  return {
    dx: Math.round(Math.cos(angle) * distance),
    dy: Math.round(Math.sin(angle) * distance) - 20,
    rot: (index * 67) % 360,
    color: COLORS[index % COLORS.length],
    delay: 0.35 + (index % 5) * 0.04,
  };
});

export default function WelcomeScreen({ name, organizationName, onDone }) {
  // onDone ka latest version rakho, taake timer dobara na lage
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const timer = setTimeout(() => doneRef.current(), WELCOME_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  const firstName = name.trim().split(/\s+/)[0];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-slate-900 px-6 text-center text-white"
    >
      <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-brand-500/30 blur-3xl" />

      <div className="relative flex h-32 w-32 items-center justify-center">
        <span className="bp-ring absolute inset-0 rounded-full border-2 border-white/60" />
        <span
          className="bp-ring absolute inset-0 rounded-full border-2 border-white/40"
          style={{ animationDelay: '0.3s' }}
        />
        {CONFETTI.map((piece, index) => (
          <span
            key={index}
            className="bp-confetti absolute top-1/2 left-1/2 h-2 w-2 rounded-sm"
            style={{
              backgroundColor: piece.color,
              animationDelay: `${piece.delay}s`,
              '--dx': `${piece.dx}px`,
              '--dy': `${piece.dy}px`,
              '--rot': `${piece.rot}deg`,
            }}
          />
        ))}
        <div className="bp-pop flex h-24 w-24 items-center justify-center rounded-full bg-white shadow-2xl">
          <svg viewBox="0 0 52 52" className="h-14 w-14" fill="none" aria-hidden="true">
            <path
              d="M14 27 l8 8 l16 -18"
              stroke="#2563eb"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="40"
              className="bp-draw"
              style={{ '--len': 40 }}
            />
          </svg>
        </div>
      </div>

      <h1 className="bp-rise mt-8 text-3xl font-semibold sm:text-4xl" style={{ animationDelay: '0.5s' }}>
        Welcome, {firstName}!
      </h1>
      <p className="bp-rise mt-2 max-w-sm text-white/80" style={{ animationDelay: '0.7s' }}>
        Your account is verified. We are setting up <span className="font-semibold text-white">{organizationName}</span>
        .
      </p>

      <ul className="mt-8 space-y-3 text-left text-sm">
        {STEPS.map((step, index) => (
          <li key={step} className="bp-rise flex items-center gap-3" style={{ animationDelay: `${1 + index * 0.8}s` }}>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-slate-900">
              <svg viewBox="0 0 20 20" className="h-3 w-3" fill="none" aria-hidden="true">
                <path
                  d="M4 10.5 8 14.5 16 6"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            {step}
          </li>
        ))}
      </ul>

      <div className="mt-10 h-1.5 w-64 overflow-hidden rounded-full bg-white/20">
        <div
          className="bp-progress h-full rounded-full bg-white"
          style={{ animationDuration: `${WELCOME_DURATION_MS}ms` }}
        />
      </div>
    </div>
  );
}
