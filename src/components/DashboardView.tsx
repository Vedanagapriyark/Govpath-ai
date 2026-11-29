import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Globe,
  MapPin,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  calculateAgeFromDob,
  evaluateEligibility,
  getFeeSummary,
  type EligibilityResult,
} from '../lib/eligibility.ts';
import { SUPPORTED_LANGUAGES, type TranslationStrings } from '../lib/i18n.ts';
import type {
  AuthUser,
  ExamProgress,
  Examination,
  LanguageCode,
  RegionItem,
  UserProfile,
} from '../types.ts';

interface DashboardViewProps {
  mode: 'discover' | 'saved';
  user: AuthUser | null;
  profile: UserProfile | null;
  regions: RegionItem[];
  examinations: Examination[];
  loading: boolean;
  error: string | null;
  savedExamIds: Set<number>;
  progressMap: Map<number, ExamProgress>;
  selectedRegionCode: string;
  includeAllIndia: boolean;
  language: LanguageCode;
  theme: 'light' | 'dark';
  onChangeRegion: (regionCode: string) => void;
  onToggleIncludeAllIndia: (val: boolean) => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onToggleTheme: () => void;
  onToggleSave: (examId: number) => void;
  onOpenExam: (exam: Examination, initialTab?: 'overview' | 'guide') => void;
  onOpenProfile: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  t: TranslationStrings;
}

interface EvaluatedExam {
  exam: Examination;
  evaluation: EligibilityResult;
}

