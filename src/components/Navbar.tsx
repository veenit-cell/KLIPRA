import React, { useState } from 'react';
import {
  ChevronDown,
  Menu,
  X,
  Search,
  Send,
  Scissors,
  Eye,
  PenTool,
  Sparkles,
} from 'lucide-react';

interface NavbarProps {
  theme: 'dark' | 'light';
  userName?: string | null;
  onOpenModal: (mode: 'start' | 'login') => void;
  onOpenApp?: () => void;
  onSelectRole?: (role: string) => void;
}

const FEATURES = [
  { id: 'finding', icon: Search, title: 'Viral Finder', desc: 'Scan 500k+ breakout videos by niche' },
  { id: 'publishing', icon: Send, title: 'Auto-Publish', desc: 'Cross-post to TikTok, Reels & Shorts' },
  { id: 'editing', icon: Scissors, title: 'Smart Edit', desc: 'Dead-air cuts, zooms & live captions' },
  { id: 'spying', icon: Eye, title: 'Competitor Spy', desc: 'Revenue & outlier tracking alerts' },
  { id: 'script', icon: PenTool, title: 'Hook Studio', desc: 'Remake winning scripts in seconds' },
  { id: 'ai_creator', icon: Sparkles, title: 'AI Creator', desc: 'Consistent virtual spokesperson' },
];

export const KlipraLogo: React.FC<{ dark?: boolean }> = ({ dark = false }) => (
  <span className="inline-flex items-center gap-2 select-none">
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 4.5L10.8 12L3 19.5L6.8 12L3 4.5Z"
        fill={dark ? '#0f0f10' : '#ffffff'}
      />
      <path
        d="M11.6 3L21 12L11.6 21L14.8 12L11.6 3Z"
        fill="url(#kl-logo-grad)"
      />
      <defs>
        <linearGradient id="kl-logo-grad" x1="11.6" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4da0ff" />
          <stop offset="1" stopColor="#0047ff" />
        </linearGradient>
      </defs>
    </svg>
    <span
      className={`font-display text-[20px] font-bold tracking-[-0.045em] ${
        dark ? 'text-[#0f0f10]' : 'text-white'
      }`}
    >
      klipra
    </span>
  </span>
);

export const Navbar: React.FC<NavbarProps> = ({
  theme,
  userName,
  onOpenModal,
  onOpenApp,
  onSelectRole,
}) => {
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleFeatureClick = (id: string) => {
    setMegaOpen(false);
    setMobileOpen(false);
    onSelectRole?.(id);
    const el = document.getElementById('roles');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <header
      data-theme={theme}
      className="kl-bar fixed inset-x-0 top-0 z-50 px-5 pt-3 pb-4 md:px-8"
    >
      <nav className="mx-auto flex max-w-[1260px] items-center justify-between gap-4">
        {/* Left: Logo + Nav */}
        <div className="flex items-center gap-6">
          <a href="#top" className="focus:outline-none">
            <KlipraLogo dark={theme === 'light'} />
          </a>

          <ul className="hidden items-center gap-1 md:flex">
            <li
              className="relative"
              onMouseEnter={() => setMegaOpen(true)}
              onMouseLeave={() => setMegaOpen(false)}
            >
              <button
                type="button"
                onClick={() => setMegaOpen((o) => !o)}
                className="kl-navlink inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[14px] font-medium cursor-pointer"
                aria-expanded={megaOpen}
              >
                Features
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    megaOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {megaOpen && (
                <div className="absolute top-full left-0 pt-2">
                  <div
                    className={`w-[500px] rounded-[22px] p-3 transition-all duration-200 ${
                      theme === 'light'
                        ? 'bg-white text-[#0f0f10] shadow-[0_0_0_1px_rgba(15,15,16,0.08),0_28px_70px_-20px_rgba(15,15,16,0.22)]'
                        : 'bg-[#0b0e15]/95 text-white backdrop-blur-xl shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_28px_70px_-20px_rgba(0,0,0,0.8)]'
                    }`}
                  >
                    <div className="grid grid-cols-2 gap-1.5">
                      {FEATURES.map((f) => {
                        const Icon = f.icon;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => handleFeatureClick(f.id)}
                            className={`flex items-start gap-3 rounded-2xl p-3 text-left transition-colors cursor-pointer ${
                              theme === 'light'
                                ? 'hover:bg-[#0f0f10]/5'
                                : 'hover:bg-white/[0.07]'
                            }`}
                          >
                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#2e8bff]/15 text-[#2e8bff]">
                              <Icon className="h-4 w-4" />
                            </span>
                            <span>
                              <span className="block text-[13.5px] font-semibold leading-tight">
                                {f.title}
                              </span>
                              <span
                                className={`mt-0.5 block text-[12px] leading-snug ${
                                  theme === 'light'
                                    ? 'text-[#0f0f10]/60'
                                    : 'text-white/55'
                                }`}
                              >
                                {f.desc}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </li>

            <li>
              <a
                href="#pricing"
                className="kl-navlink inline-flex rounded-full px-3.5 py-2 text-[14px] font-medium"
              >
                Pricing
              </a>
            </li>
            <li>
              <a
                href="#leaderboard"
                className="kl-navlink inline-flex rounded-full px-3.5 py-2 text-[14px] font-medium"
              >
                Showcase
              </a>
            </li>
            <li>
              <a
                href="#faq"
                className="kl-navlink inline-flex rounded-full px-3.5 py-2 text-[14px] font-medium"
              >
                FAQ
              </a>
            </li>
          </ul>
        </div>

        {/* Right: Actions */}
        <div className="hidden items-center gap-2 md:flex">
          {userName ? (
            <button
              type="button"
              onClick={onOpenApp}
              className="kl-cta-blue px-4 py-2 text-[14px]"
            >
              Open Workspace ({userName.split(' ')[0]})
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenModal('login')}
                className="kl-navbtn rounded-full px-4 py-2 text-[14px] font-medium cursor-pointer"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('start')}
                className="kl-navbtn is-fill rounded-full px-4 py-2 text-[14px] font-medium cursor-pointer"
              >
                Get started
              </button>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="kl-navbtn flex h-10 w-10 items-center justify-center rounded-full md:hidden cursor-pointer"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className={`mx-auto mt-3 max-w-[1260px] rounded-[24px] p-4 md:hidden ${
            theme === 'light'
              ? 'bg-white text-[#0f0f10] shadow-[0_0_0_1px_rgba(15,15,16,0.08),0_20px_50px_-15px_rgba(0,0,0,0.2)]'
              : 'bg-[#0b0e15] text-white shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_20px_50px_-15px_rgba(0,0,0,0.8)]'
          }`}
        >
          <div className="grid grid-cols-2 gap-2 pb-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => handleFeatureClick(f.id)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-medium ${
                    theme === 'light' ? 'hover:bg-black/5' : 'hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-4 w-4 text-[#2e8bff]" />
                  {f.title}
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-1 border-t border-current/10 pt-3">
            <a href="#leaderboard" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-medium">
              Showcase
            </a>
            <a href="#pricing" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-medium">
              Pricing
            </a>
            <a href="#faq" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-medium">
              FAQ
            </a>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenModal('login');
              }}
              className="kl-navbtn flex-1 rounded-full py-2.5 text-sm font-medium"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenModal('start');
              }}
              className="kl-cta-blue flex-1 py-2.5 text-sm"
            >
              Get started
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
