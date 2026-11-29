import { onAuthStateChanged, signOut as firebaseSignOut } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminExamManager } from './components/AdminExamManager.tsx';
import { AiAssistantWidget } from './components/AiAssistantWidget.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { ExamDetailView } from './components/ExamDetailView.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { OnboardingWizard } from './components/OnboardingWizard.tsx';
import { ProfileSettingsView } from './components/ProfileSettingsView.tsx';
import { type ActivePage, TopNav } from './components/TopNav.tsx';
import { apiRequest, setAuthTokenProvider } from './lib/api.ts';
import { auth } from './lib/firebase.ts';
import { getLanguageMeta, getTranslations } from './lib/i18n.ts';
import type {
  AuthUser,
  ExamProgress,
  Examination,
  LanguageCode,
  RegionItem,
  SavedExamEntry,
  UserProfile,
} from './types.ts';

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>('landing');
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [examinations, setExaminations] = useState<Examination[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [selectedRegionCode, setSelectedRegionCode] = useState<string>('ALL');
  const [includeAllIndia, setIncludeAllIndia] = useState<boolean>(false);

  const [selectedExam, setSelectedExam] = useState<Examination | null>(null);
  const [examInitialTab, setExamInitialTab] = useState<'overview' | 'guide'>('overview');

  const [savedExamIds, setSavedExamIds] = useState<Set<number>>(new Set());
  const [progressMap, setProgressMap] = useState<Map<number, ExamProgress>>(new Map());

  const [language, setLanguage] = useState<LanguageCode>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [globalBanner, setGlobalBanner] = useState<string | null>(null);

  // Store session token strictly in memory (never localStorage)
  const localTokenRef = useRef<string | null>(null);

  // Sync HTML theme class & language text direction (LTR / RTL for Urdu)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.lang = language;
    root.dir = getLanguageMeta(language).dir;
  }, [theme, language]);

  // Configure Bearer token provider for API client
  useEffect(() => {
    setAuthTokenProvider(async () => {
      if (localTokenRef.current) return localTokenRef.current;
      if (auth.currentUser) {
        return auth.currentUser.getIdToken();
      }
      return null;
    });
  }, []);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const [regionsRes, examsRes] = await Promise.all([
        apiRequest<{ regions: RegionItem[] }>('/api/regions'),
        apiRequest<{ examinations: Examination[] }>('/api/examinations'),
      ]);
      setRegions(regionsRes.regions);
      setExaminations(examsRes.examinations);
    } catch (err: unknown) {
      setCatalogError(
        err instanceof Error ? err.message : 'Unable to load examinations from server.'
      );
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const loadUserWorkspace = useCallback(async () => {
    try {
      const [savedRes, progressRes] = await Promise.all([
        apiRequest<{ savedExams: SavedExamEntry[] }>('/api/saved-exams'),
        apiRequest<{ progress: ExamProgress[] }>('/api/progress'),
      ]);
      setSavedExamIds(new Set(savedRes.savedExams.map((s) => s.examId)));
      const map = new Map<number, ExamProgress>();
      for (const p of progressRes.progress) {
        map.set(p.examId, p);
      }
      setProgressMap(map);
    } catch (err) {
      console.error('Failed to load user workspace data:', err);
    }
  }, []);

  const syncFirebaseUserToBackend = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const res = await apiRequest<{ user: AuthUser; profile: UserProfile }>('/api/auth/me');
      setUser(res.user);
      setProfile(res.profile);
      if (res.profile?.preferredLanguage) {
        setLanguage(res.profile.preferredLanguage);
      }
      if (res.profile?.themePreference === 'dark' || res.profile?.themePreference === 'light') {
        setTheme(res.profile.themePreference);
      }
      await loadUserWorkspace();
      if (!res.profile?.onboardingCompleted) {
        setActivePage('onboarding');
      } else if (activePage === 'landing') {
        setActivePage('dashboard');
      }
    } catch (err) {
      console.error('Failed to sync authenticated user:', err);
    }
  }, [activePage, loadUserWorkspace]);

  // Listen for Firebase Auth state (Google Sign-In)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        localTokenRef.current = null;
        await syncFirebaseUserToBackend();
      } else if (!localTokenRef.current) {
        setUser(null);
        setProfile(null);
        setSavedExamIds(new Set());
        setProgressMap(new Map());
      }
      setAuthChecked(true);
    });
    return () => unsubscribe();
  }, [syncFirebaseUserToBackend]);

  const handleLocalAuthSuccess = async (
    token: string,
    authedUser: AuthUser,
    userProfile: UserProfile
  ) => {
    localTokenRef.current = token;
    setUser(authedUser);
    setProfile(userProfile);
    if (userProfile.preferredLanguage) {
      setLanguage(userProfile.preferredLanguage);
    }
    if (userProfile.themePreference === 'dark' || userProfile.themePreference === 'light') {
      setTheme(userProfile.themePreference);
    }
    await loadUserWorkspace();
    setActivePage(userProfile.onboardingCompleted ? 'dashboard' : 'onboarding');
  };

  const handleSaveProfile = async (patch: Partial<UserProfile> & { name?: string }) => {
    const res = await apiRequest<{ user: AuthUser; profile: UserProfile }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    setUser(res.user);
    setProfile(res.profile);
    if (res.profile.preferredLanguage) {
      setLanguage(res.profile.preferredLanguage);
    }
    if (res.profile.themePreference === 'dark' || res.profile.themePreference === 'light') {
      setTheme(res.profile.themePreference);
    }
    if (activePage === 'onboarding') {
      setActivePage('dashboard');
    }
  };

  const handleChangeLanguage = (nextLang: LanguageCode) => {
    setLanguage(nextLang);
    if (user) {
      void apiRequest('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({ preferredLanguage: nextLang }),
      }).catch(() => undefined);
    }
  };

  const handleToggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    if (user) {
      void apiRequest('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({ themePreference: nextTheme }),
      }).catch(() => undefined);
    }
  };

  const handleToggleSave = async (examId: number) => {
    if (!user) {
      setAuthModalMode('login');
      return;
    }

    const currentlySaved = savedExamIds.has(examId);
    setSavedExamIds((prev) => {
      const next = new Set(prev);
      if (currentlySaved) next.delete(examId);
      else next.add(examId);
      return next;
    });

    try {
      await apiRequest(`/api/saved-exams/${examId}`, {
        method: currentlySaved ? 'DELETE' : 'POST',
      });
    } catch {
      // Revert optimistic update on failure
      setSavedExamIds((prev) => {
        const next = new Set(prev);
        if (currentlySaved) next.add(examId);
        else next.delete(examId);
        return next;
      });
    }
  };

  const handleSaveProgress = async (
    examId: number,
    payload: Omit<ExamProgress, 'id' | 'userId' | 'examId' | 'updatedAt'>
  ) => {
    const res = await apiRequest<{ progress: ExamProgress }>(`/api/progress/${examId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    setProgressMap((prev) => {
      const next = new Map(prev);
      next.set(examId, res.progress);
      return next;
    });
  };

  const handleSignOut = async () => {
    localTokenRef.current = null;
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
    setUser(null);
    setProfile(null);
    setSavedExamIds(new Set());
    setProgressMap(new Map());
    setActivePage('landing');
  };

  const handleDeleteAccount = async () => {
    await apiRequest('/api/account', { method: 'DELETE' });
    localTokenRef.current = null;
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
    setUser(null);
    setProfile(null);
    setSavedExamIds(new Set());
    setProgressMap(new Map());
    setGlobalBanner('Your account and all associated personal data have been permanently deleted.');
    setActivePage('landing');
  };

  const handleOpenExam = (exam: Examination, tab: 'overview' | 'guide' = 'overview') => {
    setSelectedExam(exam);
    setExamInitialTab(tab);
    setActivePage('exam-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectExamSlug = (slug: string) => {
    const found = examinations.find((e) => e.slug === slug);
    if (found) {
      handleOpenExam(found, 'overview');
    }
  };

  const handleExploreRegion = (regionCode: string) => {
    setSelectedRegionCode(regionCode);
    setIncludeAllIndia(false);
    setActivePage('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const t = useMemo(() => getTranslations(language), [language]);

  return (
    <div className="min-h-screen bg-[#FFF8F4] text-[#241C19] transition-colors dark:bg-[#161211] dark:text-[#FAF1EC]">
      <TopNav
        activePage={activePage}
        onNavigate={(page) => {
          if (page === 'profile' && !user) {
            setAuthModalMode('login');
            return;
          }
          if (page === 'saved' && !user) {
            setAuthModalMode('login');
            return;
          }
          setActivePage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={user}
        onOpenAuth={(mode = 'login') => setAuthModalMode(mode)}
        t={t}
      />

      {globalBanner && (
        <div className="border-b border-emerald-300 bg-emerald-50 px-4 py-3 text-center text-xs font-medium text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <span>{globalBanner}</span>
          <button
            type="button"
            onClick={() => setGlobalBanner(null)}
            className="ml-3 cursor-pointer underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <main>
        {activePage === 'landing' && (
          <LandingPage
            user={user}
            regions={regions}
            examCount={examinations.length}
            language={language}
            theme={theme}
            onChangeLanguage={handleChangeLanguage}
            onToggleTheme={handleToggleTheme}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            onExploreRegion={handleExploreRegion}
            onGoDashboard={() => setActivePage('dashboard')}
            t={t}
          />
        )}

        {(activePage === 'dashboard' || activePage === 'saved') && (
          <DashboardView
            mode={activePage === 'saved' ? 'saved' : 'discover'}
            user={user}
            profile={profile}
            regions={regions}
            examinations={examinations}
            loading={catalogLoading || !authChecked}
            error={catalogError}
            savedExamIds={savedExamIds}
            progressMap={progressMap}
            selectedRegionCode={selectedRegionCode}
            includeAllIndia={includeAllIndia}
            language={language}
            theme={theme}
            onChangeRegion={setSelectedRegionCode}
            onToggleIncludeAllIndia={setIncludeAllIndia}
            onChangeLanguage={handleChangeLanguage}
            onToggleTheme={handleToggleTheme}
            onToggleSave={(id) => void handleToggleSave(id)}
            onOpenExam={handleOpenExam}
            onOpenProfile={() => setActivePage('profile')}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            t={t}
          />
        )}

        {activePage === 'onboarding' && user && profile && (
          <OnboardingWizard
            user={user}
            profile={profile}
            regions={regions}
            onSaveProfile={handleSaveProfile}
            onSkip={() => setActivePage('dashboard')}
          />
        )}

        {activePage === 'exam-detail' && selectedExam && (
          <ExamDetailView
            exam={selectedExam}
            initialTab={examInitialTab}
            user={user}
            profile={profile}
            isSaved={savedExamIds.has(selectedExam.id)}
            progress={progressMap.get(selectedExam.id) ?? null}
            onBack={() => setActivePage('dashboard')}
            onToggleSave={(id) => void handleToggleSave(id)}
            onSaveProgress={handleSaveProgress}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
          />
        )}

        {activePage === 'profile' && user && profile && (
          <ProfileSettingsView
            user={user}
            profile={profile}
            regions={regions}
            theme={theme}
            onSaveProfile={handleSaveProfile}
            onToggleTheme={handleToggleTheme}
            onSignOut={handleSignOut}
            onDeleteAccount={handleDeleteAccount}
          />
        )}

        {activePage === 'admin' && user?.role === 'admin' && (
          <AdminExamManager
            regions={regions}
            examinations={examinations}
            onRefreshCatalog={loadCatalog}
          />
        )}
      </main>

      {/* Floating Multilingual AI Examination Companion */}
      <AiAssistantWidget
        user={user}
        language={language}
        t={t}
        onSelectExamSlug={handleSelectExamSlug}
      />

      {/* Authentication Modal */}
      {authModalMode && (
        <AuthModal
          initialMode={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onLocalAuthSuccess={(token, authedUser, userProfile) =>
            void handleLocalAuthSuccess(token, authedUser, userProfile)
          }
          onFirebaseAuthSuccess={syncFirebaseUserToBackend}
        />
      )}
    </div>
  );
}
