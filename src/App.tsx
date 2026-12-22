import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { RoleShowcase } from './components/RoleShowcase';
import { TwoWaysSection } from './components/TwoWaysSection';
import { WhyItWorksSection } from './components/WhyItWorksSection';
import { RevenueSheet } from './components/RevenueSheet';
import { PricingSection } from './components/PricingSection';
import { FaqSection } from './components/FaqSection';
import { FinalCtaAndFooter } from './components/FinalCtaAndFooter';
import { AuthModal } from './components/AuthModal';
import { WorkspaceApp } from './components/WorkspaceApp';
import { api, type UserProfile } from './lib/api';
import type { CurrencyCode, RoleTabId } from './data/klipraData';

export function App() {
  const [navTheme, setNavTheme] = useState<'dark' | 'light'>('dark');
  const [activeRole, setActiveRole] = useState<RoleTabId>('publishing');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'start' | 'login'>('start');
  const [selectedPlan, setSelectedPlan] = useState<string | undefined>(undefined);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [view, setView] = useState<'landing' | 'app'>(() =>
    window.location.pathname.startsWith('/app') ? 'app' : 'landing'
  );

  useEffect(() => {
    api
      .getMe()
      .then((res) => {
        setUser(res.user);
        if (!res.user && window.location.pathname.startsWith('/app')) {
          setView('landing');
          setModalMode('login');
          setModalOpen(true);
        }
      })
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));

    const onPop = () => {
      setView(window.location.pathname.startsWith('/app') ? 'app' : 'landing');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (next: 'landing' | 'app') => {
    setView(next);
    const targetPath = next === 'app' ? '/app' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo(0, 0);
  };

  // Dynamically flip header theme based on whichever [data-nav-theme] section sits beneath the header
  useEffect(() => {
    if (view !== 'landing') return;
    const updateTheme = () => {
      const probeY = 44;
      const sections = document.querySelectorAll<HTMLElement>('[data-nav-theme]');
      let found: 'dark' | 'light' = 'dark';
      sections.forEach((sec) => {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY) {
          const t = sec.getAttribute('data-nav-theme');
          if (t === 'light' || t === 'dark') found = t;
        }
      });
      setNavTheme(found);
    };

    updateTheme();
    window.addEventListener('scroll', updateTheme, { passive: true });
    window.addEventListener('resize', updateTheme, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateTheme);
      window.removeEventListener('resize', updateTheme);
    };
  }, [view]);

  const openAuthOrApp = (mode: 'start' | 'login', plan?: string) => {
    if (user) {
      navigate('app');
      return;
    }
    setModalMode(mode);
    setSelectedPlan(plan);
    setModalOpen(true);
  };

  if (view === 'app' && user && authChecked) {
    return (
      <WorkspaceApp
        user={user}
        onUpdateUser={setUser}
        onBackToLanding={() => navigate('landing')}
        onSignedOut={() => {
          setUser(null);
          navigate('landing');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#01040a] text-[#f4f7fb]">
      <Navbar
        theme={navTheme}
        userName={user?.name}
        onOpenApp={() => navigate('app')}
        onOpenModal={(mode) => openAuthOrApp(mode)}
        onSelectRole={(role) => setActiveRole(role as RoleTabId)}
      />

      <main>
        <HeroSection
          currency={currency}
          onStartFree={() => openAuthOrApp('start')}
        />
        <RoleShowcase
          activeRole={activeRole}
          onChangeRole={setActiveRole}
        />
        <TwoWaysSection onOpenModal={() => openAuthOrApp('start')} />
        <WhyItWorksSection />
        <RevenueSheet
          currency={currency}
          onGetStarted={() => openAuthOrApp('start')}
        />
        <PricingSection
          currency={currency}
          onChangeCurrency={setCurrency}
          onSelectPlan={(plan) => openAuthOrApp('start', plan)}
        />
        <FaqSection onContact={() => openAuthOrApp('start')} />
      </main>

      <FinalCtaAndFooter
        currency={currency}
        onChangeCurrency={setCurrency}
        onStartFree={() => openAuthOrApp('start')}
      />

      <AuthModal
        open={modalOpen}
        initialTab={modalMode}
        initialPlan={selectedPlan}
        onClose={() => setModalOpen(false)}
        onAuthenticated={(u) => {
          setUser(u);
          setModalOpen(false);
          navigate('app');
        }}
      />
    </div>
  );
}

export default App;
