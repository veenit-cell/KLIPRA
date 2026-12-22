import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronRight,
  Cpu,
  Film,
  Headphones,
  Info,
  Layers,
  Lock,
  Minus,
  PenTool,
  Search,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import {
  CURRENCIES,
  formatMoney,
  PRICING_PLANS,
  type CurrencyCode,
} from '../data/klipraData';

interface PricingSectionProps {
  currency: CurrencyCode;
  onChangeCurrency: (c: CurrencyCode) => void;
  onSelectPlan: (planName: string) => void;
}

export const PricingSection: React.FC<PricingSectionProps> = ({
  currency,
  onChangeCurrency,
  onSelectPlan,
}) => {
  const [annual, setAnnual] = useState(true);
  const [proTierIdx, setProTierIdx] = useState(0);
  const [activeTip, setActiveTip] = useState<string | null>(null);

  return (
    <section
      id="pricing"
      data-nav-theme="dark"
      className="relative mx-auto max-w-[1200px] px-5 pt-24 pb-16 md:pt-32 md:pb-24"
    >
      <div className="flex flex-col items-center text-center">
        <h2 className="font-display text-[38px] font-bold leading-[1.06] tracking-[-0.04em] text-white sm:text-[50px] md:text-[56px]">
          Clear prices, no lock-in
        </h2>

        {/* Billing Toggle + Currency Switcher */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <div
            role="radiogroup"
            aria-label="Billing interval"
            className="inline-flex items-center rounded-full border border-white/[0.1] bg-white/[0.04] p-1"
          >
            <button
              type="button"
              role="radio"
              aria-checked={!annual}
              onClick={() => setAnnual(false)}
              className={`rounded-full px-5 py-2 text-[14px] font-medium transition cursor-pointer ${
                !annual ? 'bg-white/[0.12] text-white shadow-sm' : 'text-white/55 hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={annual}
              onClick={() => setAnnual(true)}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-[14px] font-medium transition cursor-pointer ${
                annual ? 'bg-white/[0.12] text-white shadow-sm' : 'text-white/55 hover:text-white'
              }`}
            >
              Annual
              <span className="rounded-full bg-[#2e8bff]/25 px-2 py-0.5 text-[11.5px] font-semibold text-[#60a5fa]">
                up to −33%
              </span>
            </button>
          </div>

          <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.1] bg-white/[0.04] p-1">
            {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeCurrency(code)}
                className={`rounded-full px-3 py-1.5 font-mono-code text-[12px] font-medium transition cursor-pointer ${
                  currency === code
                    ? 'bg-white text-[#0b0d12]'
                    : 'text-white/55 hover:text-white'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="mt-12 grid gap-5 lg:grid-cols-3">
        {PRICING_PLANS.map((plan) => {
          const tier = plan.tierOptions ? plan.tierOptions[proTierIdx] : null;
          const monthlyPrice = tier ? tier.monthlyUsd : plan.monthlyUsd;
          const annualMoPrice = tier ? tier.annualUsdPerMo : plan.annualUsdPerMo;
          const activeCredits = tier ? tier.credits : plan.credits;
          const displayedUsd = annual ? annualMoPrice : monthlyPrice;
          const oneMinVideos = Math.floor(activeCredits / 7);
          const aiClips = Math.floor(activeCredits / 30);

          return (
            <article
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-[26px] p-7 transition duration-300 ${
                plan.highlight
                  ? 'border border-[#2e8bff]/55 bg-[radial-gradient(120%_70%_at_50%_0%,rgba(46,139,255,0.22)_0%,rgba(11,14,21,0.98)_55%,#090c12_100%)] shadow-[0_0_80px_-24px_rgba(46,139,255,0.6),inset_0_1px_0_rgba(255,255,255,0.18)]'
                  : 'border border-white/[0.09] bg-[#0b0e14]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[20px] font-bold text-white">
                    {plan.name}
                  </h3>
                  {plan.highlight && (
                    <span className="rounded-full bg-[#2e8bff]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#60a5fa]">
                      Most popular
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[14px] text-white/52">{plan.tagline}</p>

                {/* Price */}
                <div className="mt-6 flex min-h-[112px] flex-col justify-start">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1.5">
                    {annual && (
                      <span className="text-[17px] text-white/38 line-through tabular-nums">
                        {formatMoney(monthlyPrice, currency)}
                      </span>
                    )}
                    <span className="font-display text-[36px] font-bold leading-none tracking-[-0.04em] text-white tabular-nums xl:text-[40px]">
                      {formatMoney(displayedUsd, currency)}
                    </span>
                    {annual && (
                      <span className="whitespace-nowrap rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[11px] font-semibold text-white/85">
                        Save {plan.savePct}%
                      </span>
                    )}
                  </div>

                  <p className="mt-2.5 text-[13px] text-white/50">
                    {annual ? 'per month, billed yearly' : 'per month, cancel anytime'}
                  </p>
                  {annual && (
                    <p className="mt-0.5 text-[12.5px] text-white/38">
                      billed {formatMoney(annualMoPrice * 12, currency)} a year
                    </p>
                  )}
                </div>

                {/* Pro Credit Segmented Picker */}
                {plan.tierOptions ? (
                  <div className="mt-5">
                    <div
                      role="radiogroup"
                      aria-label="Monthly credits"
                      className="grid grid-cols-3 gap-1 rounded-full border border-white/[0.1] bg-black/35 p-1"
                    >
                      {plan.tierOptions.map((opt, idx) => (
                        <button
                          key={opt.credits}
                          type="button"
                          role="radio"
                          aria-checked={proTierIdx === idx}
                          onClick={() => setProTierIdx(idx)}
                          className={`rounded-full py-1.5 text-[12px] font-semibold transition cursor-pointer ${
                            proTierIdx === idx
                              ? 'bg-white/[0.14] text-white shadow-sm'
                              : 'text-white/50 hover:text-white/85'
                          }`}
                        >
                          {opt.credits.toLocaleString('en-US')}
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 text-center text-[12px] text-white/52">
                      ≈ {oneMinVideos.toLocaleString('en-US')} 1-min videos/mo, scripted & edited
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 h-[58px]" />
                )}

                {/* CTA */}
                <button
                  type="button"
                  onClick={() => onSelectPlan(`${plan.name} (${activeCredits.toLocaleString('en-US')} credits)`)}
                  className={`mt-4 w-full py-3.5 text-[15px] ${
                    plan.highlight ? 'kl-cta-blue' : 'kl-cta-pill-white'
                  }`}
                >
                  Get started
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full ${
                      plan.highlight ? 'bg-white/20 text-white' : 'bg-black/[0.06] text-[#0b0d12]'
                    }`}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </button>

                <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11.5px] text-white/40">
                  <Lock className="h-3 w-3 shrink-0" />
                  Secure checkout · instant credit top-ups
                </p>

                {/* Features List */}
                <div className="mt-7 border-t border-dashed border-white/[0.12] pt-6">
                  <div className="text-[12px] font-semibold text-white/45">Features</div>
                  <ul className="mt-4 space-y-3 text-[14px]">
                    {[
                      { icon: BookOpen, label: 'Viral Library', enabled: true },
                      { icon: Search, label: 'Super Search', enabled: true },
                      { icon: Layers, label: 'Proven templates', enabled: true },
                      { icon: PenTool, label: 'Script Studio', enabled: true },
                      { icon: Film, label: 'Auto Editing', enabled: true },
                      { icon: Cpu, label: 'Klipra MCP', enabled: true },
                      { icon: Headphones, label: 'Priority support', enabled: plan.prioritySupport },
                    ].map((f) => {
                      const Icon = f.icon;
                      return (
                        <li
                          key={f.label}
                          className={`flex items-center justify-between ${
                            f.enabled ? 'text-white/92' : 'text-white/30'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <Icon className="h-4 w-4 text-white/45" />
                            {f.label}
                          </span>
                          {f.enabled ? (
                            <Check className="h-4 w-4 text-white/75" />
                          ) : (
                            <Minus className="h-4 w-4 text-white/25" />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Quotas List */}
                <div className="mt-7 border-t border-white/[0.08] pt-6">
                  <div className="text-[12px] font-semibold text-white/45">Quotas</div>
                  <ul className="mt-4 space-y-3 text-[14px]">
                    <li className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2.5 text-white/85">
                        <Zap className="h-4 w-4 text-white/45" />
                        Monthly credits
                      </span>
                      <span className="font-semibold text-white tabular-nums">
                        {activeCredits.toLocaleString('en-US')}
                      </span>
                    </li>
                    <li className="relative flex items-center justify-between">
                      <span className="inline-flex items-center gap-2.5 text-white/85">
                        <Video className="h-4 w-4 text-white/45" />
                        1-min videos
                        <button
                          type="button"
                          onMouseEnter={() => setActiveTip(`${plan.id}-vid`)}
                          onMouseLeave={() => setActiveTip(null)}
                          onClick={() =>
                            setActiveTip(activeTip === `${plan.id}-vid` ? null : `${plan.id}-vid`)
                          }
                          aria-label="Video credit rate info"
                          className="text-white/35 hover:text-white/75 cursor-pointer"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </span>
                      <span className="font-semibold text-white tabular-nums">
                        ≈ {oneMinVideos.toLocaleString('en-US')}
                      </span>
                      {activeTip === `${plan.id}-vid` && (
                        <span className="absolute -top-8 left-0 z-10 rounded-lg bg-[#1c2330] px-2.5 py-1 text-[11px] text-white shadow-xl ring-1 ring-white/15">
                          Scripted and auto-edited, 7 credits each
                        </span>
                      )}
                    </li>
                    <li className="relative flex items-center justify-between">
                      <span className="inline-flex items-center gap-2.5 text-white/85">
                        <Film className="h-4 w-4 text-white/45" />
                        AI B-roll clips
                        <button
                          type="button"
                          onMouseEnter={() => setActiveTip(`${plan.id}-broll`)}
                          onMouseLeave={() => setActiveTip(null)}
                          onClick={() =>
                            setActiveTip(activeTip === `${plan.id}-broll` ? null : `${plan.id}-broll`)
                          }
                          aria-label="B-roll credit rate info"
                          className="text-white/35 hover:text-white/75 cursor-pointer"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </span>
                      <span className="font-semibold text-white tabular-nums">
                        ≈ {aiClips.toLocaleString('en-US')}
                      </span>
                      {activeTip === `${plan.id}-broll` && (
                        <span className="absolute -top-8 left-0 z-10 rounded-lg bg-[#1c2330] px-2.5 py-1 text-[11px] text-white shadow-xl ring-1 ring-white/15">
                          30 credits per 4-second generated clip
                        </span>
                      )}
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2.5 text-white/85">
                        <Search className="h-4 w-4 text-white/45" />
                        Super Search
                      </span>
                      <span className="font-semibold text-white">{plan.searchQuota}</span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2.5 text-white/85">
                        <Users className="h-4 w-4 text-white/45" />
                        Users
                      </span>
                      <span className="font-semibold text-white">{plan.users}</span>
                    </li>
                  </ul>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
