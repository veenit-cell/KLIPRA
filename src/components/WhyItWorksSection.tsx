import React, { useState } from 'react';
import { Check, GripVertical } from 'lucide-react';
import { WHY_PILLARS } from '../data/klipraData';

export const WhyItWorksSection: React.FC = () => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [scrub, setScrub] = useState(50);

  const selectPillar = (idx: number) => {
    setActiveIdx(idx);
    setScrub(WHY_PILLARS[idx].scrubDefault);
  };

  return (
    <section
      data-nav-theme="dark"
      className="relative mx-auto max-w-[1160px] px-5 pt-10 pb-24 md:pt-16 md:pb-32"
    >
      <div className="flex flex-col items-center text-center">
        <span className="kl-eyebrow">
          <span className="kl-eyebrow-dot" />
          Why it works
        </span>
        <h2 className="font-display mt-5 max-w-[820px] text-[34px] font-bold leading-[1.06] tracking-[-0.04em] text-white sm:text-[46px] md:text-[52px]">
          It invents nothing.
          <br />
          It remakes what already made millions of views.
        </h2>
      </div>

      <div className="mt-14 grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16">
        {/* Left: Numbered Interactive Accordion */}
        <div>
          <ul className="divide-y divide-white/[0.1] border-y border-white/[0.1]">
            {WHY_PILLARS.map((pillar, idx) => {
              const isOpen = idx === activeIdx;
              return (
                <li key={pillar.num}>
                  <button
                    type="button"
                    onClick={() => selectPillar(idx)}
                    className="flex w-full items-center justify-between py-6 text-left transition cursor-pointer"
                  >
                    <div className="flex items-baseline gap-5">
                      <span
                        className={`font-mono-code text-[13px] ${
                          isOpen ? 'text-[#60a5fa]' : 'text-white/35'
                        }`}
                      >
                        {pillar.num}
                      </span>
                      <span
                        className={`font-display text-[32px] font-bold tracking-[-0.035em] transition sm:text-[38px] ${
                          isOpen ? 'text-white' : 'text-white/32 hover:text-white/60'
                        }`}
                      >
                        {pillar.title}
                      </span>
                    </div>
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full border transition ${
                        isOpen
                          ? 'border-[#2e8bff] bg-[#2e8bff]/20 text-[#60a5fa]'
                          : 'border-white/15 text-white/35'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  </button>

                  <div className="kl-accordion-body" data-open={isOpen}>
                    <div className="kl-accordion-inner">
                      <div className="pb-6 pl-10 pr-6">
                        <span className="font-mono-code text-[11.5px] text-[#60a5fa]">
                          {pillar.window}
                        </span>
                        <p className="mt-1.5 text-[15.5px] leading-relaxed text-white/70">
                          {pillar.summary}
                        </p>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="mt-7 max-w-[420px] text-[15px] leading-relaxed text-white/52">
            500,000+ viral short-form videos indexed. Klipilot selects the exact template that matches your audience.
          </p>
        </div>

        {/* Right: Draggable Before / After Phone Comparison Mockup */}
        <div className="flex flex-col items-center">
          <div className="relative h-[540px] w-[304px] overflow-hidden rounded-[44px] border-[6px] border-[#1c2330] bg-[#080b12] shadow-[0_32px_90px_-16px_rgba(0,0,0,0.9),0_0_80px_-20px_rgba(46,139,255,0.5)] select-none sm:h-[580px] sm:w-[326px]">
            {/* Base layer: Original viral video */}
            <img
              src="/images/remake-original.jpg"
              alt="Original viral overhead pistachio cookie skillet video frame"
              className="absolute inset-0 h-full w-full object-cover"
              draggable={false}
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/65 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 to-transparent" />

            {/* Overlay layer: Your brand remake clipped to scrub % */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 0 0 ${scrub}%)` }}
            >
              <img
                src="/images/remake-brand.jpg"
                alt="Remade brand overhead chocolate espresso tart video frame"
                className="h-full w-full object-cover"
                draggable={false}
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#041436]/75 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#041436]/85 to-transparent" />
            </div>

            {/* Dynamic Island */}
            <div className="pointer-events-none absolute top-3 left-1/2 z-30 h-5 w-20 -translate-x-1/2 rounded-full bg-black/90" />

            {/* Top Pills */}
            <div className="pointer-events-none absolute inset-x-3 top-11 z-20 flex items-center justify-between gap-2">
              <span className="rounded-full bg-black/65 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-md">
                Original · 67.6M
              </span>
              <span className="rounded-full bg-[#2e8bff]/90 px-2.5 py-1 text-[10.5px] font-semibold text-white shadow-lg backdrop-blur-md">
                Your version
              </span>
            </div>

            {/* Vertical Divider Handle */}
            <div
              className="pointer-events-none absolute inset-y-0 z-20 w-[2px] bg-white shadow-[0_0_16px_rgba(255,255,255,0.9)]"
              style={{ left: `${scrub}%` }}
            >
              <div className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#0b0e15] shadow-xl">
                <GripVertical className="h-4 w-4" />
              </div>
            </div>

            {/* Interactive Scrub Range Overlay */}
            <input
              type="range"
              min={8}
              max={92}
              value={scrub}
              onChange={(e) => setScrub(Number(e.target.value))}
              aria-label="Compare original viral frame with brand remake"
              className="absolute inset-0 z-30 h-full w-full cursor-ew-resize opacity-0"
            />

            {/* Bottom Comparison Annotations */}
            <div className="pointer-events-none absolute inset-x-3 bottom-4 z-20 flex items-center justify-between gap-2 text-[10.5px]">
              <span className="max-w-[46%] rounded-lg bg-black/65 px-2 py-1 text-white/90 backdrop-blur-sm">
                {WHY_PILLARS[activeIdx].originalNote}
              </span>
              <span className="max-w-[46%] rounded-lg bg-[#0f5be8]/85 px-2 py-1 text-right text-white backdrop-blur-sm">
                {WHY_PILLARS[activeIdx].remakeNote}
              </span>
            </div>
          </div>

          <span className="mt-4 text-[12.5px] text-white/48">
            Drag left or right to compare original vs remake
          </span>
        </div>
      </div>
    </section>
  );
};
