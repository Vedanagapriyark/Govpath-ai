import { ArrowRight, Globe, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { SUPPORTED_LANGUAGES, type TranslationStrings } from '../lib/i18n.ts';
import type { AuthUser, LanguageCode, RegionItem } from '../types.ts';

interface LandingPageProps {
  user: AuthUser | null;
  regions: RegionItem[];
  examCount: number;
  language: LanguageCode;
  theme: 'light' | 'dark';
  onChangeLanguage: (lang: LanguageCode) => void;
  onToggleTheme: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onExploreRegion: (regionCode: string) => void;
  onGoDashboard: () => void;
  t: TranslationStrings;
}

function ImageWithFallback({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#FDEEE5] to-[#F7D9C8] p-6 text-center text-sm text-[#6E5E58] dark:from-[#27201D] dark:to-[#1C1614] dark:text-[#B8A7A0] ${className ?? ''}`}
      >
        <span>{alt}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function LandingPage({
  user,
  regions,
  examCount,
  language,
  theme,
  onChangeLanguage,
  onToggleTheme,
  onOpenAuth,
  onExploreRegion,
  onGoDashboard,
  t,
}: LandingPageProps) {
  const states = regions.filter((r) => r.regionType === 'State');
  const uts = regions.filter((r) => r.regionType === 'Union Territory');

  return (
    <div className="min-h-screen bg-[#FFF8F4] text-[#241C19] dark:bg-[#161211] dark:text-[#FAF1EC]">
      {/* Minimalist Peach Utility Strip */}
      <div className="border-b border-[#F4DDD0] bg-[#FEF2EA]/75 dark:border-[#2E2420] dark:bg-[#1B1614]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs text-[#6E5E58] sm:px-6 lg:px-8 dark:text-[#B8A7A0]">
          <p className="truncate">
            All India Central Boards · 28 Indian States · 8 Union Territories
          </p>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">Language</span>
              <select
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                className="cursor-pointer rounded bg-transparent py-0.5 text-xs font-medium text-[#241C19] focus:outline-none dark:bg-[#1B1614] dark:text-[#FAF1EC]"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option
                    key={l.code}
                    value={l.code}
                    className="bg-white text-black dark:bg-[#1E1816] dark:text-white"
                  >
                    {l.nativeLabel} ({l.label})
                  </option>
                ))}
              </select>
            </label>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#241C19] transition-colors hover:text-[#C85A40] dark:text-[#FAF1EC] dark:hover:text-[#F08B71]"
            >
              {theme === 'light' ? (
                <Moon className="h-3.5 w-3.5" />
              ) : (
                <Sun className="h-3.5 w-3.5" />
              )}
              <span>{theme === 'light' ? 'Dark Theme' : 'Light Theme'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hero Split Section */}
      <section className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 lg:px-8 lg:pt-16">
        <div className="grid items-stretch gap-12 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-sm font-medium text-[#C85A40] dark:text-[#F08B71]">
                India Government Examination Guidance Platform
              </p>
              <h1
                className="font-display mt-4 font-semibold leading-[1.12] tracking-tight text-[#241C19] dark:text-[#FAF1EC]"
                style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)' }}
              >
                {t.heroTitle}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5E4F49] dark:text-[#C2B2AB]">
                {t.heroSubtitle}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              {user ? (
                <button
                  type="button"
                  onClick={onGoDashboard}
                  className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-[#D4654A] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#BD5238] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4654A] dark:bg-[#D4654A] dark:hover:bg-[#E3775C]"
                >
                  <span>{t.openDashboard}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-[#D4654A] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#BD5238] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4654A] dark:bg-[#D4654A] dark:hover:bg-[#E3775C]"
                >
                  <span>{t.createProfile}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={onGoDashboard}
                className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-[#ECCAC0] bg-white px-6 py-3.5 text-sm font-medium text-[#241C19] transition-colors hover:bg-[#FEF2EA] dark:border-[#3D312C] dark:bg-[#1E1816] dark:text-[#FAF1EC] dark:hover:bg-[#27201D]"
              >
                {t.browseExams}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-2xl border border-[#F4DDD0] bg-[#FDEEE5] dark:border-[#302622] dark:bg-[#1E1816]">
              <ImageWithFallback
                src="/src/assets/images/hero_govpath_campus_1795891666741.jpg"
                alt="Indian civic library study hall with candidates preparing for public service examinations"
                className="h-72 w-full object-cover sm:h-96 lg:h-full"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column quantitative proof strip */}
        <div className="mt-12 grid grid-cols-2 gap-6 border-y border-[#F4DDD0] py-7 dark:border-[#302622] lg:grid-cols-4">
          <div>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
              {regions.length || 37}
            </p>
            <p className="mt-1 text-sm text-[#6E5E58] dark:text-[#B8A7A0]">
              All India + 28 States &amp; 8 UTs
            </p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
              {examCount || 71}
            </p>
            <p className="mt-1 text-sm text-[#6E5E58] dark:text-[#B8A7A0]">
              Verified Central &amp; State Exams
            </p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
              13
            </p>
            <p className="mt-1 text-sm text-[#6E5E58] dark:text-[#B8A7A0]">
              Indian Languages Supported
            </p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
              Direct
            </p>
            <p className="mt-1 text-sm text-[#6E5E58] dark:text-[#B8A7A0]">
              Official .gov.in &amp; .nic.in Portals
            </p>
          </div>
        </div>
      </section>

      {/* Core Capabilities — Minimalist Editorial Layout */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[#241C19] dark:text-[#FAF1EC]">
            Minimal, clear, and built around real government recruitment workflows.
          </h2>
          <p className="mt-3 text-base text-[#5E4F49] dark:text-[#C2B2AB]">
            No clutter or scattered links. Match your exact academic profile against verified
            central, state, and UT examinations and apply straight through official websites.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-[#F4DDD0] bg-white dark:border-[#302622] dark:bg-[#1E1816] lg:col-span-7">
            <ImageWithFallback
              src="/src/assets/images/editorial_lutyens_colonnade_1795891667471.jpg"
              alt="Indian sandstone government architecture representing central and state recruitment boards"
              className="h-60 w-full object-cover"
            />
            <div className="p-6 sm:p-8">
              <p className="text-xs font-medium text-[#C85A40] dark:text-[#F08B71]">
                01. Nationwide Regional Coverage
              </p>
              <h3 className="font-display mt-2 text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                Central agencies and every State &amp; UT recruitment commission
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5E4F49] dark:text-[#C2B2AB]">
                Filter effortlessly across UPSC, SSC, IBPS, SBI, RBI, Indian Railways, ISRO, DRDO,
                BARC, CTET, UGC NET, and all 28 State Public Service Commissions, Police Boards,
                and 8 Union Territory administrations.
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#F4DDD0] bg-[#FEF2EA] p-6 sm:p-8 dark:border-[#302622] dark:bg-[#221B18] lg:col-span-5">
            <div>
              <p className="text-xs font-medium text-[#C85A40] dark:text-[#F08B71]">
                02. Transparent Eligibility &amp; Fee Clarity
              </p>
              <h3 className="font-display mt-2 text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                Know why you qualify—and whether fees are free
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5E4F49] dark:text-[#C2B2AB]">
                Checks your Class 10, 12, Diploma, UG/PG CGPA, date of birth, category-based age
                relaxations, and state domicile rules, while clearly surfacing free and fee-exempted
                examinations upfront.
              </p>
            </div>
            <div className="mt-8 border-t border-[#F0D3C4] pt-5 dark:border-[#362B27]">
              <p className="text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                Examinations you do not yet qualify for stay neatly collapsed with exact reasons so
                your workspace stays focused.
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#F4DDD0] bg-[#FEF2EA] p-6 sm:p-8 dark:border-[#302622] dark:bg-[#221B18] lg:col-span-5">
            <div>
              <p className="text-xs font-medium text-[#C85A40] dark:text-[#F08B71]">
                03. Multilingual AI Examination Companion
              </p>
              <h3 className="font-display mt-2 text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                Grounded answers in 13 Indian languages
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5E4F49] dark:text-[#C2B2AB]">
                Ask questions about SSC CGL vs CHSL, engineering graduate exams, state PSC
                domicile rules, or documents to prepare. The assistant reads your saved profile and
                our verified examination catalog to give grounded guidance.
              </p>
            </div>
            <div className="mt-8 border-t border-[#F0D3C4] pt-5 dark:border-[#362B27]">
              <p className="text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                English · हिन्दी · தமிழ் · తెలుగు · ಕನ್ನಡ · മലയാളം · বাংলা · मराठी · ગુજરાતી · ਪੰਜਾਬੀ · ଓଡ଼ିଆ · অসমীয়া · اردو
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#F4DDD0] bg-white dark:border-[#302622] dark:bg-[#1E1816] lg:col-span-7">
            <ImageWithFallback
              src="/src/assets/images/editorial_study_desk_1795891669363.jpg"
              alt="Organized civil services study desk with notebooks and reference materials"
              className="h-60 w-full object-cover"
            />
            <div className="p-6 sm:p-8">
              <p className="text-xs font-medium text-[#C85A40] dark:text-[#F08B71]">
                04. Unified To-Do Guides &amp; Document Checklists
              </p>
              <h3 className="font-display mt-2 text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                Step-by-step official website guidance saved to your account
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5E4F49] dark:text-[#C2B2AB]">
                Follow a clean, unified application checklist from One-Time Registration (OTR)
                through final confirmation PDF, tick off your required documents, and resume on any
                device.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Regional Explorer Preview */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#F4DDD0] pb-5 dark:border-[#302622]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
              Explore by State or Union Territory
            </h2>
            <p className="mt-1 text-sm text-[#6E5E58] dark:text-[#B8A7A0]">
              Select any region to view official state recruitment commissions and examinations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onExploreRegion('ALL_INDIA')}
            className="cursor-pointer whitespace-nowrap text-sm font-semibold text-[#C85A40] hover:underline dark:text-[#F08B71]"
          >
            View All India Central Exams →
          </button>
        </div>

        <div className="mt-6">
          <p className="text-xs font-semibold text-[#6E5E58] dark:text-[#B8A7A0]">
            28 Indian States
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {states.map((r) => (
              <button
                key={r.code}
                type="button"
                onClick={() => onExploreRegion(r.code)}
                className="cursor-pointer rounded-lg border border-[#F4DDD0] bg-white px-3 py-1.5 text-xs font-medium text-[#241C19] transition-colors hover:border-[#D4654A] hover:text-[#C85A40] dark:border-[#362B27] dark:bg-[#1E1816] dark:text-[#FAF1EC] dark:hover:border-[#F08B71] dark:hover:text-[#F08B71]"
              >
                {r.name}
              </button>
            ))}
          </div>

          <p className="mt-6 text-xs font-semibold text-[#6E5E58] dark:text-[#B8A7A0]">
            8 Union Territories
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {uts.map((r) => (
              <button
                key={r.code}
                type="button"
                onClick={() => onExploreRegion(r.code)}
                className="cursor-pointer rounded-lg border border-[#F4DDD0] bg-white px-3 py-1.5 text-xs font-medium text-[#241C19] transition-colors hover:border-[#D4654A] hover:text-[#C85A40] dark:border-[#362B27] dark:bg-[#1E1816] dark:text-[#FAF1EC] dark:hover:border-[#F08B71] dark:hover:text-[#F08B71]"
              >
                {r.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Minimalist Editorial Footer */}
      <footer className="mt-12 border-t border-[#F4DDD0] bg-[#FEF2EA]/60 dark:border-[#302622] dark:bg-[#1A1513]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-8 text-xs text-[#6E5E58] sm:flex-row sm:items-center sm:px-6 lg:px-8 dark:text-[#B8A7A0]">
          <div>
            <span className="font-display text-sm font-semibold text-[#241C19] dark:text-[#FAF1EC]">
              GovPath AI
            </span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>
              Independent examination guidance platform. Always verify final deadlines on official
              government websites.
            </span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onGoDashboard}
              className="cursor-pointer hover:text-[#241C19] dark:hover:text-[#FAF1EC]"
            >
              Examinations
            </button>
            {!user && (
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="cursor-pointer hover:text-[#241C19] dark:hover:text-[#FAF1EC]"
              >
                Create Account
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
