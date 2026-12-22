import React, { useState } from 'react';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import {
  BRAND_LEADERBOARD,
  formatRevenueM,
  type BrandMetric,
  type CurrencyCode,
} from '../data/klipraData';
import { VisualFrame } from './VisualFrame';

interface RevenueSheetProps {
  currency: CurrencyCode;
  onGetStarted: () => void;
}

type CategoryFilter = 'All' | 'SaaS' | 'E-commerce' | 'Consumer Apps';

export const RevenueSheet: React.FC<RevenueSheetProps> = ({ currency, onGetStarted }) => {
  const [expandedId, setExpandedId] = useState<string>('cloudshelf');
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [selectedVideo, setSelectedVideo] = useState<{
    brand: BrandMetric;
    video: BrandMetric['videos'][number];
  } | null>(null);

  const filtered =
    category === 'All'
      ? BRAND_LEADERBOARD
      : BRAND_LEADERBOARD.filter((b) => b.category === category);

  const maxRev = Math.max(...BRAND_LEADERBOARD.map((b) => b.revenueUsdM));

  return (
    <div
      id="leaderboard"
      data-nav-theme="light"
      className="relative z-10 mx-auto max-w-[1440px] rounded-[36px] bg-white px-5 py-20 text-[#0f0f10] shadow-[0_32px_100px_-20px_rgba(0,0,0,0.65)] sm:rounded-[48px] md:px-10 md:py-28"
    >
      {/* Subtle architectural guide lines matching editorial rhythm */}
      <div className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-full max-w-[1180px] -translate-x-1/2 border-x border-[#0f0f10]/[0.05] lg:block" />

      <div className="relative mx-auto max-w-[1040px]">
        <div className="text-center">
          <h2 className="font-display mx-auto max-w-[680px] text-[36px] font-bold leading-[1.06] tracking-[-0.04em] text-[#0f0f10] sm:text-[48px] md:text-[54px]">
            See which videos actually sell for your competitors
          </h2>

          {/* Category Filter Pills */}
          <div className="mt-7 inline-flex flex-wrap justify-center gap-1.5 rounded-full bg-[#0f0f10]/[0.05] p-1">
            {(['All', 'SaaS', 'E-commerce', 'Consumer Apps'] as CategoryFilter[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  const next =
                    cat === 'All'
                      ? BRAND_LEADERBOARD[0]
                      : BRAND_LEADERBOARD.find((b) => b.category === cat);
                  if (next) setExpandedId(next.id);
                }}
                className={`rounded-full px-4 py-1.5 text-[13px] font-semibold transition cursor-pointer ${
                  category === cat
                    ? 'bg-[#0f0f10] text-white shadow-sm'
                    : 'text-[#0f0f10]/65 hover:text-[#0f0f10]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Leaderboard Card */}
        <div className="mt-10 overflow-hidden rounded-[26px] border border-[#0f0f10]/[0.09] bg-white shadow-[0_18px_60px_-28px_rgba(15,15,16,0.16)]">
          {/* Header Row */}
          <div className="flex items-center justify-between border-b border-[#0f0f10]/[0.07] px-6 py-3.5 text-[11px] font-semibold tracking-[0.08em] text-[#0f0f10]/45 uppercase">
            <span>Brand</span>
            <span>Earned organically*</span>
          </div>

          <div className="divide-y divide-[#0f0f10]/[0.07]">
            {filtered.map((brand, idx) => {
              const isOpen = expandedId === brand.id;
              const widthPct = Math.max(8, (brand.revenueUsdM / maxRev) * 100);
              return (
                <div key={brand.id} className="bg-white">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? '' : brand.id)}
                    className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 px-5 py-5 text-left transition hover:bg-[#0f0f10]/[0.015] md:grid-cols-[26px_220px_1fr_140px_36px] md:px-6 cursor-pointer"
                  >
                    <span className="font-mono-code text-[13px] text-[#0f0f10]/45">
                      {idx + 1}
                    </span>

                    <div className="flex items-center gap-3.5">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[13px] font-bold text-white shadow-sm"
                        style={{
                          background: `linear-gradient(145deg, ${brand.accent}, #111827)`,
                        }}
                      >
                        {brand.initials}
                      </span>
                      <div>
                        <div className="text-[15.5px] font-semibold leading-tight text-[#0f0f10]">
                          {brand.name}
                        </div>
                        <div className="mt-0.5 text-[13px] text-[#0f0f10]/55">
                          {brand.tagline}
                        </div>
                      </div>
                    </div>

                    {/* Proportional Revenue Bar */}
                    <div className="hidden pr-4 md:block">
                      <div className="h-[3px] w-full overflow-hidden rounded-full bg-[#0f0f10]/[0.07]">
                        <div
                          className="h-full rounded-full bg-[#0f0f10] transition-all duration-700 ease-out"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>

                    <span className="text-right font-display text-[16px] font-bold tabular-nums text-[#0f0f10] sm:text-[17px]">
                      {formatRevenueM(brand.revenueUsdM, currency)}
                    </span>

                    <span
                      className={`hidden h-9 w-9 items-center justify-center rounded-full border transition md:flex ${
                        isOpen
                          ? 'border-[#0f0f10] bg-[#0f0f10] text-white'
                          : 'border-[#0f0f10]/15 text-[#0f0f10]/65'
                      }`}
                    >
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </span>
                  </button>

                  {/* Expandable Viral Videos Panel */}
                  <div className="kl-accordion-body" data-open={isOpen}>
                    <div className="kl-accordion-inner">
                      <div className="px-5 pb-6 md:pl-[68px] md:pr-8">
                        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                          <span className="font-semibold text-[#0f0f10]/85">
                            Top-converting videos
                          </span>
                          <span className="font-mono-code text-[12px] text-[#0f0f10]/48">
                            {brand.videosCount} · {brand.totalViews}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                          {brand.videos.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => setSelectedVideo({ brand, video: v })}
                              className="group text-left cursor-pointer focus:outline-none"
                            >
                              <VisualFrame
                                theme={v.theme}
                                alt={v.hook}
                                className="aspect-[9/14] w-full rounded-[16px] shadow-md ring-1 ring-black/5"
                              >
                                <span className="absolute top-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                                  {v.format}
                                </span>
                                <div className="absolute inset-x-2.5 bottom-2.5">
                                  <div className="text-[13px] font-bold leading-tight text-white">
                                    {v.visits}
                                  </div>
                                  <div className="text-[11px] text-white/78">
                                    {v.views}
                                  </div>
                                </div>
                              </VisualFrame>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-5 text-center text-[12px] text-[#0f0f10]/45">
          * Illustrative modeled estimates based on short-form organic attribution benchmarks
        </p>

        <div className="mt-9 flex justify-center">
          <button
            type="button"
            onClick={onGetStarted}
            className="kl-cta-blue px-7 py-3.5 text-[15.5px]"
          >
            Get started
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      </div>

      {/* Video Hook Breakdown Modal */}
      {selectedVideo && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          onClick={() => setSelectedVideo(null)}
        >
          <div
            className="relative grid w-full max-w-[660px] overflow-hidden rounded-[28px] bg-[#0b0e15] text-white shadow-2xl ring-1 ring-white/15 sm:grid-cols-[240px_1fr]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedVideo(null)}
              className="absolute top-3.5 right-3.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white/80 hover:bg-black/80 cursor-pointer"
              aria-label="Close breakdown"
            >
              <X className="h-4 w-4" />
            </button>

            <VisualFrame
              theme={selectedVideo.video.theme}
              className="h-[260px] sm:h-full"
            >
              <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm">
                {selectedVideo.video.format}
              </span>
            </VisualFrame>

            <div className="flex flex-col justify-between p-6">
              <div>
                <div className="text-[12px] font-semibold uppercase tracking-wider text-[#60a5fa]">
                  {selectedVideo.brand.name} · Breakdown
                </div>
                <h3 className="font-display mt-2 text-[22px] font-bold leading-snug">
                  {selectedVideo.video.hook}
                </h3>

                <div className="mt-5 grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl bg-white/[0.06] p-3">
                    <div className="text-[10.5px] text-white/50">Views</div>
                    <div className="mt-0.5 text-[15px] font-bold">{selectedVideo.video.views.split(' ')[0]}</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.06] p-3">
                    <div className="text-[10.5px] text-white/50">Visits</div>
                    <div className="mt-0.5 text-[15px] font-bold">{selectedVideo.video.visits.split(' ')[0]}</div>
                  </div>
                  <div className="rounded-xl bg-emerald-500/15 p-3">
                    <div className="text-[10.5px] text-emerald-300">3s Hold</div>
                    <div className="mt-0.5 text-[15px] font-bold text-emerald-300">{selectedVideo.video.retention}</div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedVideo(null);
                  onGetStarted();
                }}
                className="kl-cta-blue mt-6 w-full py-3 text-[14.5px]"
              >
                Remake this format for my brand
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
