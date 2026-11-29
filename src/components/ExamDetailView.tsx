import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileCheck2,
  Info,
  ListChecks,
  Loader2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { evaluateEligibility, getFeeSummary } from '../lib/eligibility.ts';
import type { AuthUser, ExamProgress, Examination, UserProfile } from '../types.ts';

interface ExamDetailViewProps {
  exam: Examination;
  initialTab: 'overview' | 'guide';
  user: AuthUser | null;
  profile: UserProfile | null;
  isSaved: boolean;
  progress: ExamProgress | null;
  onBack: () => void;
  onToggleSave: (examId: number) => void;
  onSaveProgress: (
    examId: number,
    payload: Omit<ExamProgress, 'id' | 'userId' | 'examId' | 'updatedAt'>
  ) => Promise<void>;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export function ExamDetailView({
  exam,
  initialTab,
  user,
  profile,
  isSaved,
  progress,
  onBack,
  onToggleSave,
  onSaveProgress,
  onOpenAuth,
}: ExamDetailViewProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'guide'>(initialTab);
  const steps = exam.applicationSteps?.length ? exam.applicationSteps : [];

  const [currentStep, setCurrentStep] = useState<number>(progress?.currentStep || 1);
  const [completedSteps, setCompletedSteps] = useState<number[]>(progress?.completedSteps || []);
  const [docChecklist, setDocChecklist] = useState<Record<string, boolean>>(
    progress?.documentChecklist || {}
  );
  const [savingStatus, setSavingStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, exam.id]);

  useEffect(() => {
    setCurrentStep(progress?.currentStep || 1);
    setCompletedSteps(progress?.completedSteps || []);
    setDocChecklist(progress?.documentChecklist || {});
  }, [exam.id, progress]);

  const evaluation = useMemo(() => evaluateEligibility(exam, profile), [exam, profile]);
  const feeSummary = useMemo(
    () => getFeeSummary(exam.applicationFee, profile),
    [exam.applicationFee, profile]
  );

  const persistProgress = async (
    nextStep: number,
    nextCompleted: number[],
    nextDocs: Record<string, boolean>
  ) => {
    if (!user) return;
    setSavingStatus('saving');
    const total = steps.length || 1;
    const status: 'not_started' | 'in_progress' | 'completed' =
      nextCompleted.length >= total
        ? 'completed'
        : nextCompleted.length > 0 || Object.values(nextDocs).some(Boolean)
          ? 'in_progress'
          : 'not_started';

    try {
      await onSaveProgress(exam.id, {
        currentStep: nextStep,
        completedSteps: nextCompleted,
        documentChecklist: nextDocs,
        status,
      });
      setSavingStatus('saved');
    } catch {
      setSavingStatus('error');
    }
  };

  const toggleStepCompletion = (stepNumber: number) => {
    const nextCompleted = completedSteps.includes(stepNumber)
      ? completedSteps.filter((n) => n !== stepNumber)
      : [...completedSteps, stepNumber].sort((a, b) => a - b);

    const nextStep =
      !completedSteps.includes(stepNumber) && stepNumber < steps.length
        ? stepNumber + 1
        : stepNumber;

    setCompletedSteps(nextCompleted);
    setCurrentStep(nextStep);
    void persistProgress(nextStep, nextCompleted, docChecklist);
  };

  const toggleDocument = (docLabel: string) => {
    const nextDocs = {
      ...docChecklist,
      [docLabel]: !docChecklist[docLabel],
    };
    setDocChecklist(nextDocs);
    void persistProgress(currentStep, completedSteps, nextDocs);
  };

