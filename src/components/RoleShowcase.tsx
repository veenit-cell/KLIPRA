import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCheck,
  Eye,
  Mic,
  Pause,
  PenTool,
  Play,
  Scissors,
  Search,
  Send,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { ROLE_DEMOS, type RoleTabId } from '../data/klipraData';
import { VisualFrame } from './VisualFrame';

interface RoleShowcaseProps {
  activeRole: RoleTabId;
  onChangeRole: (role: RoleTabId) => void;
}

const TAB_ICONS: Record<RoleTabId, React.ElementType> = {
  finding: Search,
  publishing: Send,
  editing: Scissors,
  spying: Eye,
  script: PenTool,
  ai_creator: Sparkles,
};

const WAVE_BARS = [24, 52, 74, 38, 92, 62, 42, 86, 68, 30, 78, 56, 44, 96, 60, 36, 70, 48, 82, 54, 32, 66, 42, 28];

export const RoleShowcase: React.FC<RoleShowcaseProps> = ({ activeRole, onChangeRole }) => {
  const [playing, setPlaying] = useState(false);
  const [playPct, setPlayPct] = useState(0);
  const [approved, setApproved] = useState(false);

  const demo = ROLE_DEMOS.find((r) => r.id === activeRole) ?? ROLE_DEMOS[1];

  useEffect(() => {
    setPlaying(false);
    setPlayPct(0);
    setApproved(false);
  }, [activeRole]);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setPlayPct((prev) => {
        if (prev >= 100) {
          setPlaying(false);
          return 0;
        }
        return prev + 5;
      });
    }, 180);
    return () => window.clearInterval(t);
  }, [playing]);

  return (
    <section
      id="roles"
      data-nav-theme="dark"
      className="relative mx-auto max-w-[1200px] px-5 pt-10 pb-20 md:pt-16 md:pb-28"
    >
      {/* Conversational Stage */}
      <div className="mx-auto max-w-[780px]">
        <div
          key={demo.id}
          className="kl-msg-in flex flex-col gap-5"
        >
          {/* User Outgoing WhatsApp Bubble */}
          <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-4">
            <span className="font-display text-[32px] font-bold tracking-[-0.04em] text-white sm:text-[42px]">
              Klipilot,
            </span>

            <div className="relative w-full max-w-[460px] rounded-[20px] rounded-tr-[6px] bg-[#005c4b] px-4 py-3.5 text-[#e9edef] shadow-[0_18px_46px_-18px_rgba(0,92,75,0.85),inset_0_1px_0_rgba(255,255,255,0.12)]">
              {demo.userVoice ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPlaying((p) => !p)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 cursor-pointer"
                      aria-label={playing ? 'Pause voice note' : 'Play voice note'}
                    >
                      {playing ? <Pause className="h-4 w-4 fill-white" /> : <Play className="h-4 w-4 translate-x-[1px] fill-white" />}
                    </button>
                    <div className="flex flex-1 items-center gap-[3px] h-7">
                      {WAVE_BARS.map((h, i) => {
                        const active = (i / WAVE_BARS.length) * 100 <= playPct;
                        return (
                          <span
                            key={i}
                            className={`w-[3px] rounded-full transition-colors ${
                              active ? 'bg-white' : 'bg-white/35'
                            }`}
                            style={{
                              height: `${Math.max(20, h)}%`,
                              animation: playing
                                ? `kl-wave-play 0.65s ease-in-out ${i * 0.04}s infinite`
                                : undefined,
                            }}
                          />
                        );
                      })}
                    </div>
                    <span className="font-mono-code text-[11px] text-white/75">
                      {demo.voiceDuration}
                    </span>
                    <Mic className="h-4 w-4 text-[#53bdeb]" />
                  </div>
                  <p className="text-[15px] italic leading-snug text-white/95">
                    {demo.userText}
                  </p>
                </div>
              ) : (
                <p className="text-[15px] leading-snug text-white/95">{demo.userText}</p>
              )}

              <div className="mt-1.5 flex items-center justify-end gap-1 text-[11px] text-white/60">
                <span>{demo.time}</span>
                <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" />
              </div>

              {/* Reaction pill */}
              <span className="absolute -bottom-3.5 left-4 flex h-7 w-7 items-center justify-center rounded-full bg-[#1b242b] text-[14px] shadow-[0_0_0_2px_#01040a,0_6px_16px_rgba(0,0,0,0.45)]">
                {demo.reactionEmoji}
              </span>
            </div>
          </div>

          {/* Klipilot Incoming Reply */}
          <div className="flex items-start gap-3 sm:pl-6">
            <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#4da0ff] to-[#0047ff] shadow-[0_0_22px_rgba(46,139,255,0.6),inset_0_1px_0_rgba(255,255,255,0.4)]">
              <Zap className="h-5 w-5 fill-white text-white" />
            </span>

            <div className="w-full max-w-[540px] rounded-[20px] rounded-tl-[6px] border border-white/[0.08] bg-[#161e26] p-4 text-[#e9edef] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]">
              <p className="text-[14.5px] font-medium leading-snug text-white">
                {demo.replyLead}
              </p>

              {/* Dynamic Demo Body */}
              {demo.kind === 'published' && (
                <div className="mt-3.5 flex gap-3.5">
                  <VisualFrame theme="desk" className="h-[116px] w-[82px] shrink-0 rounded-xl shadow-lg">
                    <span className="absolute bottom-2 left-2 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                      0:32
                    </span>
                  </VisualFrame>
                  <div className="flex flex-1 flex-col justify-center gap-2">
                    {[
                      { platform: 'TikTok', tag: '@klipra.studio', color: '#ffffff' },
                      { platform: 'Instagram Reels', tag: 'Cross-posted', color: '#f472b6' },
                      { platform: 'YouTube Shorts', tag: 'Auto-titled', color: '#fb7185' },
                    ].map((row) => (
                      <div
                        key={row.platform}
                        className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.04] px-3 py-2 text-[13px]"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ background: row.color }}
                          />
                          <span className="font-semibold text-white">{row.platform}</span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#60a5fa]">
                          <Check className="h-3.5 w-3.5" />
                          Posted
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {demo.kind === 'findings' && (
                <div className="mt-3.5 grid grid-cols-3 gap-2.5">
                  {[
                    { theme: 'coffee' as const, views: '14.2M', label: 'Cost hook' },
                    { theme: 'matcha' as const, views: '8.9M', label: 'Ratio reveal' },
                    { theme: 'bakery' as const, views: '6.4M', label: 'ASMR pour' },
                  ].map((v) => (
                    <VisualFrame key={v.label} theme={v.theme} className="h-[138px] rounded-xl">
                      <div className="absolute inset-x-2 bottom-2 text-left">
                        <div className="text-[12px] font-bold text-white">{v.views} views</div>
                        <div className="text-[10.5px] text-white/75">{v.label}</div>
                      </div>
                    </VisualFrame>
                  ))}
                </div>
              )}

              {demo.kind === 'editing' && (
                <div className="mt-3.5 space-y-2.5 rounded-xl border border-white/[0.07] bg-black/30 p-3">
                  <div className="flex items-center justify-between text-[11.5px] text-white/60">
                    <span>Timeline · 0:34 → 0:25</span>
                    <span className="text-emerald-400">4 silence gaps cut</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1">
                    <div className="col-span-3 h-7 rounded-md bg-[#2e8bff]/80 flex items-center justify-center text-[10px] font-semibold">HOOK</div>
                    <div className="col-span-1 h-7 rounded-md bg-rose-500/25 border border-dashed border-rose-400/50" />
                    <div className="col-span-4 h-7 rounded-md bg-[#2e8bff]/60 flex items-center justify-center text-[10px] font-semibold">PROOF</div>
                    <div className="col-span-3 h-7 rounded-md bg-indigo-500/70 flex items-center justify-center text-[10px] font-semibold">CTA</div>
                    <div className="col-span-1 h-7 rounded-md bg-emerald-500/40" />
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-white/[0.06] px-2.5 py-1.5 text-[12px]">
                    <span className="rounded bg-[#2e8bff] px-1.5 py-0.5 text-[10px] font-bold">CC</span>
                    <span className="text-white/90">“Stop spending <strong className="text-[#60a5fa]">$7 every morning</strong>...”</span>
                  </div>
                </div>
              )}

              {demo.kind === 'spying' && (
                <div className="mt-3.5 flex items-center gap-3 rounded-xl border border-amber-400/25 bg-amber-500/10 p-3">
                  <VisualFrame theme="coffee" className="h-20 w-16 shrink-0 rounded-lg" />
                  <div className="flex-1 text-[13px]">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                      <TrendingUp className="h-3.5 w-3.5" />
                      +840% above brand average
                    </div>
                    <p className="mt-0.5 text-white/85">
                      “You’re burning $7/day when this takes 12 seconds”
                    </p>
                    <p className="mt-1 text-[11.5px] text-white/55">
                      2.4M views · 148K shares · Est. $38K funnel value
                    </p>
                  </div>
                </div>
              )}

              {demo.kind === 'script' && (
                <div className="mt-3.5 space-y-2 rounded-xl border border-white/[0.07] bg-black/30 p-3 text-[12.5px]">
                  <div>
                    <span className="font-mono-code mr-2 text-[10.5px] uppercase tracking-wider text-[#60a5fa]">0:00 Hook</span>
                    <span className="text-white/90">Macro glaze drip while holding mug up to window light.</span>
                  </div>
                  <div className="border-t border-white/[0.06] pt-2">
                    <span className="font-mono-code mr-2 text-[10.5px] uppercase tracking-wider text-[#60a5fa]">0:04 Body</span>
                    <span className="text-white/90">“Nobody believes a stoneware mug changes your coffee taste until…”</span>
                  </div>
                  <div className="border-t border-white/[0.06] pt-2">
                    <span className="font-mono-code mr-2 text-[10.5px] uppercase tracking-wider text-emerald-400">0:22 CTA</span>
                    <span className="text-white/90">“Restock drops Friday — tap bio before batch #12 sells out.”</span>
                  </div>
                </div>
              )}

              {demo.kind === 'ai_creator' && (
                <div className="mt-3.5 flex items-center gap-3.5 rounded-xl border border-white/[0.07] bg-black/30 p-3">
                  <div className="relative h-[112px] w-[78px] shrink-0 overflow-hidden rounded-xl bg-[#111722] ring-1 ring-white/15">
                    <img
                      src="/images/creator-main.jpg"
                      alt="Maya AI creator preview"
                      className="h-full w-full object-cover object-top"
                    />
                    <span className="absolute top-1.5 left-1.5 rounded bg-[#2e8bff] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                      HD
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    <div className="text-[13px] font-semibold text-white">
                      Maya · Drop Preview #14
                    </div>
                    <div className="text-[12px] text-white/60">
                      0:27 vertical · Auto-captioned · Lip-sync verified
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setApproved(true)}
                        className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition cursor-pointer ${
                          approved
                            ? 'bg-emerald-500 text-white'
                            : 'bg-[#2e8bff] text-white hover:bg-[#4da0ff]'
                        }`}
                      >
                        {approved ? '✓ Scheduled 6:00 PM' : 'Approve & Post'}
                      </button>
                      {!approved && (
                        <button
                          type="button"
                          onClick={() => setApproved(false)}
                          className="rounded-full border border-white/15 px-3 py-1.5 text-[12px] text-white/75 hover:bg-white/10 cursor-pointer"
                        >
                          Regenerate
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-2 flex justify-end text-[11px] text-white/45">
                {demo.time}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating White Pill Role Switcher */}
      <div className="mt-14 flex justify-center">
        <div
          role="tablist"
          aria-label="What Klipilot does"
          className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-white p-1.5 shadow-[0_0_56px_-6px_rgba(46,139,255,0.45),0_20px_50px_-14px_rgba(0,0,0,0.65)]"
        >
          {ROLE_DEMOS.map((tab) => {
            const Icon = TAB_ICONS[tab.id];
            const isActive = tab.id === activeRole;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => onChangeRole(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[13.5px] font-semibold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-[#0b0e15] text-white shadow-md'
                    : 'text-[#0f0f10]/72 hover:bg-[#0f0f10]/6 hover:text-[#0f0f10]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
