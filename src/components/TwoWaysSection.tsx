import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  Shuffle,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  ACCESSORIES,
  EYE_COLORS,
  HAIR_COLORS,
  HAIRSTYLES,
  type FrameTheme,
} from '../data/klipraData';
import { VisualFrame } from './VisualFrame';

interface TwoWaysSectionProps {
  onOpenModal: () => void;
}

const FACE_STEPS = ['Script', 'Filming', 'Editing', 'Posted'] as const;
const CREATOR_GRID: { theme: FrameTheme; status: string }[] = [
  { theme: 'skincare', status: 'Tomorrow' },
  { theme: 'coffee', status: 'Posted' },
  { theme: 'unboxing', status: 'Posted' },
  { theme: 'fitness', status: 'Posted' },
  { theme: 'desk', status: 'Posted' },
  { theme: 'bakery', status: 'Posted' },
];

export const TwoWaysSection: React.FC<TwoWaysSectionProps> = ({ onOpenModal }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [hairColorIdx, setHairColorIdx] = useState(1);
  const [hairstyleIdx, setHairstyleIdx] = useState(0);
  const [eyeIdx, setEyeIdx] = useState(0);
  const [accIdx, setAccIdx] = useState(0);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const t = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % FACE_STEPS.length);
    }, 3600);
    return () => window.clearInterval(t);
  }, []);

  const triggerGenerate = () => {
    setGenerating(true);
    window.setTimeout(() => setGenerating(false), 1200);
  };

  const handleShuffle = () => {
    setHairColorIdx(Math.floor(Math.random() * HAIR_COLORS.length));
    setHairstyleIdx(Math.floor(Math.random() * HAIRSTYLES.length));
    setEyeIdx(Math.floor(Math.random() * EYE_COLORS.length));
    setAccIdx(Math.floor(Math.random() * ACCESSORIES.length));
    triggerGenerate();
  };

  const activeHair = HAIR_COLORS[hairColorIdx];

  return (
    <section
      id="ways"
      data-nav-theme="dark"
      className="relative mx-auto max-w-[1220px] px-5 pt-10 pb-24 md:pt-16 md:pb-32"
    >
      <div className="flex flex-col items-center text-center">
        <span className="kl-eyebrow">
          <span className="kl-eyebrow-dot" />
          Two ways to use it
        </span>
        <h2 className="font-display mt-5 max-w-[780px] text-[38px] font-bold leading-[1.06] tracking-[-0.04em] text-white sm:text-[48px] md:text-[56px]">
          You film yourself.
          <br />
          Or an AI does it for you.
        </h2>
      </div>

      {/* Split Cards + Center OR Badge */}
      <div className="relative mt-14 grid gap-5 lg:grid-cols-2 lg:gap-6">
        {/* Center floating OR badge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 z-20 hidden h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#080b12] text-[12px] font-bold tracking-[0.06em] text-white shadow-[0_0_32px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.2)] lg:flex"
        >
          OR
        </div>

        {/* Left Card: With Your Face */}
        <article className="flex flex-col justify-between rounded-[28px] border border-white/[0.1] bg-gradient-to-b from-[#0f131c] to-[#080b11] p-6 sm:p-9">
          <div>
            <h3 className="font-display text-[30px] font-bold tracking-[-0.035em] text-white sm:text-[34px]">
              With your face
            </h3>
            <p className="mt-2.5 max-w-[400px] text-[15.5px] leading-relaxed text-white/65">
              Klipilot writes the hook and scrolls your script while you hit record from your phone.
            </p>
            <button
              type="button"
              onClick={onOpenModal}
              className="kl-cta-blue mt-6 px-5 py-2.5 text-[14.5px]"
            >
              See the steps
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>

          {/* Interactive Workflow Preview */}
          <div className="mt-8 rounded-[22px] border border-white/[0.08] bg-[#0b1019] p-5">
            <div className="flex items-center gap-2.5 text-[13.5px] font-medium text-white/88">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#4da0ff] to-[#0047ff]">
                <Zap className="h-3.5 w-3.5 fill-white text-white" />
              </span>
              <span>
                {stepIdx === 0 && 'Klipilot is writing your script…'}
                {stepIdx === 1 && 'Teleprompter active · 1.4x pace'}
                {stepIdx === 2 && 'Auto-cutting pauses & syncing captions…'}
                {stepIdx === 3 && 'Live on TikTok, Reels & Shorts!'}
              </span>
            </div>

            <div className="mt-4 min-h-[168px] overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111722] p-4">
              {stepIdx === 0 && (
                <div className="kl-msg-in space-y-3 text-left">
                  <div className="flex gap-4">
                    <span className="font-mono-code w-12 shrink-0 text-[11px] font-medium uppercase text-[#60a5fa]">Hook</span>
                    <p className="text-[15px] font-medium leading-snug text-white">
                      3 things I wish I knew before opening my shop.
                    </p>
                  </div>
                  <div className="flex gap-4 border-t border-white/[0.06] pt-3">
                    <span className="font-mono-code w-12 shrink-0 text-[11px] font-medium uppercase text-[#60a5fa]">Script</span>
                    <p className="text-[14.5px] leading-relaxed text-white/78">
                      Number 2 is the real reason customers keep coming back every weekend.
                      <br />
                      <span className="mt-1 inline-block text-white/55">Link in bio to grab our launch kit.</span>
                    </p>
                  </div>
                </div>
              )}

              {stepIdx === 1 && (
                <div className="kl-msg-in relative h-[136px] overflow-hidden rounded-xl bg-black/50 px-5 text-center">
                  <div className="pointer-events-none absolute inset-x-0 top-1/2 h-9 -translate-y-1/2 border-y border-[#2e8bff]/40 bg-[#2e8bff]/10" />
                  <div className="kl-prompter-run space-y-4 text-[18px] font-semibold leading-snug text-white">
                    <p>3 things I wish I knew</p>
                    <p>before opening my shop.</p>
                    <p className="text-[#60a5fa]">Number 2 is why</p>
                    <p>customers come back.</p>
                    <p>Tap link in bio to try it.</p>
                  </div>
                </div>
              )}

              {stepIdx === 2 && (
                <div className="kl-msg-in flex items-center gap-4">
                  <VisualFrame theme="studio" className="h-[132px] w-[86px] shrink-0 rounded-xl">
                    <span className="absolute inset-x-1.5 bottom-3 rounded bg-black/70 px-1 py-0.5 text-center text-[9px] font-bold text-[#60a5fa]">
                      #2 WHY
                    </span>
                  </VisualFrame>
                  <div className="flex-1 space-y-2.5 text-left text-[13px]">
                    <div className="flex items-center justify-between text-white/80">
                      <span>Dead-air trim</span>
                      <span className="font-mono-code text-emerald-400">−8.2s</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-[#2e8bff] to-[#60a5fa]" />
                    </div>
                    <div className="flex items-center justify-between text-white/80">
                      <span>Dynamic zooms</span>
                      <span className="font-mono-code text-[#60a5fa]">5 added</span>
                    </div>
                    <div className="text-[11.5px] text-white/50">
                      1080×1920 · 60fps · Loudness normalized
                    </div>
                  </div>
                </div>
              )}

              {stepIdx === 3 && (
                <div className="kl-msg-in grid grid-cols-3 gap-2.5 pt-2 text-center">
                  {[
                    { label: 'TikTok', stat: '142K', note: 'views · 4h' },
                    { label: 'Reels', stat: '89K', note: 'views · 4h' },
                    { label: 'Shorts', stat: '54K', note: 'views · 4h' },
                  ].map((s) => (
                    <div key={s.label} className="rounded-xl border border-emerald-400/20 bg-emerald-500/10 p-3">
                      <div className="text-[11.5px] font-medium text-emerald-300">{s.label}</div>
                      <div className="font-display mt-1 text-[22px] font-bold text-white">{s.stat}</div>
                      <div className="text-[10.5px] text-white/50">{s.note}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Interactive 4-Step Progress Track */}
            <div className="mt-6 flex items-center justify-between">
              {FACE_STEPS.map((label, idx) => {
                const active = idx === stepIdx;
                const done = idx < stepIdx;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setStepIdx(idx)}
                    className="group flex flex-1 flex-col items-center gap-2 cursor-pointer"
                  >
                    <span className="relative flex w-full items-center justify-center">
                      {idx > 0 && (
                        <span
                          className={`absolute right-1/2 left-0 h-[2px] -translate-x-2 ${
                            done || active ? 'bg-[#2e8bff]' : 'bg-white/12'
                          }`}
                        />
                      )}
                      {idx < FACE_STEPS.length - 1 && (
                        <span
                          className={`absolute right-0 left-1/2 h-[2px] translate-x-2 ${
                            done ? 'bg-[#2e8bff]' : 'bg-white/12'
                          }`}
                        />
                      )}
                      <span
                        className={`relative z-10 flex h-5 w-5 items-center justify-center rounded-full border-2 transition ${
                          active
                            ? 'border-[#2e8bff] bg-[#2e8bff] shadow-[0_0_16px_rgba(46,139,255,0.9)]'
                            : done
                            ? 'border-[#2e8bff] bg-[#0b1019] text-[#2e8bff]'
                            : 'border-white/25 bg-[#0b1019]'
                        }`}
                      >
                        {active && <span className="h-2 w-2 rounded-full bg-white" />}
                        {done && <Check className="h-3 w-3" />}
                      </span>
                    </span>
                    <span
                      className={`text-[12px] font-medium transition ${
                        active ? 'text-[#60a5fa]' : 'text-white/48 group-hover:text-white/80'
                      }`}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </article>

        {/* Right Card: With Your AI Creator (Electric Blue Surface) */}
        <article className="flex flex-col justify-between rounded-[28px] border border-[#60a5fa]/35 bg-[radial-gradient(120%_80%_at_50%_0%,rgba(46,139,255,0.38)_0%,rgba(10,27,68,0.9)_48%,#050912_100%)] p-6 sm:p-9 shadow-[0_0_90px_-30px_rgba(46,139,255,0.65),inset_0_1px_0_rgba(255,255,255,0.2)]">
          {/* Interactive AI Creator Builder */}
          <div className="grid gap-3 rounded-[22px] border border-white/[0.14] bg-[#080d17]/90 p-3.5 backdrop-blur-md sm:grid-cols-[1.08fr_0.92fr]">
            {/* Left Controls */}
            <div className="flex flex-col justify-between rounded-2xl bg-[#0e1420] p-3.5">
              <div>
                <div className="text-[14px] font-semibold text-white">AI Creator</div>

                {/* Hairstyle */}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11px] text-white/55">
                    <span>Hairstyle · {HAIRSTYLES.length}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setHairstyleIdx((i) => (i + 1) % HAIRSTYLES.length);
                        triggerGenerate();
                      }}
                      className="text-white/85 hover:text-[#60a5fa] cursor-pointer"
                    >
                      {HAIRSTYLES[hairstyleIdx]} ›
                    </button>
                  </div>
                </div>

                {/* Hair Color Swatches */}
                <div className="mt-3 border-t border-white/[0.06] pt-2.5">
                  <div className="flex items-center justify-between text-[11px] text-white/55">
                    <span>Hair color · {HAIR_COLORS.length}</span>
                    <span className="font-medium text-white/90">{activeHair.name}</span>
                  </div>
                  <div className="mt-2 grid grid-cols-10 gap-1">
                    {HAIR_COLORS.map((c, idx) => (
                      <button
                        key={c.name}
                        type="button"
                        aria-label={c.name}
                        onClick={() => {
                          setHairColorIdx(idx);
                          triggerGenerate();
                        }}
                        className={`h-7 rounded-[5px] transition-transform cursor-pointer ${
                          idx === hairColorIdx
                            ? 'scale-110 ring-2 ring-white shadow-md z-10'
                            : 'hover:scale-105 opacity-85 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* Eye Color */}
                <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5 text-[11px]">
                  <span className="text-white/55">Eye color · {EYE_COLORS.length}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEyeIdx((i) => (i + 1) % EYE_COLORS.length);
                      triggerGenerate();
                    }}
                    className="text-white/85 hover:text-[#60a5fa] cursor-pointer"
                  >
                    {EYE_COLORS[eyeIdx]} ›
                  </button>
                </div>

                {/* Accessories */}
                <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.06] pt-2.5 text-[11px]">
                  <span className="text-white/55">Accessories · {ACCESSORIES.length}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAccIdx((i) => (i + 1) % ACCESSORIES.length);
                      triggerGenerate();
                    }}
                    className="text-white/85 hover:text-[#60a5fa] cursor-pointer"
                  >
                    {ACCESSORIES[accIdx]} ›
                  </button>
                </div>
              </div>

              {/* Shuffle + Generate */}
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={handleShuffle}
                  aria-label="Randomize AI creator"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/[0.06] text-white hover:bg-white/14 cursor-pointer"
                >
                  <Shuffle className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={triggerGenerate}
                  className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#3d94ff] to-[#0f5be8] text-[12.5px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(46,139,255,0.85)] transition hover:brightness-110 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {generating ? 'Rendering…' : 'Generate'}
                </button>
              </div>
            </div>

            {/* Right Preview Profile + 6-tile grid */}
            <div className="relative flex flex-col overflow-hidden rounded-2xl bg-[#0e1420] p-3">
              {generating && (
                <div className="kl-ai-forming pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-2xl">
                  <div className="kl-ai-scan absolute inset-x-0 top-0" />
                  <span className="font-mono-code rounded-full bg-black/50 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                    Synthesizing…
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2.5">
                <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ring-white/30">
                  <img
                    src="/images/creator-main.jpg"
                    alt="Maya AI creator avatar"
                    className="h-full w-full object-cover object-top"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 mix-blend-color transition-colors duration-300"
                    style={{ backgroundColor: activeHair.tint }}
                  />
                </div>
                <div className="text-left">
                  <div className="text-[13px] font-semibold leading-tight text-white">Maya</div>
                  <div className="text-[10.5px] text-white/55">Your AI creator</div>
                </div>
              </div>

              <div className="mt-2.5 inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10.5px] font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Posts every day
              </div>

              <div className="mt-2.5 grid flex-1 grid-cols-3 gap-1.5">
                {CREATOR_GRID.map((item, i) => (
                  <div
                    key={i}
                    className="relative h-[74px] overflow-hidden rounded-lg bg-[#111722] ring-1 ring-white/10"
                  >
                    <img
                      src={i === 0 ? '/images/creator-main.jpg' : `/images/${item.theme === 'bakery' ? 'remake-original' : item.theme}.jpg`}
                      alt={`Maya video ${i + 1}`}
                      className="h-full w-full object-cover object-top transition-all duration-500"
                      style={{
                        filter: i === 0 ? `saturate(${1 + (hairstyleIdx % 3) * 0.14}) contrast(1.04)` : undefined,
                        transform: i === 0 ? `scale(${1 + (accIdx % 2) * 0.08})` : undefined,
                      }}
                    />
                    <div
                      className="pointer-events-none absolute inset-0 mix-blend-color transition-colors duration-500"
                      style={{ backgroundColor: i === 0 ? activeHair.tint : 'transparent' }}
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/85 to-transparent" />
                    <span className="absolute inset-x-1 bottom-1 flex items-center gap-0.5 text-[8.5px] font-semibold text-white">
                      {item.status === 'Posted' ? '✓' : '◷'} {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8">
            <h3 className="font-display text-[30px] font-bold tracking-[-0.035em] text-white sm:text-[34px]">
              With your AI creator
            </h3>
            <p className="mt-2.5 max-w-[430px] text-[15.5px] leading-relaxed text-white/75">
              Design a brand-safe AI spokesperson. It finds viral videos, rewrites hooks, films them, and schedules after you approve.
            </p>
            <button
              type="button"
              onClick={onOpenModal}
              className="kl-cta-blue mt-6 px-5 py-2.5 text-[14.5px]"
            >
              See the steps
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>
        </article>
      </div>
    </section>
  );
};