function formatVerifiedMonth(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export function DashboardView({
  mode,
  user,
  profile,
  regions,
  examinations,
  loading,
  error,
  savedExamIds,
  progressMap,
  selectedRegionCode,
  includeAllIndia,
  language,
  theme,
  onChangeRegion,
  onToggleIncludeAllIndia,
  onChangeLanguage,
  onToggleTheme,
  onToggleSave,
  onOpenExam,
  onOpenProfile,
  onOpenAuth,
  t,
}: DashboardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [onlyInProgress, setOnlyInProgress] = useState(false);
  const [showIneligible, setShowIneligible] = useState(false);

  const states = useMemo(() => regions.filter((r) => r.regionType === 'State'), [regions]);
  const unionTerritories = useMemo(
    () => regions.filter((r) => r.regionType === 'Union Territory'),
    [regions]
  );

  const userStateRegion = useMemo(() => {
    if (!profile?.stateUt) return null;
    return regions.find((r) => r.name.toLowerCase() === profile.stateUt.toLowerCase()) ?? null;
  }, [regions, profile?.stateUt]);

  const categories = useMemo(() => {
    const set = new Set(examinations.map((e) => e.examCategory));
    return ['ALL', ...Array.from(set).sort()];
  }, [examinations]);

  const evaluatedAndFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return examinations
      .filter((exam) => {
        if (mode === 'saved' && !savedExamIds.has(exam.id)) return false;

        if (onlyInProgress) {
          const prog = progressMap.get(exam.id);
          if (!prog || prog.status === 'not_started') return false;
        }

        if (selectedRegionCode !== 'ALL') {
          const regionRow = regions.find((r) => r.code === selectedRegionCode);
          const matchesExact = regionRow ? exam.regionId === regionRow.id : false;
          const matchesCentral = includeAllIndia && exam.regionName === 'All India';
          if (!matchesExact && !matchesCentral) return false;
        }

        if (selectedCategory !== 'ALL' && exam.examCategory !== selectedCategory) {
          return false;
        }

        if (q.length > 0) {
          const haystack =
            `${exam.name} ${exam.shortName} ${exam.conductingAuthority} ${exam.regionName} ${exam.examCategory} ${exam.minQualification} ${exam.description}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }

        return true;
      })
      .map<EvaluatedExam>((exam) => ({
        exam,
        evaluation: evaluateEligibility(exam, profile),
      }))
      .sort((a, b) => {
        const order = { eligible: 0, potentially_eligible: 1, not_eligible: 2 };
        if (order[a.evaluation.status] !== order[b.evaluation.status]) {
          return order[a.evaluation.status] - order[b.evaluation.status];
        }
        return b.evaluation.skillFitPercent - a.evaluation.skillFitPercent;
      });
  }, [
    examinations,
    mode,
    savedExamIds,
    onlyInProgress,
    progressMap,
    selectedRegionCode,
    includeAllIndia,
    regions,
    selectedCategory,
    searchQuery,
    profile,
  ]);

  const eligibleList = useMemo(
    () => evaluatedAndFiltered.filter((item) => item.evaluation.status !== 'not_eligible'),
    [evaluatedAndFiltered]
  );

  const ineligibleList = useMemo(
    () => evaluatedAndFiltered.filter((item) => item.evaluation.status === 'not_eligible'),
    [evaluatedAndFiltered]
  );

  const inProgressCount = useMemo(() => {
    let count = 0;
    progressMap.forEach((p) => {
      if (p.status === 'in_progress' || p.status === 'completed') count += 1;
    });
    return count;
  }, [progressMap]);

  const activeRegionObj = useMemo(
    () => regions.find((r) => r.code === selectedRegionCode) ?? null,
    [regions, selectedRegionCode]
  );

  const userAge = calculateAgeFromDob(profile?.dateOfBirth);

  const renderExamRow = ({ exam, evaluation }: EvaluatedExam, isIneligibleRow = false) => {
    const isSaved = savedExamIds.has(exam.id);
    const prog = progressMap.get(exam.id);
    const completedStepsCount = prog?.completedSteps?.length ?? 0;
    const totalStepsCount = exam.applicationSteps?.length || 6;
    const feeSummary = getFeeSummary(exam.applicationFee, profile);

    return (
      <div
        key={exam.id}
        role="button"
        tabIndex={0}
        onClick={() => onOpenExam(exam, 'overview')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenExam(exam, 'overview');
          }
        }}
        className={`group grid cursor-pointer grid-cols-1 items-center gap-2.5 px-4 py-3 text-left transition-colors sm:px-5 lg:grid-cols-12 lg:gap-4 ${
          isIneligibleRow
            ? 'hover:bg-[#FDEEE5]/70 dark:hover:bg-[#241D1A]'
            : 'hover:bg-[#FFF4ED] dark:hover:bg-[#251E1B]'
        }`}
      >
        {/* Col 1: Exam Name & Region */}
        <div className="min-w-0 lg:col-span-4">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-[#241C19] transition-colors group-hover:text-[#C85A40] dark:text-[#FAF1EC] dark:group-hover:text-[#F08B71]">
              {exam.shortName}
            </span>
            <span className="hidden truncate text-xs text-[#6E5E58] sm:inline dark:text-[#B8A7A0]">
              — {exam.name}
            </span>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#6E5E58] dark:text-[#B8A7A0]">
            <span className="font-medium text-[#4D3F3A] dark:text-[#DDD0C9]">{exam.regionName}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{exam.examCategory}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#83726B] dark:text-[#9E8D86]">
              Verified {formatVerifiedMonth(exam.lastVerifiedDate)}
            </span>
          </div>
          {isIneligibleRow && evaluation.unmetRequirements[0] && (
            <p className="mt-1 truncate text-[11px] font-medium text-rose-800 dark:text-rose-300">
              {evaluation.unmetRequirements[0]}
            </p>
          )}
        </div>

        {/* Col 2: Min Qualification & Age Limit */}
        <div className="flex items-center gap-2 text-xs text-[#4D3F3A] lg:col-span-2 lg:flex-col lg:items-start lg:gap-0.5 dark:text-[#D5C6BF]">
          <span className="font-medium text-[#241C19] dark:text-[#FAF1EC]">
            {exam.minQualification}
          </span>
          <span className="font-mono text-[11px] tabular-nums text-[#6E5E58] dark:text-[#B8A7A0]">
            Age {exam.minAge}–{evaluation.effectiveMaxAge}y
            {evaluation.relaxationApplied > 0 ? ` (+${evaluation.relaxationApplied}y)` : ''}
          </span>
        </div>

        {/* Col 3: Fee Status (Explicitly states Free / Exempted vs Paid) */}
        <div className="min-w-0 text-xs lg:col-span-2">
          <span
            className={`block truncate font-semibold ${
              feeSummary.isFreeForAll || feeSummary.isFreeForUser
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-[#241C19] dark:text-[#FAF1EC]'
            }`}
            title={feeSummary.detailLabel}
          >
            {feeSummary.shortLabel}
          </span>
          <span className="hidden truncate text-[11px] text-[#6E5E58] lg:block dark:text-[#B8A7A0]">
            {feeSummary.isFreeForAll || feeSummary.isFreeForUser
              ? 'Fee Exempted (Free)'
              : 'Verify category fee'}
          </span>
        </div>

        {/* Col 4: Eligibility Indicator + Skill Fit */}
        <div className="flex items-center justify-between gap-2 text-xs lg:col-span-2 lg:flex-col lg:items-start lg:gap-0.5">
          <div className="flex items-center gap-1.5 font-semibold">
            {evaluation.status === 'eligible' && (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                <span className="text-emerald-800 dark:text-emerald-300">{t.statusEligible}</span>
              </>
            )}
            {evaluation.status === 'potentially_eligible' && (
              <>
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
                <span className="text-amber-800 dark:text-amber-300">
                  {t.statusPotentiallyEligible}
                </span>
              </>
            )}
            {evaluation.status === 'not_eligible' && (
              <>
                <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-700 dark:text-rose-400" />
                <span className="text-rose-800 dark:text-rose-300">{t.statusNotEligible}</span>
              </>
            )}
          </div>
          <span className="font-mono text-[11px] tabular-nums text-[#6E5E58] dark:text-[#B8A7A0]">
            Fit {evaluation.skillFitPercent}%
            {completedStepsCount > 0 ? ` · ${completedStepsCount}/${totalStepsCount} steps` : ''}
          </span>
        </div>

        {/* Col 5: Compact Actions */}
        <div className="flex items-center justify-end gap-2 lg:col-span-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(exam.id);
            }}
            aria-label={isSaved ? 'Remove from saved examinations' : 'Save examination'}
            title={isSaved ? t.savedExam : t.saveExam}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#F4DDD0] bg-[#FFF8F4] text-[#6E5E58] transition-colors hover:border-[#D4654A] hover:text-[#C85A40] dark:border-[#362B27] dark:bg-[#161211] dark:text-[#B8A7A0] dark:hover:text-[#F08B71]"
          >
            {isSaved ? (
              <BookmarkCheck className="h-4 w-4 text-[#C85A40] dark:text-[#F08B71]" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenExam(exam, 'guide');
            }}
            className="cursor-pointer whitespace-nowrap rounded-lg bg-[#D4654A] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#BD5238] dark:bg-[#D4654A] dark:hover:bg-[#E3775C]"
          >
            {completedStepsCount > 0 ? 'Continue' : 'Guide'}
          </button>

          <ChevronRight
            className="h-4 w-4 shrink-0 text-[#9B8880] transition-transform group-hover:translate-x-0.5 group-hover:text-[#C85A40] dark:text-[#86756E] dark:group-hover:text-[#F08B71]"
            aria-hidden="true"
          />
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Workspace Toolbar & Personalized Welcome */}
      <div className="flex flex-col justify-between gap-5 border-b border-[#F4DDD0] pb-6 lg:flex-row lg:items-end dark:border-[#302622]">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#241C19] dark:text-[#FAF1EC]">
            {mode === 'saved'
              ? 'Saved Examinations'
              : user
                ? `Welcome back, ${user.name}`
                : 'Discover Government Examinations Across India'}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#6E5E58] dark:text-[#B8A7A0]">
            {user && profile ? (
              <>
                <span>{profile.educationLevel || 'Education not set'}</span>
                {profile.degreeStream && profile.degreeStream !== 'Any Stream' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{profile.degreeStream}</span>
                  </>
                )}
                {userAge !== null && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Age {userAge}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{profile.category || 'General'}</span>
                {profile.stateUt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{profile.stateUt}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="cursor-pointer font-medium text-[#C85A40] hover:underline dark:text-[#F08B71]"
                >
                  Edit Profile
                </button>
              </>
            ) : (
              <span>
                Sign in to save your qualifications, check exact age relaxations &amp; fee exemptions,
                and track step-by-step applications.{' '}
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="cursor-pointer font-semibold text-[#C85A40] hover:underline dark:text-[#F08B71]"
                >
                  Create free profile
                </button>
              </span>
            )}
          </div>
        </div>

        {/* Language & Theme Workspace Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 rounded-xl border border-[#F4DDD0] bg-white px-3 py-2 text-xs dark:border-[#362B27] dark:bg-[#1E1816]">
            <Globe className="h-4 w-4 text-[#6E5E58] dark:text-[#B8A7A0]" />
            <span className="sr-only">Select Language</span>
            <select
              value={language}
              onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
              className="cursor-pointer bg-transparent font-medium text-[#241C19] focus:outline-none dark:bg-[#1E1816] dark:text-[#FAF1EC]"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option
                  key={l.code}
                  value={l.code}
                  className="bg-white text-black dark:bg-[#1E1816] dark:text-white"
                >
                  {l.nativeLabel} — {l.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#F4DDD0] bg-white px-3.5 py-2 text-xs font-medium text-[#241C19] transition-colors hover:bg-[#FEF2EA] dark:border-[#362B27] dark:bg-[#1E1816] dark:text-[#FAF1EC] dark:hover:bg-[#27201D]"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
          </button>
        </div>
      </div>

      {/* 4-Column Tabular Summary Metrics */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#F4DDD0] bg-white p-4 dark:border-[#302622] dark:bg-[#1E1816]">
          <p className="text-xs text-[#6E5E58] dark:text-[#B8A7A0]">Eligible / Check Conditions</p>
          <p className="font-mono tabular-nums mt-1 text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
            {eligibleList.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#F4DDD0] bg-white p-4 dark:border-[#302622] dark:bg-[#1E1816]">
          <p className="text-xs text-[#6E5E58] dark:text-[#B8A7A0]">Not Eligible Yet</p>
          <p className="font-mono tabular-nums mt-1 text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
            {ineligibleList.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#F4DDD0] bg-white p-4 dark:border-[#302622] dark:bg-[#1E1816]">
          <p className="text-xs text-[#6E5E58] dark:text-[#B8A7A0]">Saved Exams</p>
          <p className="font-mono tabular-nums mt-1 text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
            {savedExamIds.size}
          </p>
        </div>
        <div className="rounded-xl border border-[#F4DDD0] bg-white p-4 dark:border-[#302622] dark:bg-[#1E1816]">
          <p className="text-xs text-[#6E5E58] dark:text-[#B8A7A0]">Active Guides</p>
          <p className="font-mono tabular-nums mt-1 text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
            {inProgressCount}
          </p>
        </div>
      </div>

      {/* Region, Search & Category Filter Controls */}
      <section className="mt-6 rounded-2xl border border-[#F4DDD0] bg-[#FEF2EA]/75 p-4 sm:p-5 dark:border-[#302622] dark:bg-[#1B1614]">
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Search Input */}
          <div className="relative lg:col-span-5">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5E58] dark:text-[#B8A7A0]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-xl border border-[#ECCAC0] bg-white py-2.5 pl-10 pr-4 text-sm text-[#241C19] placeholder-[#94837C] focus:border-[#D4654A] focus:outline-none dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
          </div>

          {/* Complete 37-Region Dropdown */}
          <div className="lg:col-span-4">
            <div className="relative">
              <MapPin
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C85A40] dark:text-[#F08B71]"
                aria-hidden="true"
              />
              <select
                aria-label="Filter by Indian State or Union Territory"
                value={selectedRegionCode}
                onChange={(e) => onChangeRegion(e.target.value)}
                className="w-full cursor-pointer rounded-xl border border-[#ECCAC0] bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-[#241C19] focus:border-[#D4654A] focus:outline-none dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              >
                <option value="ALL">{t.allRegions}</option>
                <option value="ALL_INDIA">
                  {t.allIndia} ({regions.find((r) => r.code === 'ALL_INDIA')?.examCount ?? 0})
                </option>
                <optgroup label="28 Indian States">
                  {states.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.name} ({r.examCount})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="8 Union Territories">
                  {unionTerritories.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.name} ({r.examCount})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>

          {/* Quick Region Shortcuts */}
          <div className="flex flex-wrap items-center gap-2 lg:col-span-3 lg:justify-end">
            <button
              type="button"
              onClick={() => onChangeRegion('ALL_INDIA')}
              className={`cursor-pointer whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                selectedRegionCode === 'ALL_INDIA'
                  ? 'border-[#D4654A] bg-[#D4654A] text-white dark:border-[#F08B71] dark:bg-[#D4654A]'
                  : 'border-[#ECCAC0] bg-white text-[#241C19] hover:bg-[#FFF8F4] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]'
              }`}
            >
              All India
            </button>
            {userStateRegion && (
              <button
                type="button"
                onClick={() => onChangeRegion(userStateRegion.code)}
                className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                  selectedRegionCode === userStateRegion.code
                    ? 'border-[#D4654A] bg-[#D4654A] text-white dark:border-[#F08B71] dark:bg-[#D4654A]'
                    : 'border-[#ECCAC0] bg-white text-[#241C19] hover:bg-[#FFF8F4] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]'
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>{userStateRegion.name}</span>
              </button>
            )}
          </div>
        </div>

        {/* Active Region PSC Info & Include Central Toggle */}
        {activeRegionObj && activeRegionObj.regionType !== 'All India' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F4DDD0] pt-3.5 text-xs dark:border-[#302622]">
            <div className="text-[#5E4F49] dark:text-[#C2B2AB]">
              <span className="font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                {activeRegionObj.name} ({activeRegionObj.regionType}):
              </span>{' '}
              {activeRegionObj.pscName}{' '}
              <a
                href={activeRegionObj.pscUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-medium text-[#C85A40] hover:underline dark:text-[#F08B71]"
              >
                Official Website
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#241C19] dark:text-[#FAF1EC]">
              <input
                type="checkbox"
                checked={includeAllIndia}
                onChange={(e) => onToggleIncludeAllIndia(e.target.checked)}
                className="h-4 w-4 rounded accent-[#D4654A]"
              />
              <span>{t.includeCentralExams}</span>
            </label>
          </div>
        )}

        {/* Interactive Category Filter Buttons */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F4DDD0] pt-3.5 dark:border-[#302622]">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6E5E58] dark:text-[#B8A7A0]">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Category:
          </span>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#241C19] text-white dark:bg-[#FAF1EC] dark:text-[#161211]'
                  : 'bg-white text-[#5E4F49] hover:bg-[#F9E3D7] dark:bg-[#27201D] dark:text-[#C2B2AB] dark:hover:bg-[#342A26]'
              }`}
            >
              {cat === 'ALL' ? 'All Categories' : cat}
            </button>
          ))}

          {user && (
            <button
              type="button"
              onClick={() => setOnlyInProgress((prev) => !prev)}
              className={`ml-auto cursor-pointer whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                onlyInProgress
                  ? 'border-[#D4654A] bg-[#D4654A] text-white'
                  : 'border-[#ECCAC0] bg-white text-[#5E4F49] hover:text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#C2B2AB]'
              }`}
            >
              In-Progress Guides ({inProgressCount})
            </button>
          )}
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div className="mt-6 rounded-2xl border border-red-300 bg-red-50 p-5 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
          {error}
        </div>
      )}

      {/* Loading Skeletons */}
      {loading ? (
        <div className="mt-8 overflow-hidden rounded-2xl border border-[#F4DDD0] bg-white dark:border-[#302622] dark:bg-[#1E1816]">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-14 animate-pulse border-b border-[#F4DDD0] bg-[#FEF2EA]/40 last:border-b-0 dark:border-[#302622] dark:bg-[#1E1816]"
            />
          ))}
        </div>
      ) : (
        <>
          {/* Section 1: Eligible & Potentially Eligible Examinations (Compact Single-Line Rows) */}
          <section className="mt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                {t.eligibleHeading}{' '}
                <span className="font-mono tabular-nums text-lg text-[#C85A40] dark:text-[#F08B71]">
                  ({eligibleList.length})
                </span>
              </h2>
              <p className="text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                Click any row for complete eligibility, fee status &amp; official website
              </p>
            </div>

            {eligibleList.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-[#F4DDD0] bg-white p-8 text-center dark:border-[#302622] dark:bg-[#1E1816]">
                <p className="font-display text-lg font-medium text-[#241C19] dark:text-[#FAF1EC]">
                  {mode === 'saved'
                    ? 'No saved examinations match your current filters.'
                    : 'No immediately eligible examinations match this filter.'}
                </p>
                <p className="mt-1.5 text-sm text-[#6E5E58] dark:text-[#B8A7A0]">
                  {ineligibleList.length > 0
                    ? `There are ${ineligibleList.length} examinations in the "Not Eligible Yet" section below that you can inspect.`
                    : 'Try clearing your search, switching region, or enabling "Also include All India central exams".'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('ALL');
                    setOnlyInProgress(false);
                    onChangeRegion('ALL');
                  }}
                  className="mt-4 cursor-pointer rounded-xl bg-[#D4654A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#BD5238]"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="mt-4 overflow-hidden rounded-2xl border border-[#F4DDD0] bg-white dark:border-[#302622] dark:bg-[#1E1816]">
                {/* Desktop Column Headers */}
                <div className="hidden grid-cols-12 gap-4 border-b border-[#F4DDD0] bg-[#FEF4EE] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#6E5E58] lg:grid dark:border-[#302622] dark:bg-[#191412] dark:text-[#B8A7A0]">
                  <div className="col-span-4">Examination &amp; Region</div>
                  <div className="col-span-2">Qualification &amp; Age</div>
                  <div className="col-span-2">Fee / Exemption</div>
                  <div className="col-span-2">Eligibility &amp; Fit</div>
                  <div className="col-span-2 text-right">Actions</div>
                </div>

                {/* Single-line Exam Rows */}
                <div className="divide-y divide-[#F6E4DA] dark:divide-[#2D2420]">
                  {eligibleList.map((item) => renderExamRow(item, false))}
                </div>
              </div>
            )}
          </section>

          {/* Minimized & Collapsible "Not Eligible Yet" Section */}
          {ineligibleList.length > 0 && (
            <section
              className="mt-10 overflow-hidden rounded-2xl border border-[#F4DDD0] bg-[#FEF2EA]/65 dark:border-[#302622] dark:bg-[#1A1513]"
              aria-label="Not Eligible Yet Examinations"
            >
              <button
                type="button"
                onClick={() => setShowIneligible((prev) => !prev)}
                aria-expanded={showIneligible}
                className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#FDE9DD]/80 sm:px-6 dark:hover:bg-[#241D1A]"
              >
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                    {t.notEligibleHeading}{' '}
                    <span className="font-mono tabular-nums text-base text-[#6E5E58] dark:text-[#B8A7A0]">
                      ({ineligibleList.length})
                    </span>
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                    Examinations with unmet qualification, stream, or age criteria — expand to
                    inspect why and click any row for full details.
                  </p>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#ECCAC0] bg-white px-3.5 py-2 text-xs font-semibold text-[#241C19] dark:border-[#3D312C] dark:bg-[#1E1816] dark:text-[#FAF1EC]">
                  <span>{showIneligible ? t.hideExaminations : t.viewExaminations}</span>
                  {showIneligible ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </span>
              </button>

              {/* Lazy Render: Rows are ONLY mounted when showIneligible === true */}
              {showIneligible && (
                <div className="border-t border-[#F4DDD0] bg-[#FFF8F4]/70 dark:border-[#302622] dark:bg-[#1A1513]">
                  <div className="hidden grid-cols-12 gap-4 border-b border-[#F4DDD0] bg-[#FCECE2]/70 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#6E5E58] lg:grid dark:border-[#302622] dark:bg-[#161211] dark:text-[#B8A7A0]">
                    <div className="col-span-4">Examination &amp; Unmet Reason</div>
                    <div className="col-span-2">Qualification &amp; Age</div>
                    <div className="col-span-2">Fee / Exemption</div>
                    <div className="col-span-2">Status &amp; Fit</div>
                    <div className="col-span-2 text-right">Actions</div>
                  </div>
                  <div className="divide-y divide-[#F4DDD0] dark:divide-[#2D2420]">
                    {ineligibleList.map((item) => renderExamRow(item, true))}
                  </div>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
