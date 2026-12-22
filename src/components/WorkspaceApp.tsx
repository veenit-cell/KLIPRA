import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  Clapperboard,
  Copy,
  Download,
  ExternalLink,
  Folder,
  History,
  KeyRound,
  Layers,
  ListChecks,
  LogOut,
  Menu,
  Mic,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Play,
  Plug,
  Plus,
  ScanFace,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  TrendingUp,
  Upload,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { api, type UserProfile } from '../lib/api';
import { ACCESSORIES, EYE_COLORS, HAIR_COLORS, HAIRSTYLES } from '../data/klipraData';

type WorkspaceView =
  | 'copilot'
  | 'library'
  | 'ai_influencers'
  | 'script_studio'
  | 'auto_editing'
  | 'trial_reels'
  | 'mcp'
  | 'projects'
  | 'publications'
  | 'strategy'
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
  const [view, setView] = useState<WorkspaceView>('copilot');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Copilot Home & Conversations
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>('');
  const [messages, setMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [listening, setListening] = useState(false);

  // Content Strategy / Product Context
  const [strategy, setStrategy] = useState<any>({
    workspace_name: `${user.name.split(' ')[0]}'s Studio`,
    product_name: '',
    product_desc: '',
    target_audience: '',
    niche: 'Food & Cafe',
    cadence: '5 videos / week',
  });

  // Library
  const [templates, setTemplates] = useState<any[]>([]);
  const [libQuery, setLibQuery] = useState('');
  const [libNiche, setLibNiche] = useState('All');

  // Script Studio + Teleprompter
  const [scripts, setScripts] = useState<any[]>([]);
  const [activeScriptId, setActiveScriptId] = useState<string>('');
  const [genTopic, setGenTopic] = useState('');
  const [genNiche, setGenNiche] = useState('Food & Cafe');
  const [genBusy, setGenBusy] = useState(false);

  const [teleOpen, setTeleOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [prompterSpeed, setPrompterSpeed] = useState(28);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [savingTake, setSavingTake] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  // Auto Editing (FFmpeg)
  const [assets, setAssets] = useState<any[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState<string>('');
  const [verticalCrop, setVerticalCrop] = useState(true);
  const [trimStart, setTrimStart] = useState(0);
  const [maxDuration, setMaxDuration] = useState(20);
  const [captionText, setCaptionText] = useState('');
  const [rendering, setRendering] = useState(false);

  // Trial Reel Generator
  const [trialTopic, setTrialTopic] = useState('');
  const [trialBatches, setTrialBatches] = useState<any[]>([]);
  const [trialBusy, setTrialBusy] = useState(false);

  // Competitors (for Account/Competitor Spy inside My Projects & Copilot)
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

  // AI Influencers & Publications
  const [creators, setCreators] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [creatorForm, setCreatorForm] = useState({
    name: 'Maya',
    hairstyle: HAIRSTYLES[0],
    hairColor: HAIR_COLORS[7].name,
    eyeColor: EYE_COLORS[0],
    accessory: ACCESSORIES[0],
  });
  const [postTitle, setPostTitle] = useState('');
  const [postPlatform, setPostPlatform] = useState('TikTok + Reels');

  // Security & Vault
  const [vaultKeys, setVaultKeys] = useState<any[]>([]);
  const [vaultProvider, setVaultProvider] = useState<'gemini' | 'openai'>('gemini');
  const [vaultSecret, setVaultSecret] = useState('');
  const [sessions, setSessions] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [copiedMcp, setCopiedMcp] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3400);
  };

  const loadAll = async () => {
    try {
      const [convs, strat, lib, sc, comp, cr, med, tr, vk, sec] = await Promise.all([
        api.getConversations(),
        api.getStrategy(),
        api.getLibrary(),
        api.getScripts(),
        api.getCompetitors(),
        api.getCreators(),
        api.getMedia(),
        api.getTrialReels(),
        api.getVault(),
        api.getSecurityOverview(),
      ]);
      setConversations(convs.conversations);
      if (strat.strategy) setStrategy(strat.strategy);
      setTemplates(lib.templates);
      setScripts(sc.scripts);
      if (sc.scripts[0] && !activeScriptId) setActiveScriptId(sc.scripts[0].id);
      setCompetitors(comp.competitors);
      setCreators(cr.creators);
      setPosts(cr.posts);
      setAssets(med.assets);
      if (med.assets[0] && !selectedAssetId) setSelectedAssetId(med.assets[0].id);
      setTrialBatches(tr.batches);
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

  const handleOpenConversation = async (convId: string) => {
    setActiveConvId(convId);
    const res = await api.getCopilotMessages(convId);
    setMessages(res.messages);
    setHistoryOpen(false);
    setView('copilot');
  };

  const handleNewChat = () => {
    setActiveConvId('');
    setMessages([]);
    setHistoryOpen(false);
    setView('copilot');
  };

  const handleSendChat = async (textOverride?: string) => {
    const content = (textOverride ?? chatInput).trim();
    if (!content || chatBusy) return;
    setChatBusy(true);
    if (!textOverride) setChatInput('');
    try {
      const res = await api.sendCopilotMessage(content, activeConvId || undefined);
      if (!activeConvId && res.conversationId) {
        setActiveConvId(res.conversationId);
        const convs = await api.getConversations();
        setConversations(convs.conversations);
      }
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

  const handleVoicePrompt = () => {
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setChatInput('Find me 5 viral videos to remake this week');
      notify('Voice input unavailable in this browser — inserted sample prompt.');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    setListening(true);
    rec.onresult = (ev: any) => {
      const text = ev.results?.[0]?.[0]?.transcript;
      if (text) setChatInput(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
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
      setView('script_studio');
      notify('Template loaded into Script Studio');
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
      notify('Script saved');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed');
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      setTeleOpen(true);
      setRecordedBlob(null);
      window.setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 60);
    } catch {
      notify('Camera/Microphone access denied or unavailable.');
    }
  };

  const stopCamera = () => {
    if (recorderRef.current && recording) recorderRef.current.stop();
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
      setRecordedBlob(new Blob(chunksRef.current, { type: 'video/webm' }));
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
      setView('auto_editing');
      notify('Take saved to Auto Editing');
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
      notify(err instanceof Error ? err.message : 'Render error');
    } finally {
      setRendering(false);
    }
  };

  const handleGenerateTrialReels = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trialTopic.trim() || trialBusy) return;
    setTrialBusy(true);
    try {
      const res = await api.generateTrialReels(trialTopic);
      setTrialBatches((prev) => [res.batch, ...prev]);
      setTrialTopic('');
      notify('Generated 4 Trial Reel A/B hooks');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed generating trial reels');
    } finally {
      setTrialBusy(false);
    }
  };

  const handleSaveStrategy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.saveStrategy({
        workspaceName: strategy.workspace_name || 'My Studio',
        productName: strategy.product_name || '',
        productDesc: strategy.product_desc || '',
        targetAudience: strategy.target_audience || '',
        niche: strategy.niche || 'Food & Cafe',
        cadence: strategy.cadence || '5 videos / week',
      });
      setStrategy(res.strategy);
      notify('Content strategy & product saved');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed saving strategy');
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

  const workspaceName = strategy.workspace_name || `${user.name.split(' ')[0]}'s Studio`;
  const workspaceInitial = workspaceName.trim().charAt(0).toUpperCase() || 'K';
  const hasProduct = Boolean(strategy.product_name?.trim());

  const mcpConfigSnippet = JSON.stringify(
    {
      mcpServers: {
        klipra: {
          command: 'npx',
          args: ['-y', 'klipra-mcp'],
          env: { KLIPRA_ORIGIN: window.location.origin },
        },
      },
    },
    null,
    2
  );

  const SidebarItem: React.FC<{
    id: WorkspaceView;
    label: string;
    icon: React.ElementType;
    badge?: string;
  }> = ({ id, label, icon: Icon, badge }) => {
    const active = view === id;
    return (
      <button
        type="button"
        onClick={() => {
          setView(id);
          setMobileNavOpen(false);
        }}
        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition cursor-pointer ${
          active
            ? 'bg-white/[0.09] text-white'
            : 'text-white/62 hover:bg-white/[0.05] hover:text-white/92'
        }`}
      >
        <span className="flex items-center gap-2.5 truncate">
          <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-white/55'}`} />
          {!sidebarCollapsed && <span className="truncate">{label}</span>}
        </span>
        {!sidebarCollapsed && badge && (
          <span className="rounded bg-[#0f5be8] px-1.5 py-[1px] text-[9.5px] font-bold tracking-wide text-white uppercase">
            {badge}
          </span>
        )}
      </button>
    );
  };

  const sidebarContent = (
    <div className="relative flex h-full flex-col justify-between overflow-hidden px-3 py-3.5">
      {/* Subtle top radial blue glow behind brand mark */}
      <div className="pointer-events-none absolute -top-12 -left-10 h-44 w-56 rounded-full bg-[#2e8bff]/18 blur-2xl" />

      <div className="relative z-10 space-y-5">
        {/* Top Brand Row + Collapse Icon */}
        <div className="flex items-center justify-between px-1.5">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex items-center gap-2 text-left cursor-pointer"
            title="New Copilot Chat"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M3 4.5L10.8 12L3 19.5L6.8 12L3 4.5Z" fill="#ffffff" />
              <path d="M11.6 3L21 12L11.6 21L14.8 12L11.6 3Z" fill="#2e8bff" />
            </svg>
            {!sidebarCollapsed && (
              <span className="font-display text-[20px] font-bold tracking-[-0.04em] text-white">
                klipra
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden h-7 w-7 items-center justify-center rounded-md text-white/45 hover:bg-white/10 hover:text-white lg:flex cursor-pointer"
            aria-label="Toggle sidebar"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Library */}
        <div className="space-y-0.5">
          <SidebarItem id="library" label="Library" icon={BookOpen} />
        </div>

        {/* CREATE */}
        <div className="space-y-1">
          {!sidebarCollapsed && (
            <div className="px-2.5 text-[10.5px] font-semibold tracking-[0.08em] text-white/38 uppercase">
              Create
            </div>
          )}
          <div className="space-y-0.5">
            <SidebarItem id="ai_influencers" label="AI Influencers" icon={ScanFace} badge="BETA" />
            <SidebarItem id="script_studio" label="Script Studio" icon={PenTool} />
            <SidebarItem id="auto_editing" label="Auto Editing" icon={Clapperboard} />
            <SidebarItem id="trial_reels" label="Trial Reel Generator" icon={Layers} />
          </div>
        </div>

        {/* CONNECT */}
        <div className="space-y-1">
          {!sidebarCollapsed && (
            <div className="px-2.5 text-[10.5px] font-semibold tracking-[0.08em] text-white/38 uppercase">
              Connect
            </div>
          )}
          <SidebarItem id="mcp" label="MCP" icon={Plug} />
        </div>

        {/* YOUR SPACE */}
        <div className="space-y-1">
          {!sidebarCollapsed && (
            <div className="px-2.5 text-[10.5px] font-semibold tracking-[0.08em] text-white/38 uppercase">
              Your Space
            </div>
          )}
          <div className="space-y-0.5">
            <SidebarItem id="projects" label="My Projects" icon={Folder} />
            <SidebarItem id="publications" label="Publications" icon={Calendar} />
            <SidebarItem id="strategy" label="My content strategy" icon={ListChecks} />
          </div>
        </div>
      </div>

      {/* Bottom Workspace Switcher Card */}
      <div className="relative z-10 pt-3">
        {workspaceMenuOpen && (
          <div className="mb-2 rounded-xl border border-white/[0.1] bg-[#0e131d] p-1.5 shadow-2xl">
            <button
              type="button"
              onClick={() => {
                setWorkspaceMenuOpen(false);
                setView('security');
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] text-white/85 hover:bg-white/[0.07] cursor-pointer"
            >
              <Shield className="h-3.5 w-3.5 text-emerald-400" />
              Security & Key Vault
            </button>
            <button
              type="button"
              onClick={() => {
                setWorkspaceMenuOpen(false);
                onBackToLanding();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] text-white/85 hover:bg-white/[0.07] cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#60a5fa]" />
              Back to Landing Site
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] text-rose-300 hover:bg-rose-500/15 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setWorkspaceMenuOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-white/[0.08] bg-[#0d1119] p-2.5 text-left transition hover:border-white/20 cursor-pointer"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e05832] text-[13px] font-bold text-white shadow-inner">
              {workspaceInitial}
            </span>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold leading-tight text-white">
                  {workspaceName}
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-[11.5px] text-[#f45b69]">
                  <Zap className="h-3 w-3 fill-[#f45b69]" />
                  <span>{user.credits.toLocaleString('en-US')} credits</span>
                </div>
              </div>
            )}
          </div>
          {!sidebarCollapsed && (
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-white/45 transition-transform ${
                workspaceMenuOpen ? 'rotate-180' : ''
              }`}
            />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#05080f] text-[#f4f7fb]">
      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-white/[0.05] bg-[#060911] transition-all duration-200 lg:block ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[236px]'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="h-full w-[250px] border-r border-white/10 bg-[#060911]"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Inset Canvas Area */}
      <div className="flex min-w-0 flex-1 flex-col p-2 sm:p-3">
        {/* Mobile Header */}
        <div className="mb-2 flex items-center justify-between px-2 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-[13px]"
          >
            <Menu className="h-4 w-4" />
            Menu
          </button>
          <span className="font-mono-code text-[12px] text-[#60a5fa]">
            ⚡ {user.credits.toLocaleString('en-US')} credits
          </span>
        </div>

        {/* Rounded Inner Panel matching screenshot */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[20px] border border-white/[0.08] bg-[#090d14] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          {/* Subtle Top Radial Glow */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(45%_100%_at_50%_0%,rgba(46,139,255,0.11),transparent)]" />

          {/* Toast */}
          {toast && (
            <div className="fixed right-5 bottom-5 z-50 rounded-xl border border-[#2e8bff]/40 bg-[#0d1424]/95 px-4 py-2.5 text-[13px] font-medium text-white shadow-2xl backdrop-blur-md">
              {toast}
            </div>
          )}

          {/* VIEW 1: COPILOT HOME / CHAT */}
          {view === 'copilot' && (
            <div className="relative flex min-h-0 flex-1 flex-col">
              {/* Top Bar inside panel */}
              <div className="flex items-center justify-between px-5 pt-4 pb-2">
                {messages.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleNewChat}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-[12.5px] font-medium text-white/85 hover:bg-white/10 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New chat
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={() => setHistoryOpen((o) => !o)}
                  className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.05] px-3.5 py-1.5 text-[12.5px] font-medium text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <History className="h-3.5 w-3.5" />
                  Past conversations
                </button>
              </div>

              {/* Past Conversations Slide-Over Drawer */}
              {historyOpen && (
                <div className="absolute top-14 right-5 z-30 w-[310px] rounded-2xl border border-white/12 bg-[#0e131e]/98 p-3 shadow-2xl backdrop-blur-xl">
                  <div className="flex items-center justify-between pb-2 text-[12.5px] font-semibold text-white/75">
                    <span>Past conversations</span>
                    <button
                      type="button"
                      onClick={() => setHistoryOpen(false)}
                      className="text-white/45 hover:text-white cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="max-h-[280px] space-y-1 overflow-y-auto">
                    {conversations.length === 0 ? (
                      <div className="py-4 text-center text-[12px] text-white/45">
                        No past threads yet.
                      </div>
                    ) : (
                      conversations.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => handleOpenConversation(c.id)}
                          className={`w-full rounded-xl px-3 py-2 text-left text-[13px] transition cursor-pointer ${
                            activeConvId === c.id
                              ? 'bg-[#2e8bff]/20 text-white'
                              : 'text-white/75 hover:bg-white/[0.06]'
                          }`}
                        >
                          <div className="truncate font-medium">{c.title}</div>
                          <div className="mt-0.5 text-[10.5px] text-white/40">
                            {c.updated_at.slice(0, 16).replace('T', ' ')}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Active Messages Thread OR Centered Empty Home */}
              {messages.length === 0 ? (
                <div className="mx-auto flex w-full max-w-[700px] flex-1 flex-col items-center justify-center px-5 pb-10">
                  {/* Centered Glowing Avatar */}
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#4da0ff] to-[#0047ff] shadow-[0_0_32px_rgba(46,139,255,0.6),inset_0_1px_0_rgba(255,255,255,0.45)]">
                    <Zap className="h-6 w-6 fill-white text-white" />
                  </div>

                  <h1 className="font-display mt-4 text-center text-[30px] font-bold tracking-[-0.03em] text-white sm:text-[38px]">
                    How can I help you today?
                  </h1>

                  {/* Sleek Rounded Composer Box */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendChat();
                    }}
                    className="relative mt-6 w-full rounded-[20px] border border-white/[0.11] bg-[#10141c] p-3.5 shadow-[0_20px_60px_-24px_rgba(0,0,0,0.8)] focus-within:border-[#2e8bff]/50"
                  >
                    <textarea
                      rows={2}
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendChat();
                        }
                      }}
                      placeholder="Find me 5 viral videos to remake this week"
                      className="w-full resize-none bg-transparent px-1.5 text-[15px] text-white placeholder-white/35 focus:outline-none"
                    />

                    <div className="mt-2 flex items-center justify-between">
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setAttachOpen((o) => !o)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-white/55 hover:bg-white/10 hover:text-white cursor-pointer"
                          aria-label="Attach context"
                        >
                          <Plus className="h-4.5 w-4.5" />
                        </button>
                        {attachOpen && (
                          <div className="absolute bottom-10 left-0 z-20 w-52 rounded-xl border border-white/12 bg-[#121824] p-1.5 shadow-xl">
                            <button
                              type="button"
                              onClick={() => {
                                setAttachOpen(false);
                                setView('strategy');
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] text-white/85 hover:bg-white/10 cursor-pointer"
                            >
                              <Package className="h-3.5 w-3.5 text-[#60a5fa]" />
                              Attach product context
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAttachOpen(false);
                                setView('auto_editing');
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] text-white/85 hover:bg-white/10 cursor-pointer"
                            >
                              <Video className="h-3.5 w-3.5 text-emerald-400" />
                              Upload footage
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleVoicePrompt}
                          className={`flex h-8 w-8 items-center justify-center rounded-full transition cursor-pointer ${
                            listening
                              ? 'bg-rose-500/25 text-rose-300'
                              : 'bg-white/[0.06] text-white/60 hover:bg-white/12 hover:text-white'
                          }`}
                          aria-label="Voice prompt"
                        >
                          <Mic className="h-4 w-4" />
                        </button>
                        <button
                          type="submit"
                          disabled={chatBusy}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1d5bd6] text-white shadow-[0_0_20px_rgba(46,139,255,0.5)] transition hover:bg-[#2e8bff] disabled:opacity-50 cursor-pointer"
                          aria-label="Send prompt"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Prompts Section */}
                  <div className="mt-7 w-full">
                    <div className="border-b border-white/[0.07]">
                      <span className="inline-flex items-center gap-1.5 border-b-2 border-[#2e8bff] pb-2 text-[12.5px] font-semibold text-white">
                        <Sparkles className="h-3.5 w-3.5 text-[#60a5fa]" />
                        Prompts
                      </span>
                    </div>

                    <div className="mt-2 divide-y divide-white/[0.05]">
                      {/* Row 1: Analyse my account */}
                      <div className="flex items-center justify-between gap-4 py-3.5">
                        <div className="flex items-center gap-3.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-white/65">
                            <TrendingUp className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-[14px] font-semibold text-white">
                              Analyse my account
                            </div>
                            <div className="text-[12.5px] text-white/48">
                              What works for you, and what to film next
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleSendChat(
                              `Analyse my account in ${strategy.niche || 'my niche'}: what works and what I should film next`
                            )
                          }
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-[12.5px] font-medium text-white/85 hover:bg-white/10 cursor-pointer"
                        >
                          Use <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Row 2: Edit my video */}
                      <div className="flex items-center justify-between gap-4 py-3.5">
                        <div className="flex items-center gap-3.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-white/65">
                            <Clapperboard className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-[14px] font-semibold text-white">
                              Edit my video
                            </div>
                            <div className="text-[12.5px] text-white/48">
                              Drop your footage: Klipilot edits it with the right template, in Auto Editing
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setView('auto_editing')}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-[12.5px] font-medium text-white/85 hover:bg-white/10 cursor-pointer"
                        >
                          Open <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Row 3: Find videos to remake */}
                      <div className="flex items-center justify-between gap-4 py-3.5">
                        <div className="flex items-center gap-3.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-white/65">
                            <Search className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-[14px] font-semibold text-white">
                              Find videos to remake
                            </div>
                            <div className="text-[12.5px] text-white/48">
                              {hasProduct
                                ? `Tailored for ${strategy.product_name}`
                                : 'Written for your product: add it first.'}
                            </div>
                          </div>
                        </div>
                        {hasProduct ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleSendChat(
                                `Find 5 viral videos to remake for ${strategy.product_name}`
                              )
                            }
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-[12.5px] font-medium text-white/85 hover:bg-white/10 cursor-pointer"
                          >
                            Use <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setView('strategy')}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.06] px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-white/12 cursor-pointer"
                          >
                            <Package className="h-3.5 w-3.5" />
                            Add the product
                          </button>
                        )}
                      </div>

                      {/* Row 4: What works on Instagram and TikTok */}
                      <div className="flex items-center justify-between gap-4 py-3.5">
                        <div className="flex items-center gap-3.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-white/65">
                            <Sparkles className="h-4 w-4 text-[#60a5fa]" />
                          </span>
                          <div>
                            <div className="text-[14px] font-semibold text-white">
                              What works on Instagram and TikTok
                            </div>
                            <div className="text-[12.5px] text-white/48">
                              Explore breakout hooks, pacing & high-retention templates
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleSendChat(
                              `What works on Instagram and TikTok right now for ${strategy.niche || 'creators'}?`
                            )
                          }
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-[12.5px] font-medium text-white/85 hover:bg-white/10 cursor-pointer"
                        >
                          Use <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Active Chat Conversation View */
                <div className="mx-auto flex min-h-0 w-full max-w-[800px] flex-1 flex-col px-5 pb-5">
                  <div className="flex-1 space-y-3 overflow-y-auto py-4 pr-1">
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-[14px] leading-relaxed ${
                            m.role === 'user'
                              ? 'rounded-tr-sm bg-[#005c4b] text-[#e9edef]'
                              : 'rounded-tl-sm border border-white/[0.08] bg-[#111723] text-white/92'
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
                    className="mt-2 flex items-center gap-2 rounded-2xl border border-white/[0.12] bg-[#10141c] p-2.5"
                  >
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Follow up with Klipilot…"
                      className="flex-1 bg-transparent px-2 text-[14px] text-white placeholder-white/35 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={chatBusy}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1d5bd6] text-white hover:bg-[#2e8bff] cursor-pointer"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* VIEW 2: LIBRARY */}
          {view === 'library' && (
            <div className="flex-1 overflow-y-auto p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-[24px] font-bold">Viral Library</h2>
                  <p className="text-[13px] text-white/55">
                    High-retention hooks, visual openers & beat structures ready to remake.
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
                      className="rounded-xl border border-white/12 bg-black/35 py-2 pr-3 pl-9 text-[13.5px] text-white placeholder-white/35 focus:border-[#2e8bff] focus:outline-none"
                    />
                  </div>
                  <select
                    value={libNiche}
                    onChange={(e) => handleSearchLibrary(libQuery, e.target.value)}
                    className="rounded-xl border border-white/12 bg-[#0e1420] px-3 py-2 text-[13.5px] text-white"
                  >
                    {['All', 'Food & Cafe', 'Skincare', 'SaaS', 'E-commerce', 'Fitness'].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0e131d] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="rounded-full bg-[#2e8bff]/18 px-2.5 py-0.5 font-semibold text-[#60a5fa]">
                          {tpl.niche} · {tpl.format}
                        </span>
                        <span className="font-mono-code text-emerald-400">
                          {tpl.views} · {tpl.retention_pct}% hold
                        </span>
                      </div>
                      <h3 className="font-display mt-3 text-[17px] font-bold">{tpl.title}</h3>
                      <p className="mt-1.5 text-[13.5px] italic text-white/85">{tpl.hook_text}</p>
                      <pre className="font-mono-code mt-3 whitespace-pre-wrap rounded-xl bg-black/35 p-3 text-[11.5px] text-white/62">
                        {tpl.body_outline}
                      </pre>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemakeTemplate(tpl)}
                      className="kl-cta-blue mt-4 w-full py-2.5 text-[13px]"
                    >
                      Remake in Script Studio
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 3: AI INFLUENCERS (BETA) */}
          {view === 'ai_influencers' && (
            <div className="flex-1 overflow-y-auto p-6">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-[24px] font-bold">AI Influencers</h2>
                <span className="rounded bg-[#0f5be8] px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                  BETA
                </span>
              </div>
              <p className="mt-1 text-[13px] text-white/55">
                Configure consistent brand spokespersons and queue daily videos for approval.
              </p>

              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await api.createCreator(creatorForm);
                    setCreators((prev) => [res.creator, ...prev]);
                    notify(`Saved AI influencer ${res.creator.name}`);
                  }}
                  className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0e131d] p-5"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src="/images/creator-main.jpg"
                      alt="AI Influencer preview"
                      className="h-20 w-20 rounded-2xl object-cover object-top ring-1 ring-white/20"
                    />
                    <div className="flex-1 space-y-2">
                      <label className="text-[12px] text-white/55">Creator Name</label>
                      <input
                        required
                        value={creatorForm.name}
                        onChange={(e) => setCreatorForm({ ...creatorForm, name: e.target.value })}
                        className="w-full rounded-xl border border-white/12 bg-black/40 px-3 py-2 text-[14px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={creatorForm.hairstyle}
                      onChange={(e) => setCreatorForm({ ...creatorForm, hairstyle: e.target.value })}
                      className="rounded-xl border border-white/12 bg-[#0a0e17] px-3 py-2 text-[13.5px]"
                    >
                      {HAIRSTYLES.map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                    <select
                      value={creatorForm.hairColor}
                      onChange={(e) => setCreatorForm({ ...creatorForm, hairColor: e.target.value })}
                      className="rounded-xl border border-white/12 bg-[#0a0e17] px-3 py-2 text-[13.5px]"
                    >
                      {HAIR_COLORS.map((c) => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                    <select
                      value={creatorForm.eyeColor}
                      onChange={(e) => setCreatorForm({ ...creatorForm, eyeColor: e.target.value })}
                      className="rounded-xl border border-white/12 bg-[#0a0e17] px-3 py-2 text-[13.5px]"
                    >
                      {EYE_COLORS.map((ec) => (
                        <option key={ec} value={ec}>{ec}</option>
                      ))}
                    </select>
                    <select
                      value={creatorForm.accessory}
                      onChange={(e) => setCreatorForm({ ...creatorForm, accessory: e.target.value })}
                      className="rounded-xl border border-white/12 bg-[#0a0e17] px-3 py-2 text-[13.5px]"
                    >
                      {ACCESSORIES.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                  </div>

                  <button type="submit" className="kl-cta-blue w-full py-2.5 text-[14px]">
                    Save AI Influencer
                  </button>
                </form>

                <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#0e131d] p-5">
                  <h3 className="font-display text-[17px] font-bold">
                    Your Influencers ({creators.length})
                  </h3>
                  {creators.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-black/35 p-3.5"
                    >
                      <div>
                        <div className="font-semibold text-white">{c.name}</div>
                        <div className="text-[12px] text-white/55">
                          {c.hairstyle} · {c.hair_color} · {c.accessory}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                        {c.schedule_freq}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VIEW 4: SCRIPT STUDIO */}
          {view === 'script_studio' && (
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <form
                onSubmit={handleGenerateScript}
                className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#2e8bff]/30 bg-[#0d1629] p-4"
              >
                <Sparkles className="h-5 w-5 shrink-0 text-[#60a5fa]" />
                <input
                  type="text"
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  placeholder="Topic to script (e.g., 3 reasons cold brew tastes smoother)"
                  className="min-w-[220px] flex-1 rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-[13.5px] text-white placeholder-white/35 focus:border-[#2e8bff] focus:outline-none"
                />
                <select
                  value={genNiche}
                  onChange={(e) => setGenNiche(e.target.value)}
                  className="rounded-xl border border-white/12 bg-[#0a0e17] px-3 py-2 text-[13.5px] text-white"
                >
                  {['Food & Cafe', 'Skincare', 'SaaS', 'E-commerce', 'Fitness'].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <button type="submit" disabled={genBusy} className="kl-cta-blue px-4 py-2 text-[13.5px]">
                  {genBusy ? 'Generating…' : 'Generate Script (−7 cr)'}
                </button>
              </form>

              <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
                <div className="space-y-2">
                  <div className="text-[11.5px] font-semibold uppercase tracking-wider text-white/45">
                    Scripts ({scripts.length})
                  </div>
                  {scripts.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveScriptId(s.id)}
                      className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
                        activeScript?.id === s.id
                          ? 'border-[#2e8bff] bg-[#2e8bff]/15'
                          : 'border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="truncate text-[13.5px] font-semibold">{s.title}</div>
                      <div className="mt-1 flex justify-between text-[11px] text-white/50">
                        <span>{s.format}</span>
                        <span>{s.duration_sec}s</span>
                      </div>
                    </button>
                  ))}
                </div>

                {activeScript ? (
                  <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0e131d] p-5">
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
                          Film with Teleprompter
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
                        Body Beats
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
                    Select or generate a script to begin.
                  </div>
                )}
              </div>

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
                          {savingTake ? 'Uploading…' : 'Save Take & Open Auto Editing'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* VIEW 5: AUTO EDITING (FFMPEG) */}
          {view === 'auto_editing' && (
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-[24px] font-bold">Auto Editing</h2>
                  <p className="text-[13px] text-white/55">
                    Upload footage or edit teleprompter takes with FFmpeg 9:16 crop, trim & captions.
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

              <div className="grid gap-5 lg:grid-cols-[270px_1fr]">
                <div className="space-y-2">
                  <div className="text-[11.5px] font-semibold uppercase tracking-wider text-white/45">
                    Media Clips ({assets.length})
                  </div>
                  {assets.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/15 p-4 text-[13px] text-white/50">
                      Upload a clip or record in Script Studio to start editing.
                    </div>
                  ) : (
                    assets.map((a) => (
                      <div
                        key={a.id}
                        className={`flex items-center justify-between rounded-xl border p-3 ${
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
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {selectedAssetId ? (
                  (() => {
                    const selectedAsset = assets.find((x) => x.id === selectedAssetId);
                    const streamSrc = selectedAsset ? api.getMediaStreamUrl(selectedAsset) : '';
                    return (
                      <div className="grid gap-5 rounded-2xl border border-white/[0.08] bg-[#0e131d] p-5 md:grid-cols-[240px_1fr]">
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
                          <h3 className="font-display text-[17px] font-bold">Auto-Edit Pipeline</h3>
                          <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-3 text-[13.5px] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={verticalCrop}
                              onChange={(e) => setVerticalCrop(e.target.checked)}
                            />
                            9:16 vertical crop & scale (720×1280)
                          </label>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="mb-1 block text-[12px] text-white/60">Trim start (s)</label>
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
                              <label className="mb-1 block text-[12px] text-white/60">Max length (s)</label>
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
                            <label className="mb-1 block text-[12px] text-white/60">Burn-in hook caption</label>
                            <input
                              type="text"
                              maxLength={64}
                              value={captionText}
                              onChange={(e) => setCaptionText(e.target.value)}
                              placeholder="Wait for second 0:03..."
                              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-[14px]"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={rendering}
                            onClick={handleRenderVideo}
                            className="kl-cta-blue w-full py-3 text-[14.5px] disabled:opacity-55"
                          >
                            <Clapperboard className="h-4 w-4" />
                            {rendering ? 'Rendering via FFmpeg…' : 'Render Final MP4'}
                          </button>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="flex items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0e131d] p-12 text-white/50">
                    Upload or select a video clip to begin auto-editing.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW 6: TRIAL REEL GENERATOR */}
          {view === 'trial_reels' && (
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <h2 className="font-display text-[24px] font-bold">Trial Reel Generator</h2>
                <p className="text-[13px] text-white/55">
                  Generate 4 A/B hook variants for a single video idea so you can test what catches fire before boosting.
                </p>
              </div>

              <form onSubmit={handleGenerateTrialReels} className="flex gap-2.5">
                <input
                  required
                  value={trialTopic}
                  onChange={(e) => setTrialTopic(e.target.value)}
                  placeholder="Enter product or video angle (e.g., probiotic skincare mist)…"
                  className="flex-1 rounded-xl border border-white/12 bg-black/40 px-4 py-2.5 text-[14px] text-white placeholder-white/35 focus:border-[#2e8bff] focus:outline-none"
                />
                <button type="submit" disabled={trialBusy} className="kl-cta-blue px-5 py-2.5 text-[14px]">
                  <Layers className="h-4 w-4" />
                  {trialBusy ? 'Generating…' : 'Generate 4 Variants'}
                </button>
              </form>

              {trialBatches.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/12 p-10 text-center text-[13.5px] text-white/50">
                  Enter any topic above to build a 4-hook Trial Reel batch.
                </div>
              ) : (
                <div className="space-y-5">
                  {trialBatches.map((b) => (
                    <div key={b.id} className="rounded-2xl border border-white/[0.08] bg-[#0e131d] p-5">
                      <div className="flex items-center justify-between pb-3">
                        <h3 className="font-display text-[17px] font-bold">{b.topic}</h3>
                        <span className="font-mono-code text-[11px] text-white/45">
                          4 Hook Variants
                        </span>
                      </div>
                      <div className="grid gap-3 md:grid-cols-2">
                        {b.variants.map((v: any) => (
                          <div key={v.id} className="rounded-xl border border-white/[0.07] bg-black/35 p-4">
                            <div className="flex items-center justify-between text-[11.5px]">
                              <span className="font-semibold text-[#60a5fa]">
                                Variant {v.id} · {v.angle}
                              </span>
                              <span className="font-mono-code text-emerald-400">
                                {v.holdScore} hold
                              </span>
                            </div>
                            <p className="mt-2 text-[14px] font-medium text-white">{v.hook}</p>
                            <p className="mt-1.5 text-[12px] text-white/50">Visual: {v.visualCue}</p>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await api.createScript({
                                  title: `Trial ${v.id} · ${b.topic}`,
                                  niche: strategy.niche || 'General',
                                  hook: v.hook,
                                  body: `0:00 ${v.visualCue}\n0:05 Core product proof\n0:16 Closing social callout`,
                                  cta: 'Tap link in bio to grab yours.',
                                  format: v.angle,
                                  durationSec: 20,
                                });
                                setScripts((prev) => [res.script, ...prev]);
                                setActiveScriptId(res.script.id);
                                setView('script_studio');
                              }}
                              className="mt-3 rounded-lg bg-white/[0.08] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#2e8bff] cursor-pointer"
                            >
                              Send to Script Studio →
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* VIEW 7: MCP */}
          {view === 'mcp' && (
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <h2 className="font-display text-[24px] font-bold">Connect Klipra MCP</h2>
                <p className="text-[13px] text-white/55">
                  Plug your Klipra Viral Library, Script Studio, and Strategy directly into Claude Desktop, Cursor, or Antigravity.
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#0e131d] p-5">
                <div className="flex items-center justify-between pb-3">
                  <span className="text-[14px] font-semibold">Client `mcp.json` Configuration</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(mcpConfigSnippet);
                      setCopiedMcp(true);
                      window.setTimeout(() => setCopiedMcp(false), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[12px] font-semibold hover:bg-white/12 cursor-pointer"
                  >
                    {copiedMcp ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedMcp ? 'Copied' : 'Copy JSON'}
                  </button>
                </div>
                <pre className="font-mono-code overflow-x-auto rounded-xl bg-black/50 p-4 text-[12.5px] text-[#9cc9ff]">
                  {mcpConfigSnippet}
                </pre>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {[
                  { name: 'search_viral_library', desc: 'Query 500k+ indexed formats by niche, views & retention.' },
                  { name: 'generate_remake_script', desc: 'Draft hook/beat scripts tailored to your product strategy.' },
                  { name: 'list_competitor_outliers', desc: 'Fetch tracked rival spikes & modeled organic attribution.' },
                ].map((tool) => (
                  <div key={tool.name} className="rounded-xl border border-white/[0.08] bg-[#0e131d] p-4">
                    <div className="font-mono-code text-[12.5px] font-semibold text-[#60a5fa]">
                      {tool.name}
                    </div>
                    <p className="mt-1.5 text-[12.5px] text-white/60">{tool.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 8: MY PROJECTS */}
          {view === 'projects' && (
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <h2 className="font-display text-[24px] font-bold">My Projects & Competitor Spy</h2>
                <p className="text-[13px] text-white/55">
                  All saved scripts, rendered clips, and tracked competitor benchmarks in one place.
                </p>
              </div>

              <div>
                <h3 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-white/50">
                  Saved Scripts ({scripts.length})
                </h3>
                <div className="grid gap-3 md:grid-cols-2">
                  {scripts.map((s) => (
                    <div key={s.id} className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0e131d] p-4">
                      <div className="min-w-0 pr-3">
                        <div className="truncate font-semibold text-white">{s.title}</div>
                        <div className="mt-0.5 text-[12px] text-white/50">
                          {s.format} · {s.duration_sec}s · {s.status}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveScriptId(s.id);
                          setView('script_studio');
                        }}
                        className="rounded-lg bg-white/[0.08] px-3 py-1.5 text-[12px] font-semibold hover:bg-[#2e8bff] cursor-pointer"
                      >
                        Open
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-white/50">
                  Tracked Competitors ({competitors.length})
                </h3>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      const res = await api.addCompetitor(compForm);
                      setCompetitors((prev) => [res.competitor, ...prev]);
                      setCompForm({ name: '', handle: '', url: '', category: 'E-commerce', estMonthlyRev: '$85K/mo', topHook: '', topViews: '4.2M views' });
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Invalid competitor');
                    }
                  }}
                  className="mb-4 grid gap-2.5 rounded-xl border border-white/[0.08] bg-[#0e131d] p-4 sm:grid-cols-4"
                >
                  <input required placeholder="Brand" value={compForm.name} onChange={(e) => setCompForm({ ...compForm, name: e.target.value })} className="rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-[13px]" />
                  <input required placeholder="@handle" value={compForm.handle} onChange={(e) => setCompForm({ ...compForm, handle: e.target.value })} className="rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-[13px]" />
                  <input required placeholder="Top viral hook" value={compForm.topHook} onChange={(e) => setCompForm({ ...compForm, topHook: e.target.value })} className="rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-[13px]" />
                  <button type="submit" className="kl-cta-blue py-2 text-[13px]">Track Brand</button>
                </form>

                <div className="grid gap-3 md:grid-cols-2">
                  {competitors.map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0e131d] p-4">
                      <div>
                        <div className="font-semibold text-white">
                          {c.name} <span className="text-xs font-normal text-white/50">{c.handle}</span>
                        </div>
                        <div className="mt-1 text-[12.5px] italic text-white/75">{c.top_hook}</div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteCompetitor(c.id);
                          setCompetitors((prev) => prev.filter((x) => x.id !== c.id));
                        }}
                        className="text-white/40 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VIEW 9: PUBLICATIONS */}
          {view === 'publications' && (
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div>
                <h2 className="font-display text-[24px] font-bold">Publications</h2>
                <p className="text-[13px] text-white/55">
                  Review, approve, and schedule cuts across TikTok, Instagram Reels, and YouTube Shorts.
                </p>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!postTitle.trim()) return;
                  const res = await api.createPost({
                    creatorId: creators[0]?.id ?? null,
                    scriptId: activeScript?.id ?? null,
                    platform: postPlatform,
                    title: postTitle,
                    scheduledFor: new Date(Date.now() + 86400_000).toISOString().slice(0, 16),
                  });
                  setPosts((prev) => [...prev, res.post]);
                  setPostTitle('');
                }}
                className="flex flex-wrap gap-2.5"
              >
                <input
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="Schedule video post title…"
                  className="min-w-[220px] flex-1 rounded-xl border border-white/12 bg-black/40 px-3.5 py-2 text-[13.5px]"
                />
                <select
                  value={postPlatform}
                  onChange={(e) => setPostPlatform(e.target.value)}
                  className="rounded-xl border border-white/12 bg-[#0e1420] px-3 py-2 text-[13px]"
                >
                  <option>TikTok + Reels</option>
                  <option>TikTok</option>
                  <option>Instagram Reels</option>
                  <option>YouTube Shorts</option>
                </select>
                <button type="submit" className="kl-cta-blue px-4 py-2 text-[13.5px]">
                  Add to Queue
                </button>
              </form>

              <div className="space-y-2.5">
                {posts.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0e131d] p-4"
                  >
                    <div>
                      <div className="text-[14.5px] font-semibold">{p.title}</div>
                      <div className="mt-0.5 text-[12px] text-white/50">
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
          )}

          {/* VIEW 10: MY CONTENT STRATEGY (Product & Brand Context) */}
          {view === 'strategy' && (
            <div className="flex-1 overflow-y-auto p-6">
              <div className="mx-auto max-w-[660px] space-y-5">
                <div>
                  <h2 className="font-display text-[24px] font-bold">My Content Strategy</h2>
                  <p className="text-[13px] text-white/55">
                    Define your workspace name, product, and buyer profile so Klipilot tailors every hook & prompt for you.
                  </p>
                </div>

                <form
                  onSubmit={handleSaveStrategy}
                  className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0e131d] p-6"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-[12px] text-white/60">Workspace Name</label>
                      <input
                        required
                        value={strategy.workspace_name}
                        onChange={(e) => setStrategy({ ...strategy, workspace_name: e.target.value })}
                        className="w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[12px] text-white/60">Product / Brand Name</label>
                      <input
                        value={strategy.product_name}
                        onChange={(e) => setStrategy({ ...strategy, product_name: e.target.value })}
                        placeholder="e.g., VelvetSkin Mist"
                        className="w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[12px] text-white/60">What do you sell?</label>
                    <textarea
                      rows={3}
                      value={strategy.product_desc}
                      onChange={(e) => setStrategy({ ...strategy, product_desc: e.target.value })}
                      placeholder="1-2 sentences describing your offer & main benefit…"
                      className="w-full rounded-xl border border-white/12 bg-black/40 p-3 text-[14px]"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-[12px] text-white/60">Target Audience</label>
                      <input
                        value={strategy.target_audience}
                        onChange={(e) => setStrategy({ ...strategy, target_audience: e.target.value })}
                        placeholder="e.g., Busy founders, 24-38"
                        className="w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2.5 text-[14px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[12px] text-white/60">Primary Niche</label>
                      <select
                        value={strategy.niche}
                        onChange={(e) => setStrategy({ ...strategy, niche: e.target.value })}
                        className="w-full rounded-xl border border-white/12 bg-[#0a0e17] px-3.5 py-2.5 text-[14px]"
                      >
                        {['Food & Cafe', 'Skincare', 'SaaS', 'E-commerce', 'Fitness'].map((n) => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button type="submit" className="kl-cta-blue w-full py-3 text-[14.5px]">
                    Save Content Strategy
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* VIEW 11: SECURITY & VAULT */}
          {view === 'security' && (
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-[24px] font-bold">Security Protocols & Key Vault</h2>
                  <p className="text-[13px] text-white/55">
                    AES-256-GCM BYOK encryption, scrypt auth, HttpOnly sessions, CSRF tokens & audit trail.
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
                <div className="rounded-2xl border border-white/[0.08] bg-[#0e131d] p-5">
                  <div className="flex items-center gap-2 text-[15px] font-bold">
                    <KeyRound className="h-4 w-4 text-[#60a5fa]" />
                    Encrypted BYOK AI Key Vault (AES-256-GCM)
                  </div>
                  <p className="mt-1 text-[12.5px] text-white/55">
                    Optional Gemini or OpenAI key for live rewrites. Encrypted at rest and never returned to the browser.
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

                <div className="rounded-2xl border border-white/[0.08] bg-[#0e131d] p-5">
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
                        notify('Revoked all other sessions');
                      }}
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-[12px] font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      Revoke Others
                    </button>
                  </div>
                  <div className="mt-3 space-y-2">
                    {sessions.map((s) => (
                      <div key={s.idPrefix} className="rounded-xl border border-white/[0.07] bg-black/30 p-3 text-[12px]">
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

              <div className="rounded-2xl border border-white/[0.08] bg-[#0e131d] p-5">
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
        </div>
      </div>
    </div>
  );
};
