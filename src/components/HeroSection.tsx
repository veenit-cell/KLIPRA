import React, { useEffect, useState } from 'react';
import { ArrowRight, MessageCircle, TrendingUp, Zap } from 'lucide-react';
import { BRAND_LEADERBOARD, formatRevenueM, type CurrencyCode } from '../data/klipraData';

interface HeroSectionProps {
  currency: CurrencyCode;
  onStartFree: () => void;
}

const FULL_LINE_1 = 'Klipilot is an AI employee on WhatsApp, linked to 500,000+ viral videos.';
const FULL_LINE_2 = 'It finds, writes, edits and posts your content.';

export const HeroSection: React.FC<HeroSectionProps> = ({ currency, onStartFree }) => {
  const [charCount, setCharCount] = useState(FULL_LINE_1.length + FULL_LINE_2.length);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;
    setCharCount(0);
    const total = FULL_LINE_1.length + FULL_LINE_2.length;
    let current = 0;
    const timer = window.setInterval(() => {
      current += 2;
      if (current >= total) {
        setCharCount(total);
        window.clearInterval(timer);
      } else {
        setCharCount(current);
      }
    }, 24);
    return () => window.clearInterval(timer);
  }, []);

  const line1Visible = FULL_LINE_1.slice(0, Math.min(charCount, FULL_LINE_1.length));
  const line2Visible =
    charCount > FULL_LINE_1.length
      ? FULL_LINE_2.slice(0, charCount - FULL_LINE_1.length)
      : '';

  const renderLine1 = (txt: string) => {
    const parts = txt.split(/(WhatsApp|500,000\+)/g);
    return parts.map((part, idx) => {
      if (part === 'WhatsApp') {
        return (
          <span key={idx} className="inline-flex items-center gap-1 font-medium text-[#34d399]">
            <MessageCircle className="inline h-3.5 w-3.5" />
            WhatsApp
          </span>
        );
      }
      if (part === '500,000+') {
        return (
          <span key={idx} className="font-semibold text-[#60a5fa]">
            500,000+
          </span>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const marqueeBrands = [...BRAND_LEADERBOARD, ...BRAND_LEADERBOARD, ...BRAND_LEADERBOARD];

  return (
    <section
      id="top"
      data-nav-theme="dark"
      className="relative overflow-hidden pt-[110px] pb-16 md:pt-[134px] md:pb-24"
    >
      {/* Atmospheric cobalt aurora backdrop */}
      <div className="kl-hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[720px]" />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[600px] opacity-[0.07]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          maskImage: 'radial-gradient(60% 60% at 50% 25%, #000 0%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(60% 60% at 50% 25%, #000 0%, transparent 100%)',
        }}
      />

      <div className="relative mx-auto flex max-w-[1180px] flex-col items-center px-5 text-center">
        {/* Display H1 */}
        <h1 className="font-display text-[38px] font-bold leading-[1.04] tracking-[-0.04em] text-white sm:text-[52px] md:text-[64px] lg:text-[68px]">
          Hire an AI employee{' '}
          <span
            className="mx-1 inline-flex h-[44px] w-[44px] -translate-y-1.5 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4da0ff] to-[#0047ff] align-middle shadow-[0_0_32px_rgba(46,139,255,0.65),inset_0_1px_0_rgba(255,255,255,0.45)] sm:h-[54px] sm:w-[54px] md:h-[62px] md:w-[62px]"
            aria-hidden="true"
          >
            <Zap className="h-5.5 w-5.5 fill-white text-white sm:h-6.5 sm:w-6.5 md:h-8 md:w-8" />
          </span>{' '}
          <span className="whitespace-nowrap">that makes</span>
          <br className="hidden md:block" />{' '}
          your business go viral.{' '}
          <span className="mt-1 inline-flex items-center rounded-[18px] border border-[#2e8bff]/35 bg-[#0f1f3d]/75 px-3.5 py-0.5 align-middle font-display text-[0.86em] font-bold tracking-[-0.03em] text-white shadow-[0_0_30px_-8px_rgba(46,139,255,0.7),inset_0_1px_0_rgba(255,255,255,0.18)]">
            24/7.
          </span>
        </h1>

        {/* macOS-style Terminal Prompt Card */}
        <div className="mt-8 w-full max-w-[740px] overflow-hidden rounded-[18px] border border-white/[0.11] bg-[#080b12]/90 text-left shadow-[0_24px_70px_-20px_rgba(0,0,0,0.85),0_0_40px_-14px_rgba(46,139,255,0.28)] backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.025] px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
              <span className="font-mono-code ml-3 text-[12px] text-white/45">
                klipilot
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono-code text-[10.5px] text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              online
            </span>
          </div>
          <div className="font-mono-code space-y-1.5 px-4 py-3.5 text-[13px] leading-relaxed text-white/82 sm:text-[14px]">
            <div className="flex gap-3">
              <span className="select-none text-white/25">1</span>
              <p className="m-0">
                {renderLine1(line1Visible)}
                {charCount <= FULL_LINE_1.length && (
                  <span className="kl-caret ml-0.5 inline-block h-[1.1em] w-[7px] translate-y-[2px] bg-[#60a5fa]" />
                )}
              </p>
            </div>
            <div className="flex min-h-[1.5em] gap-3">
              <span className="select-none text-white/25">2</span>
              <p className="m-0 text-white/90">
                {line2Visible}
                {charCount > FULL_LINE_1.length && (
                  <span className="kl-caret ml-0.5 inline-block h-[1.1em] w-[7px] translate-y-[2px] bg-white" />
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Hero CTA */}
        <div className="mt-9 flex flex-col items-center gap-3.5">
          <button
            type="button"
            onClick={onStartFree}
            className="kl-cta-white kl-conic-ring"
          >
            <span>Get started for free</span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0b0d12] text-white shadow-inner">
              <ArrowRight className="h-4.5 w-4.5" />
            </span>
          </button>
          <p className="text-[13px] text-white/48">
            Preview the viral formats Klipilot matches for your brand before you pay.
          </p>
        </div>
      </div>

      {/* Infinite Organic Revenue Marquee */}
      <div className="relative mt-16 overflow-hidden">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-[#01040a] to-transparent md:w-44" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-[#01040a] to-transparent md:w-44" />
        <div className="kl-marquee-track gap-12 px-6 md:gap-16">
          {marqueeBrands.map((brand, idx) => (
            <div
              key={`${brand.id}-${idx}`}
              className="flex shrink-0 items-center gap-3.5 opacity-85 transition-opacity hover:opacity-100"
            >
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[13px] font-bold text-white shadow-lg"
                style={{
                  background: `linear-gradient(145deg, ${brand.accent}, #0f172a)`,
                  boxShadow: `inset 0 1px 0 rgba(255,255,255,0.35), 0 8px 20px -8px ${brand.accent}80`,
                }}
              >
                {brand.initials}
              </span>
              <div className="text-left">
                <div className="text-[14px] font-semibold leading-tight text-white">
                  {brand.name}
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-[12px] text-white/58">
                  <TrendingUp className="h-3 w-3 text-emerald-400" />
                  <span className="font-semibold text-white/90">
                    {formatRevenueM(brand.revenueUsdM, currency)}
                  </span>
                  <span>earned organically*</span>
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-[11.5px] text-white/38">
          * Illustrative modeled estimates based on short-form organic attribution benchmarks
        </p>
      </div>
    </section>
  );
};
