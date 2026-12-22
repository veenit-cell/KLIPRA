import React from 'react';
import { ChevronRight, Globe, Heart } from 'lucide-react';
import {
  CURRENCIES,
  FILMSTRIP_ITEMS,
  type CurrencyCode,
} from '../data/klipraData';
import { KlipraLogo } from './Navbar';
import { VisualFrame } from './VisualFrame';

interface FinalCtaAndFooterProps {
  currency: CurrencyCode;
  onChangeCurrency: (c: CurrencyCode) => void;
  onStartFree: () => void;
}

export const FinalCtaAndFooter: React.FC<FinalCtaAndFooterProps> = ({
  currency,
  onChangeCurrency,
  onStartFree,
}) => {
  const strip = [...FILMSTRIP_ITEMS, ...FILMSTRIP_ITEMS];

  return (
    <>
      {/* Final Electric Cobalt Banner + Scrolling Viral Filmstrip */}
      <section data-nav-theme="dark" className="mx-auto max-w-[1380px] px-4 pt-6 pb-16">
        <div className="relative overflow-hidden rounded-[34px] border border-[#60a5fa]/30 bg-[radial-gradient(85%_80%_at_50%_0%,rgba(28,104,242,0.52)_0%,rgba(7,24,78,0.92)_52%,#02050b_100%)] pt-20 pb-8 shadow-[0_0_90px_-30px_rgba(46,139,255,0.65),inset_0_1px_0_rgba(255,255,255,0.2)] sm:rounded-[40px] md:pt-24">
          <div className="relative z-10 px-5 text-center">
            <h2 className="font-display mx-auto max-w-[680px] text-[38px] font-bold leading-[1.05] tracking-[-0.04em] text-white sm:text-[52px] md:text-[62px]">
              Your next viral video
              <br />
              already exists
            </h2>
            <p className="mt-4 text-[16.5px] text-white/70">
              Klipilot finds it, writes your script, edits it, and gets it filmed.
            </p>
            <button
              type="button"
              onClick={onStartFree}
              className="kl-cta-blue mt-8 px-7 py-3.5 text-[15.5px]"
            >
              Find it
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>

          {/* Infinite Scrolling Filmstrip */}
          <div className="relative mt-14 overflow-hidden">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-[#02050b] to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-[#02050b] to-transparent" />
            <div className="kl-filmstrip-track gap-3 px-4">
              {strip.map((item, idx) => (
                <div
                  key={idx}
                  className="group h-[176px] w-[112px] shrink-0 overflow-hidden rounded-2xl ring-1 ring-white/10"
                >
                  <VisualFrame theme={item.theme} alt={item.tag} className="h-full w-full">
                    <div className="absolute inset-x-2 bottom-2 text-left">
                      <div className="text-[11px] font-bold text-white">{item.views}</div>
                      <div className="text-[9.5px] text-white/70">{item.tag}</div>
                    </div>
                  </VisualFrame>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Rounded Floating White Footer */}
      <footer
        data-nav-theme="light"
        className="mx-auto max-w-[1440px] rounded-t-[36px] bg-white px-5 pt-16 pb-10 text-[#1a1c1f] sm:rounded-t-[48px] md:px-12"
      >
        <div className="mx-auto max-w-[1220px]">
          <div className="grid gap-10 rounded-[28px] border border-[#0f0f10]/[0.07] bg-white p-8 shadow-[0_24px_70px_-34px_rgba(15,15,16,0.18)] md:grid-cols-[1.5fr_1fr_1fr_1fr_1fr] md:p-12">
            <div>
              <KlipraLogo dark />
              <p className="mt-4 max-w-[240px] text-[15px] leading-relaxed text-[#0f0f10]/70">
                Spot winning formats first. Grow organically before everyone else.
              </p>
            </div>

            {[
              {
                heading: 'Product',
                links: [
                  { label: 'Viral Finder', href: '#roles' },
                  { label: 'AI Creator', href: '#ways' },
                  { label: 'Pricing', href: '#pricing' },
                ],
              },
              {
                heading: 'Resources',
                links: [
                  { label: 'Klipra MCP', href: '#pricing' },
                  { label: 'Showcase', href: '#leaderboard' },
                  { label: 'FAQ', href: '#faq' },
                  { label: 'Contact', href: 'mailto:hello@klipra.ai' },
                ],
              },
              {
                heading: 'Free Tools',
                links: [
                  { label: 'Hook Analyzer', href: '#roles' },
                  { label: 'Script Remaker', href: '#ways' },
                  { label: 'Revenue Estimator', href: '#leaderboard' },
                ],
              },
              {
                heading: 'Legal',
                links: [
                  { label: 'Terms', href: '#top' },
                  { label: 'Privacy', href: '#top' },
                  { label: 'Cookies', href: '#top' },
                ],
              },
            ].map((col) => (
              <div key={col.heading}>
                <h3 className="text-[13px] font-semibold text-[#2e8bff]">
                  {col.heading}
                </h3>
                <ul className="mt-3.5 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="text-[14px] text-[#0f0f10]/75 transition hover:text-[#0f0f10]"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Bottom Meta Row */}
          <div className="mt-7 flex flex-col items-center justify-between gap-4 px-2 text-[13px] text-[#0f0f10]/55 sm:flex-row">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#0f0f10]/12 bg-white px-3 py-1.5 shadow-sm">
                <Globe className="h-3.5 w-3.5 text-[#0f0f10]/50" />
                <select
                  aria-label="Currency and region"
                  value={currency}
                  onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
                  className="bg-transparent text-[13px] font-medium text-[#0f0f10] focus:outline-none cursor-pointer"
                >
                  {(Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => (
                    <option key={c} value={c}>
                      {CURRENCIES[c].flag} {CURRENCIES[c].label}
                    </option>
                  ))}
                </select>
              </div>
              <span>© 2026 Klipra</span>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <span>Built with</span>
              <Heart className="h-3.5 w-3.5 fill-[#2e8bff] text-[#2e8bff]" />
              <span>by Klipra Labs · Re-engineered with REA</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
};
