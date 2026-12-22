import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Camera,
  Check,
  Download,
  Eye,
  Film,
  KeyRound,
  LogOut,
  MessageCircle,
  PenTool,
  Play,
  Plus,
  Scissors,
  Search,
  Send,
  Shield,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Video,
  Zap,
} from 'lucide-react';
import { api, type UserProfile } from '../lib/api';
import { ACCESSORIES, EYE_COLORS, HAIR_COLORS, HAIRSTYLES } from '../data/klipraData';

type WorkspaceTab =
  | 'copilot'
  | 'library'
  | 'studio'
  | 'editor'
  | 'spy'
  | 'creators'
  | 'security';

interface WorkspaceAppProps {
  user: UserProfile;
  onUpdateUser: (u: UserProfile) => void;
  onBackToLanding: () => void;
  onSignedOut: () => void;
}

export const WorkspaceApp: React.FC<WorkspaceAppProps> = ({
  user,
  onUpdateUser,
  onBackToLanding,
  onSignedOut,
}) => {
  const [tab, setTab] = useState<WorkspaceTab>('copilot');
  const [toast, setToast] = useState<string | null>(null);

  // Copilot state
  const [messages, setMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);

  // Library state
  const [templates, setTemplates] = useState<any[]>([]);
  const [libQuery, setLibQuery] = useState('');
  const [libNiche, setLibNiche] = useState('All');

  // Script Studio + Teleprompter state
  const [scripts, setScripts] = useState<any[]>([]);
  const [activeScriptId, setActiveScriptId] = useState<string>('');
  const [genTopic, setGenTopic] = useState('');
  const [genNiche, setGenNiche] = useState('Food & Cafe');
  const [genBusy, setGenBusy] = useState(false);

  // Teleprompter Camera Recorder
  const [teleOpen, setTeleOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [prompterSpeed, setPrompterSpeed] = useState(28);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [savingTake, setSavingTake] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  // Media & FFmpeg Editor state
  const [assets, setAssets] = useState<any[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState<string>('');
  const [verticalCrop, setVerticalCrop] = useState(true);
  const [trimStart, setTrimStart] = useState(0);
  const [maxDuration, setMaxDuration] = useState(20);
  const [captionText, setCaptionText] = useState('');
  const [rendering, setRendering] = useState(false);

  // Competitor Spy state
  const [competitors, setCompetitors] = useState<any[]>([]);
  const [compForm, setCompForm] = useState({
    name: '',
    handle: '',
    url: '',
    category: 'E-commerce',
    estMonthlyRev: '$85K/mo',
    topHook: '',
    topViews: '4.2M views',
  });

  // AI Creators & Queue state
  const [creators, setCreators] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [creatorForm, setCreatorForm] = useState({
    name: 'Aria',
    hairstyle: HAIRSTYLES[0],
    hairColor: HAIR_COLORS[7].name,
    eyeColor: EYE_COLORS[0],
    accessory: ACCESSORIES[0],
  });
  const [postTitle, setPostTitle] = useState('');
  const [postPlatform, setPostPlatform] = useState('TikTok + Reels');

  // Security & Vault state
  const [vaultKeys, setVaultKeys] = useState<any[]>([]);
  const [vaultProvider, setVaultProvider] = useState<'gemini' | 'openai'>('gemini');
  const [vaultSecret, setVaultSecret] = useState('');
  const [sessions, setSessions] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3400);
  };

  const loadAll = async () => {
    try {
      const [c, lib, sc, comp, cr, med, vk, sec] = await Promise.all([
        api.getCopilotMessages(),
        api.getLibrary(),
        api.getScripts(),
        api.getCompetitors(),
        api.getCreators(),
        api.getMedia(),
        api.getVault(),
        api.getSecurityOverview(),
      ]);
      setMessages(c.messages);
      setTemplates(lib.templates);
      setScripts(sc.scripts);
      if (sc.scripts[0] && !activeScriptId) setActiveScriptId(sc.scripts[0].id);
      setCompetitors(comp.competitors);
      setCreators(cr.creators);
      setPosts(cr.posts);
      setAssets(med.assets);
      if (med.assets[0] && !selectedAssetId) setSelectedAssetId(med.assets[0].id);
      setVaultKeys(vk.keys);
      setSessions(sec.sessions);
      setAuditLogs(sec.auditLogs);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed loading workspace');
    }
  };

  useEffect(() => {
    loadAll();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const activeScript = scripts.find((s) => s.id === activeScriptId) || scripts[0];

  // ===== Handlers =====
  const handleSendChat = async (textOverride?: string) => {
    const content = (textOverride ?? chatInput).trim();
    if (!content || chatBusy) return;
    setChatBusy(true);
    if (!textOverride) setChatInput('');
    try {
      const res = await api.sendCopilotMessage(content);
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
      onUpdateUser({ ...user, credits: res.credits });
      const sc = await api.getScripts();
      setScripts(sc.scripts);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Chat error');
    } finally {
      setChatBusy(false);
    }
  };

  const handleSearchLibrary = async (q: string, niche: string) => {
    setLibQuery(q);
    setLibNiche(niche);
    const res = await api.getLibrary(q, niche);
    setTemplates(res.templates);
  };

  const handleRemakeTemplate = async (tpl: any) => {
    try {
      const res = await api.createScript({
        title: `Remake · ${tpl.title}`,
        niche: tpl.niche,
        hook: tpl.hook_text,
        body: tpl.body_outline,
        cta: tpl.cta_text,
        format: tpl.format,
        durationSec: tpl.duration_sec,
        sourceTemplateId: tpl.id,
      });
      setScripts((prev) => [res.script, ...prev]);
      setActiveScriptId(res.script.id);
      setTab('studio');
      notify('Loaded viral template into Script Studio');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create remake');
    }
  };

  const handleGenerateScript = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genTopic.trim() || genBusy) return;
    setGenBusy(true);
    try {
      const res = await api.generateScript({ topic: genTopic, niche: genNiche });
      setScripts((prev) => [res.script, ...prev]);
      setActiveScriptId(res.script.id);
      onUpdateUser({ ...user, credits: res.credits });
      setGenTopic('');
      notify(`Generated via ${res.engine} (−7 credits)`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Generation failed');
    } finally {
      setGenBusy(false);
    }
  };

  const handleSaveScriptEdits = async () => {
    if (!activeScript) return;
    try {
      const res = await api.updateScript(activeScript.id, {
        title: activeScript.title,
        hook: activeScript.hook,
        body: activeScript.body,
        cta: activeScript.cta,
        status: activeScript.status,
      });
      setScripts((prev) => prev.map((s) => (s.id === activeScript.id ? res.script : s)));
      notify('Script saved to encrypted SQLite');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed');
    }
  };

  // Teleprompter Camera Recorder
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      setTeleOpen(true);
      setRecordedBlob(null);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      notify('Camera/Microphone access denied or unavailable on this device.');
    }
  };

  const stopCamera = () => {
    if (recorderRef.current && recording) {
      recorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setRecording(false);
    setTeleOpen(false);
  };

  const toggleRecording = () => {
    if (!streamRef.current) return;
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    chunksRef.current = [];
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
      ? 'video/webm;codecs=vp8,opus'
      : 'video/webm';
    const rec = new MediaRecorder(streamRef.current, { mimeType: mime });
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      setRecordedBlob(blob);
    };
    rec.start(250);
    recorderRef.current = rec;
    setRecording(true);
  };

  const handleSaveRecording = async () => {
    if (!recordedBlob) return;
    setSavingTake(true);
    try {
      const res = await api.uploadMedia(
        recordedBlob,
        `${(activeScript?.title || 'take').replace(/[^a-z0-9]/gi, '_').slice(0, 32)}.webm`,
        activeScript?.id
      );
      const med = await api.getMedia();
      setAssets(med.assets);
      setSelectedAssetId(res.asset.id);
      stopCamera();
      setTab('editor');
      notify('Take verified (magic bytes) & uploaded to Video Editor');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setSavingTake(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await api.uploadMedia(file, file.name);
      const med = await api.getMedia();
      setAssets(med.assets);
      setSelectedAssetId(res.asset.id);
      notify(`Uploaded ${file.name}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload rejected');
    } finally {
      e.target.value = '';
    }
  };

  const handleRenderVideo = async () => {
    if (!selectedAssetId || rendering) return;
    setRendering(true);
    try {
      const res = await api.renderMedia(selectedAssetId, {
        verticalCrop,
        trimStartSec: trimStart,
        maxDurationSec: maxDuration,
        captionText,
      });
      const med = await api.getMedia();
      setAssets(med.assets);
      setSelectedAssetId(res.asset.id);
      notify('FFmpeg rendered 9:16 MP4 cleanly!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'FFmpeg render failed');
    } finally {
      setRendering(false);
    }
  };

  const handleAddCompetitor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.addCompetitor(compForm);
      setCompetitors((prev) => [res.competitor, ...prev]);
      setCompForm({
        name: '',
        handle: '',
        url: '',
        category: 'E-commerce',
        estMonthlyRev: '$85K/mo',
        topHook: '',
        topViews: '4.2M views',
      });
      notify('Competitor added');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid competitor');
    }
  };

  const handleCreateCreator = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createCreator(creatorForm);
      setCreators((prev) => [res.creator, ...prev]);
      notify(`Saved AI creator ${res.creator.name}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save creator');
    }
  };

  const handleSchedulePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim()) return;
    try {
      const res = await api.createPost({
        creatorId: creators[0]?.id ?? null,
        scriptId: activeScript?.id ?? null,
        platform: postPlatform,
        title: postTitle,
        scheduledFor: new Date(Date.now() + 86400_000).toISOString().slice(0, 16),
      });
      setPosts((prev) => [...prev, res.post]);
      setPostTitle('');
      notify('Added post to approval queue');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to schedule');
    }
  };

  const handleSaveVault = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.saveVaultKey(vaultProvider, vaultSecret);
      setVaultSecret('');
      const [vk, sec] = await Promise.all([api.getVault(), api.getSecurityOverview()]);
      setVaultKeys(vk.keys);
      setAuditLogs(sec.auditLogs);
      notify(`Encrypted ${vaultProvider} key with AES-256-GCM`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed storing key');
    }
  };

  const handleLogout = async () => {
    await api.logout();
    onSignedOut();
  };

  const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: React.ElementType }[] = [
    { id: 'copilot', label: 'Klipilot Chat', icon: MessageCircle },
    { id: 'library', label: 'Viral Library', icon: BookOpen },
    { id: 'studio', label: 'Script & Cam', icon: PenTool },
    { id: 'editor', label: 'Video Editor', icon: Scissors },
    { id: 'spy', label: 'Competitor Spy', icon: Eye },
    { id: 'creators', label: 'AI Creator', icon: Sparkles },
    { id: 'security', label: 'Security & Vault', icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-[#04070e] text-[#f4f7fb]">
      {/* Workspace Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#060a14]/90 px-4 py-3 backdrop-blur-xl md:px-6">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[12.5px] font-medium text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Site
            </button>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#4da0ff] to-[#0047ff]">
                <Zap className="h-4 w-4 fill-white text-white" />
              </span>
              <span className="font-display text-[17px] font-bold tracking-[-0.03em]">
                klipra
              </span>
              <span className="hidden rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono-code text-[10.5px] text-emerald-300 sm:inline-block">
                Secured Workspace
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="rounded-full border border-[#2e8bff]/35 bg-[#2e8bff]/15 px-3 py-1 font-mono-code text-[12px] font-semibold text-[#60a5fa]">
              {user.credits.toLocaleString('en-US')} credits
            </span>
            <span className="hidden text-[13px] text-white/70 sm:inline">
              {user.name}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[12.5px] font-medium text-white/80 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-50 rounded-2xl border border-[#2e8bff]/40 bg-[#0b1222]/95 px-4 py-3 text-[13.5px] font-medium text-white shadow-2xl backdrop-blur-md">
          {toast}
        </div>
      )}

      {/* Main Layout */}
      <div className="mx-auto grid max-w-[1400px] gap-6 px-4 py-6 md:grid-cols-[220px_1fr] md:px-6">
        {/* Sidebar */}
        <aside className="no-scrollbar flex gap-1.5 overflow-x-auto md:flex-col">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13.5px] font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#2e8bff] to-[#0f5be8] text-white shadow-[0_8px_24px_-8px_rgba(46,139,255,0.7)]'
                    : 'text-white/65 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </aside>

        {/* Workspace Canvas */}
        <main className="min-w-0 rounded-[24px] border border-white/[0.09] bg-[#0a0f1a] p-5 sm:p-7">
          {/* 1. KLIPILOT CHAT */}
          {tab === 'copilot' && (
            <div className="flex h-[680px] flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
                <div>
                  <h2 className="font-display text-[22px] font-bold">Klipilot Copilot</h2>
                  <p className="text-[13px] text-white/55">
                    Connected to your SQLite library, scripts, competitors & credits.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Find hooks for skincare',
                    'Write a script for iced coffee',
                    'Spy on competitors',
                    'Check credits',
                  ].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleSendChat(q)}
                      className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-[12px] text-white/80 hover:bg-white/12 cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto py-4 pr-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[78%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-[14px] leading-relaxed ${
                        m.role === 'user'
                          ? 'rounded-tr-sm bg-[#005c4b] text-[#e9edef]'
                          : 'rounded-tl-sm border border-white/[0.08] bg-[#141c2b] text-white/90'
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendChat();
                }}
                className="flex gap-2 border-t border-white/[0.08] pt-4"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask Klipilot to find hooks, write scripts, or inspect competitors…"
                  className="flex-1 rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-[14px] text-white placeholder-white/35 focus:border-[#2e8bff] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={chatBusy}
                  className="kl-cta-blue px-5 py-3 text-[14px] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {chatBusy ? 'Thinking…' : 'Send'}
                </button>
              </form>
            </div>
          )}

          {/* 2. VIRAL LIBRARY */}
          {tab === 'library' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-[22px] font-bold">Viral Library & Super Search</h2>
                  <p className="text-[13px] text-white/55">
                    Filter high-retention short-form templates and load any format into Script Studio.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/40" />
                    <input
                      type="text"
                      value={libQuery}
                      onChange={(e) => handleSearchLibrary(e.target.value, libNiche)}
                      placeholder="Search hooks or formats…"
                      className="rounded-xl border border-white/15 bg-black/40 py-2 pr-3 pl-9 text-[13.5px] text-white placeholder-white/35 focus:border-[#2e8bff] focus:outline-none"
                    />
                  </div>
                  <select
                    value={libNiche}
                    onChange={(e) => handleSearchLibrary(libQuery, e.target.value)}
                    className="rounded-xl border border-white/15 bg-[#0e1525] px-3 py-2 text-[13.5px] text-white focus:outline-none"
                  >
                    {['All', 'Food & Cafe', 'Skincare', 'SaaS', 'E-commerce', 'Fitness'].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#101726] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <span className="rounded-full bg-[#2e8bff]/20 px-2.5 py-0.5 font-semibold text-[#60a5fa]">
                          {tpl.niche} · {tpl.format}
                        </span>
                        <span className="font-mono-code text-emerald-400">
                          {tpl.views} views · {tpl.retention_pct}% hold
                        </span>
                      </div>
                      <h3 className="font-display mt-3 text-[17px] font-bold">{tpl.title}</h3>
                      <p className="mt-1.5 text-[13.5px] italic text-white/85">{tpl.hook_text}</p>
                      <pre className="font-mono-code mt-3 whitespace-pre-wrap rounded-xl bg-black/35 p-3 text-[11.5px] text-white/65">
                        {tpl.body_outline}
                      </pre>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemakeTemplate(tpl)}
                      className="kl-cta-blue mt-4 w-full py-2.5 text-[13.5px]"
                    >
                      Remake in Script Studio
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. SCRIPT STUDIO & TELEPROMPTER CAMERA */}
          {tab === 'studio' && (
            <div className="space-y-6">
              <form
                onSubmit={handleGenerateScript}
                className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#2e8bff]/30 bg-[#0d182d] p-4"
              >
                <Sparkles className="h-5 w-5 shrink-0 text-[#60a5fa]" />
                <input
                  type="text"
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  placeholder="Topic to script (e.g., 3 reasons cold brew tastes smoother)"
                  className="min-w-[220px] flex-1 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-[13.5px] text-white placeholder-white/35 focus:border-[#2e8bff] focus:outline-none"
                />
                <select
                  value={genNiche}
                  onChange={(e) => setGenNiche(e.target.value)}
                  className="rounded-xl border border-white/15 bg-[#0e1525] px-3 py-2 text-[13.5px] text-white"
                >
                  {['Food & Cafe', 'Skincare', 'SaaS', 'E-commerce', 'Fitness'].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={genBusy}
                  className="kl-cta-blue px-4 py-2 text-[13.5px]"
                >
                  {genBusy ? 'Generating…' : 'Generate Script (−7 cr)'}
                </button>
              </form>

              <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
                {/* Script List */}
                <div className="space-y-2">
                  <div className="text-[12px] font-semibold uppercase tracking-wider text-white/45">
                    Saved Scripts ({scripts.length})
                  </div>
                  {scripts.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveScriptId(s.id)}
                      className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
                        activeScript?.id === s.id
                          ? 'border-[#2e8bff] bg-[#2e8bff]/15'
                          : 'border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="truncate text-[13.5px] font-semibold">{s.title}</div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-white/50">
                        <span>{s.format}</span>
                        <span>{s.duration_sec}s</span>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Active Editor + Teleprompter Launch */}
                {activeScript ? (
                  <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#101726] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <input
                        type="text"
                        value={activeScript.title}
                        onChange={(e) =>
                          setScripts((prev) =>
                            prev.map((s) => (s.id === activeScript.id ? { ...s, title: e.target.value } : s))
                          )
                        }
                        className="flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 font-display text-[18px] font-bold text-white"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleSaveScriptEdits}
                          className="rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-[13px] font-semibold hover:bg-white/12 cursor-pointer"
                        >
                          Save Edits
                        </button>
                        <button
                          type="button"
                          onClick={startCamera}
                          className="kl-cta-blue px-4 py-2 text-[13px]"
                        >
                          <Camera className="h-4 w-4" />
                          Record with Teleprompter
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="font-mono-code mb-1 block text-[11px] uppercase text-[#60a5fa]">
                        0:00 Hook
                      </label>
                      <textarea
                        rows={2}
                        value={activeScript.hook}
                        onChange={(e) =>
                          setScripts((prev) =>
                            prev.map((s) => (s.id === activeScript.id ? { ...s, hook: e.target.value } : s))
                          )
                        }
                        className="w-full rounded-xl border border-white/10 bg-black/35 p-3 text-[14px] text-white"
                      />
                    </div>

                    <div>
                      <label className="font-mono-code mb-1 block text-[11px] uppercase text-[#60a5fa]">
                        Shot-by-Shot Body Beats
                      </label>
                      <textarea
                        rows={5}
                        value={activeScript.body}
                        onChange={(e) =>
                          setScripts((prev) =>
                            prev.map((s) => (s.id === activeScript.id ? { ...s, body: e.target.value } : s))
                          )
                        }
                        className="font-mono-code w-full rounded-xl border border-white/10 bg-black/35 p-3 text-[13px] text-white/90"
                      />
                    </div>

                    <div>
                      <label className="font-mono-code mb-1 block text-[11px] uppercase text-emerald-400">
                        Closing CTA
                      </label>
                      <input
                        type="text"
                        value={activeScript.cta}
                        onChange={(e) =>
                          setScripts((prev) =>
                            prev.map((s) => (s.id === activeScript.id ? { ...s, cta: e.target.value } : s))
                          )
                        }
                        className="w-full rounded-xl border border-white/10 bg-black/35 px-3 py-2.5 text-[14px] text-white"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-white/10 p-8 text-center text-white/55">
                    Generate or select a script to start editing.
                  </div>
                )}
              </div>

              {/* Live Browser Camera + Scrolling Teleprompter Modal */}
              {teleOpen && activeScript && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
                  <div className="w-full max-w-[780px] overflow-hidden rounded-[28px] border border-white/15 bg-[#0b0e15] p-5">
                    <div className="flex items-center justify-between pb-3">
                      <span className="font-display text-[17px] font-bold">
                        Teleprompter Camera Studio
                      </span>
                      <div className="flex items-center gap-3 text-[12px]">
                        <label className="flex items-center gap-2 text-white/70">
                          Speed
                          <input
                            type="range"
                            min={10}
                            max={60}
                            value={prompterSpeed}
                            onChange={(e) => setPrompterSpeed(Number(e.target.value))}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="rounded-full bg-white/10 px-3 py-1 text-white hover:bg-white/20 cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                    </div>

                    <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
                      <video
                        ref={videoRef}
                        autoPlay
                        muted
                        playsInline
                        className="h-full w-full -scale-x-100 object-cover"
                      />
                      {/* Scrolling Teleprompter Overlay */}
                      <div className="pointer-events-none absolute inset-x-8 top-6 bottom-6 overflow-hidden rounded-2xl bg-black/35 px-6 py-4 text-center backdrop-blur-[2px]">
                        <div
                          className={recording ? 'kl-prompter-run space-y-4 text-[22px] font-bold leading-snug text-white drop-shadow' : 'space-y-4 text-[20px] font-bold leading-snug text-white/95'}
                          style={{ animationDuration: `${Math.max(4, 70 - prompterSpeed)}s` }}
                        >
                          <p className="text-[#60a5fa]">{activeScript.hook}</p>
                          <p className="whitespace-pre-line">{activeScript.body}</p>
                          <p className="text-emerald-300">{activeScript.cta}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={toggleRecording}
                        className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-semibold cursor-pointer ${
                          recording ? 'bg-rose-600 text-white' : 'bg-[#2e8bff] text-white'
                        }`}
                      >
                        {recording ? <Square className="h-4 w-4 fill-white" /> : <Play className="h-4 w-4 fill-white" />}
                        {recording ? 'Stop Recording' : 'Start Recording'}
                      </button>

                      {recordedBlob && (
                        <button
                          type="button"
                          disabled={savingTake}
                          onClick={handleSaveRecording}
                          className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-emerald-400 cursor-pointer"
                        >
                          <Check className="h-4 w-4" />
                          {savingTake ? 'Uploading securely…' : 'Save Take & Open Video Editor'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. REAL FFMPEG VIDEO EDITOR */}
          {tab === 'editor' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-[22px] font-bold">FFmpeg Auto-Editor</h2>
                  <p className="text-[13px] text-white/55">
                    Real local MP4/WebM processing: 9:16 vertical crop, trim, and burned-in hook captions.
                  </p>
                </div>

                <label className="kl-cta-blue cursor-pointer px-4 py-2.5 text-[13.5px]">
                  <Upload className="h-4 w-4" />
                  Upload MP4 / WebM
                  <input
                    type="file"
                    accept="video/mp4,video/webm,.mp4,.webm"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
                {/* Media Library List */}
                <div className="space-y-2">
                  <div className="text-[12px] font-semibold uppercase tracking-wider text-white/45">
                    Clips ({assets.length})
                  </div>
                  {assets.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/15 p-4 text-[13px] text-white/50">
                      Upload a video or record one in Script & Cam to edit with FFmpeg.
                    </div>
                  ) : (
                    assets.map((a) => (
                      <div
                        key={a.id}
                        className={`flex items-center justify-between rounded-xl border p-3 transition ${
                          selectedAssetId === a.id
                            ? 'border-[#2e8bff] bg-[#2e8bff]/15'
                            : 'border-white/[0.08] bg-white/[0.02]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedAssetId(a.id)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="truncate text-[13px] font-semibold">{a.original_name}</div>
                          <div className="text-[11px] text-white/50">
                            {a.kind} · {(a.bytes / 1024).toFixed(0)} KB
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.deleteMedia(a.id);
                            setAssets((prev) => prev.filter((x) => x.id !== a.id));
                          }}
                          className="p-1.5 text-white/40 hover:text-rose-400 cursor-pointer"
                          aria-label="Delete clip"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Preview & FFmpeg Controls */}
                {selectedAssetId ? (
                  (() => {
                    const selectedAsset = assets.find((x) => x.id === selectedAssetId);
                    const streamSrc = selectedAsset ? api.getMediaStreamUrl(selectedAsset) : '';
                    return (
                  <div className="grid gap-5 rounded-2xl border border-white/[0.08] bg-[#101726] p-5 md:grid-cols-[240px_1fr]">
                    <div className="space-y-3">
                      <video
                        key={selectedAssetId}
                        src={streamSrc}
                        controls
                        className="aspect-[9/16] w-full rounded-xl bg-black object-cover"
                      />
                      <a
                        href={streamSrc}
                        download={selectedAsset?.original_name || 'clip.mp4'}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] py-2 text-[13px] font-semibold hover:bg-white/12"
                      >
                        <Download className="h-4 w-4" />
                        Download Clip
                      </a>
                    </div>

                    <div className="space-y-4">
                      <h3 className="font-display text-[17px] font-bold">FFmpeg Export Pipeline</h3>

                      <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-3 text-[13.5px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={verticalCrop}
                          onChange={(e) => setVerticalCrop(e.target.checked)}
                        />
                        Auto-crop & scale to 9:16 vertical (720×1280)
                      </label>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-[12px] text-white/60">
                            Trim start (seconds)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={600}
                            value={trimStart}
                            onChange={(e) => setTrimStart(Number(e.target.value))}
                            className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-[14px]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[12px] text-white/60">
                            Max length (seconds)
                          </label>
                          <input
                            type="number"
                            min={2}
                            max={120}
                            value={maxDuration}
                            onChange={(e) => setMaxDuration(Number(e.target.value))}
                            className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-[14px]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-[12px] text-white/60">
                          Burn-in hook caption overlay (optional)
                        </label>
                        <input
                          type="text"
                          maxLength={64}
                          value={captionText}
                          onChange={(e) => setCaptionText(e.target.value)}
                          placeholder="Wait for the ending..."
                          className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-[14px]"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={rendering}
                        onClick={handleRenderVideo}
                        className="kl-cta-blue w-full py-3 text-[14.5px] disabled:opacity-55"
                      >
                        <Film className="h-4 w-4" />
                        {rendering ? 'Rendering via FFmpeg…' : 'Render Final MP4'}
                      </button>
                    </div>
                  </div>
                    );
                  })()
                ) : (
                  <div className="flex items-center justify-center rounded-2xl border border-white/[0.08] bg-[#101726] p-12 text-white/50">
                    Select or upload a video clip to begin editing.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. COMPETITOR SPY */}
          {tab === 'spy' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-[22px] font-bold">Competitor Spy Tracker</h2>
                <p className="text-[13px] text-white/55">
                  Monitor rival accounts and turn their top-performing hooks into your own scripts.
                </p>
              </div>

              <form
                onSubmit={handleAddCompetitor}
                className="grid gap-3 rounded-2xl border border-white/[0.08] bg-[#101726] p-4 sm:grid-cols-3"
              >
                <input
                  required
                  placeholder="Brand name"
                  value={compForm.name}
                  onChange={(e) => setCompForm({ ...compForm, name: e.target.value })}
                  className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-[13.5px]"
                />
                <input
                  required
                  placeholder="@handle"
                  value={compForm.handle}
                  onChange={(e) => setCompForm({ ...compForm, handle: e.target.value })}
                  className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-[13.5px]"
                />
                <input
                  placeholder="https://competitor.com"
                  value={compForm.url}
                  onChange={(e) => setCompForm({ ...compForm, url: e.target.value })}
                  className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-[13.5px]"
                />
                <input
                  required
                  placeholder="Winning hook"
                  value={compForm.topHook}
                  onChange={(e) => setCompForm({ ...compForm, topHook: e.target.value })}
                  className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-[13.5px] sm:col-span-2"
                />
                <button type="submit" className="kl-cta-blue py-2 text-[13.5px]">
                  <Plus className="h-4 w-4" />
                  Track Brand
                </button>
              </form>

              <div className="grid gap-4 md:grid-cols-2">
                {competitors.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#101726] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-display text-[17px] font-bold">{c.name}</div>
                          <div className="text-[12.5px] text-white/55">
                            {c.handle} · {c.category}
                          </div>
                        </div>
                        <span className="font-mono-code rounded-full bg-emerald-500/15 px-2.5 py-1 text-[12px] font-semibold text-emerald-300">
                          {c.est_monthly_rev}
                        </span>
                      </div>
                      <p className="mt-3 text-[14px] italic text-white/90">{c.top_hook}</p>
                      <p className="mt-1 text-[12px] text-white/50">{c.top_views}</p>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await handleSendChat(`Write a script inspired by ${c.top_hook}`);
                          setTab('studio');
                        }}
                        className="flex-1 rounded-xl bg-[#2e8bff]/20 py-2 text-[13px] font-semibold text-[#60a5fa] hover:bg-[#2e8bff]/30 cursor-pointer"
                      >
                        Counter-Script
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteCompetitor(c.id);
                          setCompetitors((prev) => prev.filter((x) => x.id !== c.id));
                        }}
                        className="rounded-xl border border-white/10 px-3 text-white/45 hover:text-rose-400 cursor-pointer"
                        aria-label="Remove competitor"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. AI CREATOR & APPROVAL QUEUE */}
          {tab === 'creators' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <form
                onSubmit={handleCreateCreator}
                className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#101726] p-5"
              >
                <h2 className="font-display text-[20px] font-bold">AI Creator Profiles</h2>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    value={creatorForm.name}
                    onChange={(e) => setCreatorForm({ ...creatorForm, name: e.target.value })}
                    placeholder="Creator name"
                    className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-[13.5px]"
                  />
                  <select
                    value={creatorForm.hairstyle}
                    onChange={(e) => setCreatorForm({ ...creatorForm, hairstyle: e.target.value })}
                    className="rounded-xl border border-white/15 bg-[#0e1525] px-3 py-2 text-[13.5px]"
                  >
                    {HAIRSTYLES.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                  <select
                    value={creatorForm.hairColor}
                    onChange={(e) => setCreatorForm({ ...creatorForm, hairColor: e.target.value })}
                    className="rounded-xl border border-white/15 bg-[#0e1525] px-3 py-2 text-[13.5px]"
                  >
                    {HAIR_COLORS.map((c) => (
                      <option key={c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                  <select
                    value={creatorForm.accessory}
                    onChange={(e) => setCreatorForm({ ...creatorForm, accessory: e.target.value })}
                    className="rounded-xl border border-white/15 bg-[#0e1525] px-3 py-2 text-[13.5px]"
                  >
                    {ACCESSORIES.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="kl-cta-blue w-full py-2.5 text-[13.5px]">
                  Save AI Creator Profile
                </button>

                <div className="space-y-2 pt-2">
                  {creators.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-black/30 px-3.5 py-2.5 text-[13px]"
                    >
                      <div>
                        <span className="font-semibold text-white">{c.name}</span>
                        <span className="ml-2 text-white/55">
                          {c.hairstyle} · {c.hair_color}
                        </span>
                      </div>
                      <span className="text-[11.5px] text-emerald-400">{c.schedule_freq}</span>
                    </div>
                  ))}
                </div>
              </form>

              <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#101726] p-5">
                <h2 className="font-display text-[20px] font-bold">Approval & Publish Queue</h2>
                <form onSubmit={handleSchedulePost} className="flex gap-2">
                  <input
                    required
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    placeholder="Video post title…"
                    className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-[13.5px]"
                  />
                  <select
                    value={postPlatform}
                    onChange={(e) => setPostPlatform(e.target.value)}
                    className="rounded-xl border border-white/15 bg-[#0e1525] px-2.5 py-2 text-[12.5px]"
                  >
                    <option>TikTok + Reels</option>
                    <option>TikTok</option>
                    <option>Instagram Reels</option>
                    <option>YouTube Shorts</option>
                  </select>
                  <button type="submit" className="kl-cta-blue px-4 py-2 text-[13px]">
                    Queue
                  </button>
                </form>

                <div className="space-y-2.5">
                  {posts.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-black/30 p-3.5"
                    >
                      <div>
                        <div className="text-[14px] font-semibold">{p.title}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11.5px] text-white/55">
                          <Calendar className="h-3 w-3" />
                          {p.platform} · {p.scheduled_for}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const nextStatus =
                              p.status === 'Pending Approval'
                                ? 'Approved'
                                : p.status === 'Approved'
                                ? 'Posted'
                                : 'Approved';
                            const res = await api.updatePostStatus(p.id, nextStatus);
                            setPosts((prev) => prev.map((x) => (x.id === p.id ? res.post : x)));
                          }}
                          className={`rounded-full px-3 py-1 text-[11.5px] font-semibold cursor-pointer ${
                            p.status === 'Posted'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : p.status === 'Approved'
                              ? 'bg-[#2e8bff]/25 text-[#60a5fa]'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {p.status}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.deletePost(p.id);
                            setPosts((prev) => prev.filter((x) => x.id !== p.id));
                          }}
                          className="text-white/40 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 7. SECURITY & ENCRYPTED VAULT */}
          {tab === 'security' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-[22px] font-bold">Security Protocols & Key Vault</h2>
                  <p className="text-[13px] text-white/55">
                    AES-256-GCM BYOK encryption, scrypt auth, HttpOnly sessions, CSRF tokens & audit log.
                  </p>
                </div>
                <a
                  href="/api/security/export"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-[13px] font-semibold hover:bg-white/12"
                >
                  <Download className="h-4 w-4" />
                  Export Workspace JSON
                </a>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                {/* Encrypted API Key Vault */}
                <div className="rounded-2xl border border-white/[0.08] bg-[#101726] p-5">
                  <div className="flex items-center gap-2 text-[15px] font-bold">
                    <KeyRound className="h-4 w-4 text-[#60a5fa]" />
                    Encrypted BYOK AI Key Vault (AES-256-GCM)
                  </div>
                  <p className="mt-1 text-[12.5px] text-white/55">
                    Optional: add your Gemini or OpenAI key for live AI rewrites. Keys are encrypted at rest and never returned to the browser.
                  </p>

                  <form onSubmit={handleSaveVault} className="mt-4 flex flex-wrap gap-2">
                    <select
                      value={vaultProvider}
                      onChange={(e) => setVaultProvider(e.target.value as 'gemini' | 'openai')}
                      className="rounded-xl border border-white/15 bg-[#0a0f1a] px-3 py-2 text-[13px]"
                    >
                      <option value="gemini">Gemini</option>
                      <option value="openai">OpenAI</option>
                    </select>
                    <input
                      type="password"
                      required
                      minLength={12}
                      value={vaultSecret}
                      onChange={(e) => setVaultSecret(e.target.value)}
                      placeholder="Paste API key…"
                      className="min-w-[180px] flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-[13px]"
                    />
                    <button type="submit" className="kl-cta-blue px-4 py-2 text-[13px]">
                      Encrypt & Save
                    </button>
                  </form>

                  <div className="mt-4 space-y-2">
                    {vaultKeys.map((k) => (
                      <div
                        key={k.provider}
                        className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2 text-[13px]"
                      >
                        <span>
                          <strong className="uppercase">{k.provider}</strong> ·{' '}
                          <span className="font-mono-code">{k.key_hint}</span>
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.deleteVaultKey(k.provider);
                            setVaultKeys((prev) => prev.filter((x) => x.provider !== k.provider));
                          }}
                          className="text-xs text-rose-300 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Active Sessions */}
                <div className="rounded-2xl border border-white/[0.08] bg-[#101726] p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[15px] font-bold">
                      <Video className="h-4 w-4 text-emerald-400" />
                      Active Sessions ({sessions.length})
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.revokeOtherSessions();
                        const sec = await api.getSecurityOverview();
                        setSessions(sec.sessions);
                        setAuditLogs(sec.auditLogs);
                        notify('All other sessions revoked');
                      }}
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-[12px] font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      Revoke Others
                    </button>
                  </div>
                  <div className="mt-3 space-y-2">
                    {sessions.map((s) => (
                      <div
                        key={s.idPrefix}
                        className="rounded-xl border border-white/[0.07] bg-black/30 p-3 text-[12px]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-code text-white/85">
                            sid:{s.idPrefix}… {s.isCurrent && <span className="ml-1 text-emerald-400">(Current)</span>}
                          </span>
                          <span className="text-white/45">{s.ip}</span>
                        </div>
                        <div className="mt-1 truncate text-white/45">{s.userAgent}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Security Audit Log */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#101726] p-5">
                <div className="mb-3 flex items-center gap-2 text-[15px] font-bold">
                  <ShieldAlert className="h-4 w-4 text-[#60a5fa]" />
                  Security Audit Trail
                </div>
                <div className="max-h-[260px] space-y-1.5 overflow-y-auto font-mono-code text-[12px]">
                  {auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.05] bg-black/30 px-3 py-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            log.severity === 'critical'
                              ? 'bg-rose-500/25 text-rose-300'
                              : log.severity === 'warn'
                              ? 'bg-amber-500/25 text-amber-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {log.event}
                        </span>
                        <span className="text-white/85">{log.detail}</span>
                      </div>
                      <span className="text-white/40">
                        {log.ip} · {log.created_at.slice(0, 19).replace('T', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
