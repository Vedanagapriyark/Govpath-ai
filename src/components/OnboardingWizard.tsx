import { AlertCircle, ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { SUPPORTED_LANGUAGES } from '../lib/i18n.ts';
import {
  CATEGORIES,
  COMMON_INTERESTS,
  DIPLOMA_STREAMS,
  GENDERS,
  HIGHER_EDUCATION_OPTIONS,
  PG_DEGREES,
  UG_DEGREES,
  type AuthUser,
  type LanguageCode,
  type RegionItem,
  type UserProfile,
} from '../types.ts';
import { SkillsDropdownInput } from './SkillsDropdownInput.tsx';

interface OnboardingWizardProps {
  user: AuthUser;
  profile: UserProfile;
  regions: RegionItem[];
  onSaveProfile: (patch: Partial<UserProfile> & { name?: string }) => Promise<void>;
  onSkip: () => void;
}

export function OnboardingWizard({
  user,
  profile,
  regions,
  onSaveProfile,
}: OnboardingWizardProps) {
  const [step, setStep] = useState(1);

  // Step 1: Compulsory Personal & Regional Details
  const [name, setName] = useState(user.name || '');
  const [dateOfBirth, setDateOfBirth] = useState(profile.dateOfBirth || '');
  const [gender, setGender] = useState(
    profile.onboardingCompleted && profile.gender ? profile.gender : ''
  );
  const [stateUt, setStateUt] = useState(profile.stateUt || '');
  const [category, setCategory] = useState(
    profile.onboardingCompleted && profile.category ? profile.category : ''
  );
  const [nationality, setNationality] = useState(profile.nationality || 'Indian');

  // Step 2: Detailed Educational Qualifications
  const [tenthPercentage, setTenthPercentage] = useState(
    profile.tenthPercentage !== null && profile.tenthPercentage !== undefined
      ? String(profile.tenthPercentage)
      : ''
  );
  const [twelfthNotApplicable, setTwelfthNotApplicable] = useState(
    profile.onboardingCompleted &&
      (profile.twelfthPercentage === null || profile.twelfthPercentage === undefined) &&
      Boolean(profile.hasDiploma)
  );
  const [twelfthPercentage, setTwelfthPercentage] = useState(
    profile.twelfthPercentage !== null && profile.twelfthPercentage !== undefined
      ? String(profile.twelfthPercentage)
      : ''
  );
  const [hasDiploma, setHasDiploma] = useState<boolean>(Boolean(profile.hasDiploma));
  const [diplomaStream, setDiplomaStream] = useState(profile.diplomaStream || '');
  const [diplomaPercentage, setDiplomaPercentage] = useState(
    profile.diplomaPercentage !== null && profile.diplomaPercentage !== undefined
      ? String(profile.diplomaPercentage)
      : ''
  );
  const [higherEducationType, setHigherEducationType] = useState<'Nil' | 'UG' | 'PG'>(
    profile.higherEducationType === 'Nil' ||
      profile.higherEducationType === 'UG' ||
      profile.higherEducationType === 'PG'
      ? profile.higherEducationType
      : 'UG'
  );
  const [ugDegree, setUgDegree] = useState(profile.ugDegree || '');
  const [ugCgpa, setUgCgpa] = useState(
    profile.ugCgpa !== null && profile.ugCgpa !== undefined ? String(profile.ugCgpa) : ''
  );
  const [pgDegree, setPgDegree] = useState(profile.pgDegree || '');
  const [pgCgpa, setPgCgpa] = useState(
    profile.pgCgpa !== null && profile.pgCgpa !== undefined ? String(profile.pgCgpa) : ''
  );

  // Step 3: Compulsory Skills Dropdown, Interests & Language
  const [skills, setSkills] = useState<string[]>(profile.skills || []);
  const [interests, setInterests] = useState<string[]>(profile.interests || []);
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(
    profile.preferredLanguage || 'en'
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const statesAndUts = regions.filter((r) => r.regionType !== 'All India');

  const toggleItem = (list: string[], setList: (v: string[]) => void, value: string) => {
    setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  };

  const parsePercent = (raw: string): number | null => {
    if (!raw.trim()) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  };

  const validateStep1 = (): boolean => {
    if (name.trim().length < 2) {
      setError('Full Name is compulsory (at least 2 characters).');
      return false;
    }
    if (!dateOfBirth) {
      setError('Date of Birth is compulsory so we can accurately calculate exam age limits.');
      return false;
    }
    if (!gender) {
      setError('Please select your Gender in Personal & Regional Details.');
      return false;
    }
    if (!stateUt) {
      setError('Please select your State or Union Territory.');
      return false;
    }
    if (!category) {
      setError('Please select your Reservation Category.');
      return false;
    }
    if (!nationality) {
      setError('Please select your Nationality.');
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    const p10 = parsePercent(tenthPercentage);
    if (p10 === null || p10 < 0 || p10 > 100) {
      setError('Please enter your Class 10 percentage (between 0 and 100).');
      return false;
    }
    if (!twelfthNotApplicable) {
      const p12 = parsePercent(twelfthPercentage);
      if (p12 === null || p12 < 0 || p12 > 100) {
        setError(
          'Please enter your Class 12 percentage (0–100), or check "Direct Diploma / Not Pursued".'
        );
        return false;
      }
    }
    if (hasDiploma) {
      if (!diplomaStream) {
        setError('Please select your Diploma stream or trade.');
        return false;
      }
      const pDip = parsePercent(diplomaPercentage);
      if (pDip === null || pDip < 0 || pDip > 100) {
        setError('Please enter your Diploma percentage (between 0 and 100).');
        return false;
      }
    }
    if (higherEducationType === 'UG' || higherEducationType === 'PG') {
      if (!ugDegree) {
        setError('Please select your Undergraduate (UG) degree.');
        return false;
      }
      const uCgpa = parsePercent(ugCgpa);
      if (uCgpa === null || uCgpa < 0 || uCgpa > 10) {
        setError('Please enter your Undergraduate (UG) CGPA (between 0 and 10).');
        return false;
      }
    }
    if (higherEducationType === 'PG') {
      if (!pgDegree) {
        setError('Please select your Postgraduate (PG) degree.');
        return false;
      }
      const pCgpa = parsePercent(pgCgpa);
      if (pCgpa === null || pCgpa < 0 || pCgpa > 10) {
        setError('Please enter your Postgraduate (PG) CGPA (between 0 and 10).');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    setError(null);
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    setStep((s) => Math.min(3, s + 1));
  };

  const handleComplete = async () => {
    setError(null);
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (!validateStep2()) {
      setStep(2);
      return;
    }
    if (skills.length === 0) {
      setError('Skills are compulsory. Please select or add at least one skill from the dropdown.');
      return;
    }

    const p10 = parsePercent(tenthPercentage);
    const p12 = twelfthNotApplicable ? null : parsePercent(twelfthPercentage);
    const pDip = hasDiploma ? parsePercent(diplomaPercentage) : null;
    const uCgpa =
      higherEducationType === 'UG' || higherEducationType === 'PG' ? parsePercent(ugCgpa) : null;
    const pCgpa = higherEducationType === 'PG' ? parsePercent(pgCgpa) : null;

    // Derive normalized education level, stream, marks%, and CGPA for eligibility engine compatibility
    let derivedLevel: UserProfile['educationLevel'] = '10th';
    let derivedStream = 'Any Stream';
    let derivedMarks: number | null = p10;
    let derivedCgpa: number | null = null;

    if (higherEducationType === 'PG') {
      derivedLevel = 'Postgraduate';
      derivedStream = pgDegree || ugDegree || 'Any Stream';
      derivedCgpa = pCgpa ?? uCgpa;
      derivedMarks = derivedCgpa !== null ? Number((derivedCgpa * 9.5).toFixed(1)) : p12 ?? p10;
    } else if (higherEducationType === 'UG') {
      derivedLevel = 'Graduate';
      derivedStream = ugDegree || 'Any Stream';
      derivedCgpa = uCgpa;
      derivedMarks = derivedCgpa !== null ? Number((derivedCgpa * 9.5).toFixed(1)) : p12 ?? p10;
    } else if (hasDiploma) {
      derivedLevel = 'Diploma';
      derivedStream = diplomaStream || 'Engineering Diploma';
      derivedMarks = pDip ?? p12 ?? p10;
    } else if (p12 !== null) {
      derivedLevel = '12th';
      derivedMarks = p12;
    }

    setSaving(true);
    try {
      await onSaveProfile({
        name: name.trim(),
        dateOfBirth,
        gender,
        stateUt,
        category,
        nationality,
        educationLevel: derivedLevel,
        degreeStream: derivedStream,
        marksPercentage: derivedMarks,
        cgpa: derivedCgpa,
        tenthPercentage: p10,
        twelfthPercentage: p12,
        hasDiploma,
        diplomaStream: hasDiploma ? diplomaStream : '',
        diplomaPercentage: pDip,
        higherEducationType,
        ugDegree: higherEducationType === 'UG' || higherEducationType === 'PG' ? ugDegree : '',
        ugCgpa: uCgpa,
        pgDegree: higherEducationType === 'PG' ? pgDegree : '',
        pgCgpa: pCgpa,
        skills,
        interests,
        preferredLanguage,
        onboardingCompleted: true,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-[#F4DDD0] bg-white p-6 shadow-xs sm:p-8 dark:border-[#302622] dark:bg-[#1E1816]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F4DDD0] pb-5 dark:border-[#302622]">
          <div>
            <p className="font-mono text-xs text-[#C85A40] dark:text-[#F08B71]">
              Step {step} of 3 · Required Profile Setup
            </p>
            <h1 className="font-display mt-1 text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
              {step === 1 && 'Personal & Regional Details'}
              {step === 2 && 'Educational Qualifications'}
              {step === 3 && 'Skills, Interests & Language'}
            </h1>
          </div>
          <span className="text-xs font-medium text-[#6E5E58] dark:text-[#B8A7A0]">
            Fields marked <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span> are compulsory
          </span>
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Step 1: Compulsory Personal & Regional Details */}
        {step === 1 && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Full Name <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name as per Class 10 certificate"
                className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Date of Birth <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
              </label>
              <input
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Gender <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
              </label>
              <select
                required
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              >
                <option value="">Select your Gender</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                State / Union Territory{' '}
                <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
              </label>
              <select
                required
                value={stateUt}
                onChange={(e) => setStateUt(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              >
                <option value="">Select your State or UT</option>
                <optgroup label="28 States">
                  {statesAndUts
                    .filter((r) => r.regionType === 'State')
                    .map((r) => (
                      <option key={r.code} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="8 Union Territories">
                  {statesAndUts
                    .filter((r) => r.regionType === 'Union Territory')
                    .map((r) => (
                      <option key={r.code} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Reservation Category{' '}
                <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
              </label>
              <select
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              >
                <option value="">Select Category</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Nationality <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
              </label>
              <select
                required
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              >
                <option value="">Select Nationality</option>
                <option value="Indian">Indian Citizen</option>
                <option value="Subject of Nepal / Bhutan">Subject of Nepal / Bhutan</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
        )}

        {/* Step 2: Educational Qualifications (10th %, 12th %, Diploma, UG/PG/Nil + CGPA) */}
        {step === 2 && (
          <div className="mt-6 space-y-6">
            {/* School Percentages */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                  Class 10 Percentage (%){' '}
                  <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  max={100}
                  step="0.1"
                  value={tenthPercentage}
                  onChange={(e) => setTenthPercentage(e.target.value)}
                  placeholder="e.g., 86.4"
                  className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                    Class 12 Percentage (%){' '}
                    {!twelfthNotApplicable && (
                      <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
                    )}
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#6E5E58] dark:text-[#B8A7A0]">
                    <input
                      type="checkbox"
                      checked={twelfthNotApplicable}
                      onChange={(e) => {
                        setTwelfthNotApplicable(e.target.checked);
                        if (e.target.checked) setTwelfthPercentage('');
                      }}
                      className="h-3.5 w-3.5 rounded accent-[#D4654A]"
                    />
                    <span>Not pursued / Direct Diploma</span>
                  </label>
                </div>
                <input
                  type="number"
                  disabled={twelfthNotApplicable}
                  min={0}
                  max={100}
                  step="0.1"
                  value={twelfthPercentage}
                  onChange={(e) => setTwelfthPercentage(e.target.value)}
                  placeholder={twelfthNotApplicable ? 'N/A' : 'e.g., 82.0'}
                  className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
                />
              </div>
            </div>

            {/* Diploma Question */}
            <div className="border-t border-[#F4DDD0] pt-5 dark:border-[#302622]">
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Do you have a Diploma (Polytechnic / ITI / D.El.Ed / Technical)?{' '}
                <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
              </label>
              <div className="mt-2.5 flex gap-3">
                <button
                  type="button"
                  onClick={() => setHasDiploma(false)}
                  className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                    !hasDiploma
                      ? 'border-[#D4654A] bg-[#D4654A] text-white dark:border-[#E3775C] dark:bg-[#D4654A]'
                      : 'border-[#ECCAC0] bg-[#FEF2EA] text-[#241C19] hover:border-[#D4654A] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]'
                  }`}
                >
                  No Diploma
                </button>
                <button
                  type="button"
                  onClick={() => setHasDiploma(true)}
                  className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                    hasDiploma
                      ? 'border-[#D4654A] bg-[#D4654A] text-white dark:border-[#E3775C] dark:bg-[#D4654A]'
                      : 'border-[#ECCAC0] bg-[#FEF2EA] text-[#241C19] hover:border-[#D4654A] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]'
                  }`}
                >
                  Yes, I have a Diploma
                </button>
              </div>

              {hasDiploma && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                      Diploma Stream / Trade{' '}
                      <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
                    </label>
                    <select
                      value={diplomaStream}
                      onChange={(e) => setDiplomaStream(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
                    >
                      <option value="">Select Diploma Stream</option>
                      {DIPLOMA_STREAMS.map((ds) => (
                        <option key={ds} value={ds}>
                          {ds}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                      Diploma Percentage (%){' '}
                      <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="0.1"
                      value={diplomaPercentage}
                      onChange={(e) => setDiplomaPercentage(e.target.value)}
                      placeholder="e.g., 78.5"
                      className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* UG / PG / Nil Selection + CGPA */}
            <div className="border-t border-[#F4DDD0] pt-5 dark:border-[#302622]">
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Higher Education Status (UG / PG / Nil){' '}
                <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
              </label>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                {HIGHER_EDUCATION_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setHigherEducationType(opt.value)}
                    className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                      higherEducationType === opt.value
                        ? 'border-[#D4654A] bg-[#D4654A] text-white dark:border-[#E3775C] dark:bg-[#D4654A]'
                        : 'border-[#ECCAC0] bg-[#FEF2EA] text-[#241C19] hover:border-[#D4654A] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {(higherEducationType === 'UG' || higherEducationType === 'PG') && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                      UG Degree / Stream{' '}
                      <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
                    </label>
                    <select
                      value={ugDegree}
                      onChange={(e) => setUgDegree(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
                    >
                      <option value="">Select UG Degree</option>
                      {UG_DEGREES.map((deg) => (
                        <option key={deg} value={deg}>
                          {deg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                      UG CGPA (out of 10){' '}
                      <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      step="0.01"
                      value={ugCgpa}
                      onChange={(e) => setUgCgpa(e.target.value)}
                      placeholder="e.g., 8.2"
                      className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
                    />
                  </div>
                </div>
              )}

              {higherEducationType === 'PG' && (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                      PG Degree / Specialization{' '}
                      <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
                    </label>
                    <select
                      value={pgDegree}
                      onChange={(e) => setPgDegree(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
                    >
                      <option value="">Select PG Degree</option>
                      {PG_DEGREES.map((deg) => (
                        <option key={deg} value={deg}>
                          {deg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                      PG CGPA (out of 10){' '}
                      <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      step="0.01"
                      value={pgCgpa}
                      onChange={(e) => setPgCgpa(e.target.value)}
                      placeholder="e.g., 8.6"
                      className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 3: Compulsory Skills Dropdown, Interests & Language */}
        {step === 3 && (
          <div className="mt-6 space-y-6">
            <div>
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Preferred Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
                className="mt-1.5 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] sm:max-w-xs dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeLabel} ({l.label})
                  </option>
                ))}
              </select>
            </div>

            <SkillsDropdownInput
              selectedSkills={skills}
              onChange={setSkills}
              required
              label="Strengths & Skills (used to calculate Skill Fit)"
              helperText="Open the dropdown to choose from all skills, or type any new skill and click Add."
            />

            <div>
              <p className="text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Career &amp; Sector Interests (Optional)
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {COMMON_INTERESTS.map((intr) => {
                  const active = interests.includes(intr);
                  return (
                    <button
                      key={intr}
                      type="button"
                      onClick={() => toggleItem(interests, setInterests, intr)}
                      className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#D4654A] bg-[#D4654A] text-white dark:border-[#E3775C] dark:bg-[#D4654A]'
                          : 'border-[#ECCAC0] bg-[#FEF2EA] text-[#241C19] hover:border-[#D4654A] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]'
                      }`}
                    >
                      {intr}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="mt-8 flex items-center justify-between border-t border-[#F4DDD0] pt-5 dark:border-[#302622]">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => {
              setError(null);
              setStep((s) => Math.max(1, s - 1));
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#ECCAC0] px-4 py-2 text-sm font-medium text-[#241C19] transition-colors hover:bg-[#FEF2EA] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#3D312C] dark:text-[#FAF1EC] dark:hover:bg-[#2A211D]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#D4654A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BD5238] dark:bg-[#D4654A] dark:hover:bg-[#E3775C]"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleComplete}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#D4654A] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BD5238] disabled:opacity-60 dark:bg-[#D4654A] dark:hover:bg-[#E3775C]"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              <span>Save Profile &amp; Match Exams</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
