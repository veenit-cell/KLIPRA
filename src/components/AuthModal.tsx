import React, { useState } from 'react';
import { Lock, ShieldCheck, X, Zap } from 'lucide-react';
import { api, type UserProfile } from '../lib/api';

interface AuthModalProps {
  open: boolean;
  initialTab: 'start' | 'login';
  initialPlan?: string;
  onClose: () => void;
  onAuthenticated: (user: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialTab,
  initialPlan,
  onClose,
  onAuthenticated,
}) => {
  const [tab, setTab] = useState<'register' | 'login'>(
    initialTab === 'login' ? 'login' : 'register'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user =
        tab === 'register'
          ? await api.register(name, email, password)
          : await api.login(email, password);
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[460px] overflow-hidden rounded-[28px] border border-white/[0.14] bg-[#0b0e15] p-6 text-white shadow-[0_32px_100px_-16px_rgba(0,0,0,0.9),0_0_60px_-20px_rgba(46,139,255,0.55)] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.06] text-white/70 hover:bg-white/15 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#4da0ff] to-[#0047ff]">
            <Zap className="h-4 w-4 fill-white text-white" />
          </span>
          <span className="font-display text-[17px] font-bold">Klipra Workspace</span>
        </div>

        {initialPlan && (
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#2e8bff]/15 px-3 py-1 text-[12px] font-semibold text-[#60a5fa]">
            Workspace tier: {initialPlan}
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-full border border-white/[0.1] bg-black/40 p-1">
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`rounded-full py-2 text-[13.5px] font-semibold transition cursor-pointer ${
              tab === 'register' ? 'bg-[#2e8bff] text-white' : 'text-white/60 hover:text-white'
            }`}
          >
            Create account
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`rounded-full py-2 text-[13.5px] font-semibold transition cursor-pointer ${
              tab === 'login' ? 'bg-[#2e8bff] text-white' : 'text-white/60 hover:text-white'
            }`}
          >
            Sign in
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {tab === 'register' && (
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-white/65">
                Your name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-[14.5px] text-white placeholder-white/30 focus:border-[#2e8bff] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-white/65">
              Email address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-[14.5px] text-white placeholder-white/30 focus:border-[#2e8bff] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-white/65">
              Password {tab === 'register' && <span className="text-white/40">(min. 8 characters)</span>}
            </label>
            <input
              type="password"
              required
              minLength={tab === 'register' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-[14.5px] text-white placeholder-white/30 focus:border-[#2e8bff] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="kl-cta-blue mt-2 w-full py-3.5 text-[15px] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {submitting
              ? 'Securing session…'
              : tab === 'register'
              ? 'Create encrypted workspace'
              : 'Sign in securely'}
          </button>
        </form>

        <div className="mt-5 flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5 text-[11.5px] text-white/52">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            scrypt password hashing, HttpOnly SameSite cookies, CSRF verification & AES-256-GCM key vault.
          </span>
        </div>
      </div>
    </div>
  );
};