  const docsReadyCount = exam.requiredDocuments.filter((d) => docChecklist[d]).length;
  const progressPercent = steps.length
    ? Math.round((completedSteps.length / steps.length) * 100)
    : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Breadcrumb Back Action */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-[#6E5E58] transition-colors hover:text-[#241C19] dark:text-[#B8A7A0] dark:hover:text-[#FAF1EC]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Examinations</span>
      </button>

      {/* Header Card */}
      <div className="mt-5 rounded-2xl border border-[#F4DDD0] bg-white p-6 sm:p-8 dark:border-[#302622] dark:bg-[#1E1816]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
              <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">
                {exam.regionName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{exam.examCategory}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Verified {exam.lastVerifiedDate}</span>
            </div>
            <h1 className="font-display mt-2 text-2xl font-semibold leading-tight text-[#241C19] sm:text-3xl dark:text-[#FAF1EC]">
              {exam.name}
            </h1>
            <p className="mt-1.5 text-sm text-[#6E5E58] dark:text-[#B8A7A0]">
              Conducted by {exam.conductingAuthority}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(exam.id)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#ECCAC0] bg-[#FFF8F4] px-4 py-2 text-xs font-semibold text-[#241C19] transition-colors hover:bg-[#FDEEE5] dark:border-[#3D312C] dark:bg-[#27201D] dark:text-[#FAF1EC]"
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="h-4 w-4 text-[#C85A40] dark:text-[#F08B71]" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" />
                  <span>Save Exam</span>
                </>
              )}
            </button>
            <a
              href={exam.officialWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D4654A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#BD5238] dark:bg-[#D4654A] dark:hover:bg-[#E3775C]"
            >
              <span>Official Website</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Segmented Tab Controls */}
        <div className="mt-6 flex items-center gap-2 border-t border-[#F4DDD0] pt-5 dark:border-[#302622]">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`cursor-pointer whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'overview'
                ? 'bg-[#241C19] text-white dark:bg-[#FAF1EC] dark:text-[#161211]'
                : 'bg-[#FEF2EA] text-[#5E4F49] hover:text-[#241C19] dark:bg-[#27201D] dark:text-[#C2B2AB] dark:hover:text-[#FAF1EC]'
            }`}
          >
            Overview &amp; Eligibility
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`cursor-pointer whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'guide'
                ? 'bg-[#241C19] text-white dark:bg-[#FAF1EC] dark:text-[#161211]'
                : 'bg-[#FEF2EA] text-[#5E4F49] hover:text-[#241C19] dark:bg-[#27201D] dark:text-[#C2B2AB] dark:hover:text-[#FAF1EC]'
            }`}
          >
            Step-by-Step Guide ({completedSteps.length}/{steps.length})
          </button>
        </div>
      </div>

      {/* TAB 1: OVERVIEW & ELIGIBILITY */}
      {activeTab === 'overview' && (
        <div className="mt-6 space-y-6">
          {/* Personalized Eligibility Assessment */}
          <section className="rounded-2xl border border-[#F4DDD0] bg-white p-6 dark:border-[#302622] dark:bg-[#1E1816]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {evaluation.status === 'eligible' && (
                  <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                )}
                {evaluation.status === 'potentially_eligible' && (
                  <AlertTriangle className="h-5 w-5 text-amber-700 dark:text-amber-400" />
                )}
                {evaluation.status === 'not_eligible' && (
                  <XCircle className="h-5 w-5 text-rose-700 dark:text-rose-400" />
                )}
                <h2 className="font-display text-xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                  {evaluation.status === 'eligible' && 'Likely Eligible — Verify Official Website'}
                  {evaluation.status === 'potentially_eligible' &&
                    'Potentially Eligible — Condition Check Needed'}
                  {evaluation.status === 'not_eligible' &&
                    'Not Eligible Yet Based on Current Profile'}
                </h2>
              </div>
              <span className="font-mono tabular-nums text-sm font-semibold text-[#C85A40] dark:text-[#F08B71]">
                Skill &amp; Interest Fit: {evaluation.skillFitPercent}%
              </span>
            </div>

            {evaluation.unmetRequirements.length > 0 && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-sm text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
                <p className="font-semibold">Unmet Eligibility Requirements:</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  {evaluation.unmetRequirements.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-4 grid gap-4 border-t border-[#F4DDD0] pt-4 sm:grid-cols-3 dark:border-[#302622]">
              <div>
                <p className="text-xs text-[#6E5E58] dark:text-[#B8A7A0]">Minimum Qualification</p>
                <p className="mt-1 text-sm font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                  {exam.minQualification}
                  {exam.allowedStreams.length > 0
                    ? ` (${exam.allowedStreams.join(', ')})`
                    : ' (Any Stream)'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6E5E58] dark:text-[#B8A7A0]">Age Limit</p>
                <p className="font-mono tabular-nums mt-1 text-sm font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                  {exam.minAge}–{exam.maxAge} yrs
                  {evaluation.relaxationApplied > 0 && (
                    <span className="text-[#C85A40] dark:text-[#F08B71]">
                      {' '}
                      (Up to {evaluation.effectiveMaxAge} yrs with {profile?.category} relaxation)
                    </span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6E5E58] dark:text-[#B8A7A0]">Domicile &amp; Gender</p>
                <p className="mt-1 text-sm font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                  {exam.domicileRequired ? `${exam.regionName} Domicile Rules` : 'Open Nationally'}{' '}
                  · {exam.genderRestriction === 'Any' ? 'All Genders' : exam.genderRestriction}
                </p>
              </div>
            </div>

            {evaluation.advisories.length > 0 && (
              <div className="mt-4 space-y-1.5 text-xs text-[#5E4F49] dark:text-[#C2B2AB]">
                {evaluation.advisories.map((adv, i) => (
                  <p key={i} className="flex items-start gap-1.5">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C85A40] dark:text-[#F08B71]" />
                    <span>{adv}</span>
                  </p>
                ))}
              </div>
            )}
          </section>

          {/* Description, Exam Pattern, Fee Exemption & Official Website Only */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="space-y-5 rounded-2xl border border-[#F4DDD0] bg-white p-6 lg:col-span-7 dark:border-[#302622] dark:bg-[#1E1816]">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                  About This Examination
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5E4F49] dark:text-[#C2B2AB]">
                  {exam.description}
                </p>
              </div>

              <div className="border-t border-[#F4DDD0] pt-4 dark:border-[#302622]">
                <h3 className="text-sm font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                  Selection Stages &amp; Exam Pattern
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5E4F49] dark:text-[#C2B2AB]">
                  {exam.examPattern}
                </p>
              </div>

              <div className="border-t border-[#F4DDD0] pt-4 dark:border-[#302622]">
                <h3 className="text-sm font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                  Eligibility Conditions
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5E4F49] dark:text-[#C2B2AB]">
                  {exam.eligibilityNotes}
                </p>
              </div>

              <div className="border-t border-[#F4DDD0] pt-4 dark:border-[#302622]">
                <h3 className="text-sm font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                  Category-Based Age Relaxations (Indicative)
                </h3>
                {Object.keys(exam.ageRelaxations || {}).length === 0 ? (
                  <p className="mt-1 text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                    No standard upper-age relaxation listed; verify on the official website.
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-[#5E4F49] dark:text-[#C2B2AB]">
                    {Object.entries(exam.ageRelaxations).map(([cat, yrs]) => (
                      <span key={cat}>
                        {cat}: +{yrs} yrs
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <aside className="space-y-5 rounded-2xl border border-[#F4DDD0] bg-[#FEF2EA]/75 p-6 lg:col-span-5 dark:border-[#302622] dark:bg-[#1B1614]">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                  Application Fee &amp; Exemption
                </h2>

                {/* Explicit Free vs Paid Callout */}
                <div
                  className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                    feeSummary.isFreeForAll || feeSummary.isFreeForUser
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                      : 'border-[#F0D3C4] bg-white text-[#241C19] dark:border-[#362B27] dark:bg-[#1E1816] dark:text-[#FAF1EC]'
                  }`}
                >
                  {feeSummary.isFreeForAll || feeSummary.isFreeForUser
                    ? `FREE — ${feeSummary.detailLabel}`
                    : `NOT FREE — ${feeSummary.detailLabel}`}
                </div>

                <dl className="mt-3 space-y-2.5 text-sm">
                  <div>
                    <dt className="text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                      General / Unreserved
                    </dt>
                    <dd className="font-medium text-[#241C19] dark:text-[#FAF1EC]">
                      {exam.applicationFee.general}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                      SC / ST / PwBD / Women (Exemption Rules)
                    </dt>
                    <dd className="font-medium text-[#241C19] dark:text-[#FAF1EC]">
                      {exam.applicationFee.scStPwbdWomen}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 text-xs leading-relaxed text-[#6E5E58] dark:text-[#B8A7A0]">
                  {exam.applicationFee.note}
                </p>
              </div>

              <div className="border-t border-[#F0D3C4] pt-4 dark:border-[#302622]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                    Official Website
                  </h3>
                  <span className="font-mono text-[11px] tabular-nums text-[#C85A40] dark:text-[#F08B71]">
                    {exam.lastVerifiedDate}
                  </span>
                </div>
                <div className="mt-3">
                  <a
                    href={exam.officialWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-between rounded-xl border border-[#ECCAC0] bg-white px-4 py-2.5 text-xs font-semibold text-[#241C19] transition-colors hover:border-[#D4654A] dark:border-[#3D312C] dark:bg-[#1E1816] dark:text-[#FAF1EC] dark:hover:border-[#F08B71]"
                  >
                    <span>Open Official Website</span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#C85A40] dark:text-[#F08B71]" />
                  </a>
                </div>
                <p className="mt-3 flex items-start gap-1.5 text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C85A40] dark:text-[#F08B71]" />
                  <span>
                    Source: {exam.dataSource}. Verified on {exam.lastVerifiedDate}. Always confirm
                    current application dates and vacancies directly on the official government
                    website.
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('guide')}
                className="w-full cursor-pointer rounded-xl bg-[#D4654A] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#BD5238] dark:bg-[#D4654A] dark:hover:bg-[#E3775C]"
              >
                Open Step-by-Step Application Guide
              </button>
            </aside>
          </div>
        </div>
      )}

      {/* TAB 2: STEP-BY-STEP APPLICATION GUIDANCE & DOCUMENT CHECKLIST */}
      {activeTab === 'guide' && (
        <div className="mt-6 space-y-6">
          {!user && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F0CFC0] bg-[#FEF2EA] px-5 py-4 text-sm text-[#7A3221] dark:border-[#4F2D23] dark:bg-[#2A1B17] dark:text-[#F7C9BC]">
              <span>
                Sign in to automatically save your completed application steps and document
                checklist to your account.
              </span>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="cursor-pointer whitespace-nowrap rounded-lg bg-[#D4654A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#BD5238]"
              >
                Sign In to Save Progress
              </button>
            </div>
          )}

          {/* Progress Header */}
          <div className="rounded-2xl border border-[#F4DDD0] bg-white p-6 dark:border-[#302622] dark:bg-[#1E1816]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                  Application Progress
                </h2>
                <p className="mt-0.5 text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                  Check off each step in the unified to-do list below while applying on the official
                  website. Progress saves automatically.
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                {savingStatus === 'saving' && (
                  <span className="inline-flex items-center gap-1 text-[#6E5E58] dark:text-[#B8A7A0]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </span>
                )}
                {savingStatus === 'saved' && (
                  <span className="font-medium text-emerald-700 dark:text-emerald-400">
                    Progress saved
                  </span>
                )}
                {savingStatus === 'error' && (
                  <span className="font-medium text-rose-700 dark:text-rose-400">
                    Could not sync — retry
                  </span>
                )}
                <span className="font-mono tabular-nums text-sm font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                  {progressPercent}% Complete
                </span>
              </div>
            </div>

            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#FDEEE5] dark:bg-[#302622]">
              <div
                className="h-full rounded-full bg-[#D4654A] transition-all duration-200 dark:bg-[#F08B71]"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Step-by-Step Application To-Do List inside ONE unified box */}
            <section className="rounded-2xl border border-[#F4DDD0] bg-white p-6 lg:col-span-7 dark:border-[#302622] dark:bg-[#1E1816]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display flex items-center gap-2 text-lg font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                  <ListChecks className="h-5 w-5 text-[#C85A40] dark:text-[#F08B71]" />
                  <span>Step-by-Step Application To-Do</span>
                </h3>
                <span className="font-mono tabular-nums text-xs font-semibold text-[#6E5E58] dark:text-[#B8A7A0]">
                  {completedSteps.length}/{steps.length} done
                </span>
              </div>
              <p className="mt-1 text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                Tick each step in sequence as you complete it on the official website.
              </p>

              <ul className="mt-4 divide-y divide-[#F4DDD0] border-t border-[#F4DDD0] dark:divide-[#302622] dark:border-[#302622]">
                {steps.map((step) => {
                  const isDone = completedSteps.includes(step.stepNumber);
                  const isCurrent = currentStep === step.stepNumber && !isDone;

                  return (
                    <li
                      key={step.stepNumber}
                      className={`py-3.5 transition-colors ${
                        isCurrent ? '-mx-2 rounded-lg bg-[#FFF4ED] px-2 dark:bg-[#261E1B]' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => toggleStepCompletion(step.stepNumber)}
                          aria-label={`Mark step ${step.stepNumber} as ${isDone ? 'incomplete' : 'complete'}`}
                          className="mt-0.5 shrink-0 cursor-pointer text-[#C85A40] dark:text-[#F08B71]"
                        >
                          {isDone ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                          ) : (
                            <Circle className="h-5 w-5 text-[#D8BFB3] hover:text-[#D4654A] dark:text-[#5E4D46]" />
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => toggleStepCompletion(step.stepNumber)}
                              className={`cursor-pointer text-left text-sm font-semibold ${
                                isDone
                                  ? 'text-[#8C7B75] line-through dark:text-[#8E7D76]'
                                  : 'text-[#241C19] dark:text-[#FAF1EC]'
                              }`}
                            >
                              0{step.stepNumber}. {step.title}
                            </button>
                            {isDone ? (
                              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                Completed
                              </span>
                            ) : isCurrent ? (
                              <span className="text-[11px] font-semibold text-[#C85A40] dark:text-[#F08B71]">
                                Next Step
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#5E4F49] dark:text-[#C2B2AB]">
                            {step.detail}
                          </p>
                          <p className="mt-1 text-[11px] text-[#7D6C66] dark:text-[#9F8E87]">
                            Tip: {step.tip}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Persistent Required Document Checklist (Single Unified Box) */}
            <aside className="rounded-2xl border border-[#F4DDD0] bg-[#FEF2EA]/75 p-6 lg:col-span-5 dark:border-[#302622] dark:bg-[#1B1614]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display flex items-center gap-2 text-lg font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                  <FileCheck2 className="h-5 w-5 text-[#C85A40] dark:text-[#F08B71]" />
                  <span>Document Checklist</span>
                </h3>
                <span className="font-mono tabular-nums text-xs font-semibold text-[#6E5E58] dark:text-[#B8A7A0]">
                  {docsReadyCount}/{exam.requiredDocuments.length} ready
                </span>
              </div>
              <p className="mt-1 text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                Tick each document once scanned and verified against size limits.
              </p>

              <ul className="mt-4 divide-y divide-[#F0D3C4] border-t border-[#F0D3C4] dark:divide-[#302622] dark:border-[#302622]">
                {exam.requiredDocuments.map((doc) => {
                  const checked = Boolean(docChecklist[doc]);
                  return (
                    <li key={doc}>
                      <label className="flex cursor-pointer items-start gap-3 py-3 text-xs leading-relaxed text-[#241C19] transition-colors hover:text-[#C85A40] dark:text-[#FAF1EC] dark:hover:text-[#F08B71]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDocument(doc)}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#D4654A]"
                        />
                        <span
                          className={
                            checked ? 'text-[#8C7B75] line-through dark:text-[#8E7D76]' : ''
                          }
                        >
                          {doc}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-6 border-t border-[#F0D3C4] pt-4 dark:border-[#302622]">
                <a
                  href={exam.officialWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4654A] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#BD5238] dark:bg-[#D4654A] dark:hover:bg-[#E3775C]"
                >
                  <span>Apply on Official Website</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
                <p className="mt-2.5 text-center text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                  GovPath AI never collects application fees, passwords, or Aadhaar numbers.
                </p>
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
