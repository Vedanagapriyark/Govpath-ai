import { AlertCircle, CheckCircle2, Loader2, LogOut, Moon, Sun, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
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

interface ProfileSettingsViewProps {
  user: AuthUser;
  profile: UserProfile;
  regions: RegionItem[];
  theme: 'light' | 'dark';
  onSaveProfile: (patch: Partial<UserProfile> & { name?: string }) => Promise<void>;
  onToggleTheme: () => void;
  onSignOut: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

export function ProfileSettingsView({
  user,
  profile,
  regions,
  theme,
  onSaveProfile,
  onToggleTheme,
  onSignOut,
  onDeleteAccount,
}: ProfileSettingsViewProps) {
  // Compulsory Personal & Regional Details
  const [name, setName] = useState(user.name || '');
  const [dateOfBirth, setDateOfBirth] = useState(profile.dateOfBirth || '');
  const [gender, setGender] = useState(profile.gender || '');
  const [stateUt, setStateUt] = useState(profile.stateUt || '');
  const [category, setCategory] = useState(profile.category || '');
  const [nationality, setNationality] = useState(profile.nationality || 'Indian');

  // Detailed Educational Qualifications
  const [tenthPercentage, setTenthPercentage] = useState(
    profile.tenthPercentage !== null && profile.tenthPercentage !== undefined
      ? String(profile.tenthPercentage)
      : ''
  );
  const [twelfthNotApplicable, setTwelfthNotApplicable] = useState(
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
      : profile.educationLevel === 'Postgraduate' || profile.educationLevel === 'Doctorate'
        ? 'PG'
        : profile.educationLevel === '10th' ||
            profile.educationLevel === '12th' ||
            profile.educationLevel === 'Diploma'
          ? 'Nil'
          : 'UG'
  );
  const [ugDegree, setUgDegree] = useState(profile.ugDegree || '');
  const [ugCgpa, setUgCgpa] = useState(
    profile.ugCgpa !== null && profile.ugCgpa !== undefined
      ? String(profile.ugCgpa)
      : profile.cgpa !== null && profile.cgpa !== undefined
        ? String(profile.cgpa)
        : ''
  );
  const [pgDegree, setPgDegree] = useState(profile.pgDegree || '');
  const [pgCgpa, setPgCgpa] = useState(
    profile.pgCgpa !== null && profile.pgCgpa !== undefined ? String(profile.pgCgpa) : ''
  );

  // Compulsory Skills & Preferences
  const [skills, setSkills] = useState<string[]>(profile.skills || []);
  const [interests, setInterests] = useState<string[]>(profile.interests || []);
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(
    profile.preferredLanguage || 'en'
  );

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [skillsError, setSkillsError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const states = regions.filter((r) => r.regionType === 'State');
  const uts = regions.filter((r) => r.regionType === 'Union Territory');

  const toggleTag = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const parseNumberField = (raw: string): number | null => {
    if (!raw.trim()) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSkillsError(null);
    setSavedNotice(null);

    // Compulsory Personal & Regional Details validation
    if (name.trim().length < 2) {
      setError('Full Name is compulsory (at least 2 characters).');
      return;
    }
    if (!dateOfBirth) {
      setError('Date of Birth is compulsory in Personal & Regional Details.');
      return;
    }
    if (!gender) {
      setError('Gender is compulsory in Personal & Regional Details.');
      return;
    }
    if (!stateUt) {
      setError('State / Union Territory is compulsory in Personal & Regional Details.');
      return;
    }
    if (!category) {
      setError('Category is compulsory in Personal & Regional Details.');
      return;
    }
    if (!nationality) {
      setError('Nationality is compulsory in Personal & Regional Details.');
      return;
    }

    // Educational Qualifications validation
    const p10 = parseNumberField(tenthPercentage);
    if (p10 === null || p10 < 0 || p10 > 100) {
      setError('Please enter your Class 10 percentage (0–100).');
      return;
    }

    const p12 = twelfthNotApplicable ? null : parseNumberField(twelfthPercentage);
    if (!twelfthNotApplicable && (p12 === null || p12 < 0 || p12 > 100)) {
      setError('Please enter your Class 12 percentage (0–100), or check "Not pursued / Direct Diploma".');
      return;
    }

    const pDip = hasDiploma ? parseNumberField(diplomaPercentage) : null;
    if (hasDiploma) {
      if (!diplomaStream) {
        setError('Please select your Diploma stream or trade.');
        return;
      }
      if (pDip === null || pDip < 0 || pDip > 100) {
        setError('Please enter your Diploma percentage (0–100).');
        return;
      }
    }

    const uCgpa =
      higherEducationType === 'UG' || higherEducationType === 'PG'
        ? parseNumberField(ugCgpa)
        : null;
    const pCgpa = higherEducationType === 'PG' ? parseNumberField(pgCgpa) : null;

    if (higherEducationType === 'UG' || higherEducationType === 'PG') {
      if (!ugDegree) {
        setError('Please select your UG degree.');
        return;
      }
      if (uCgpa === null || uCgpa < 0 || uCgpa > 10) {
        setError('Please enter your UG CGPA (0–10).');
        return;
      }
    }
    if (higherEducationType === 'PG') {
      if (!pgDegree) {
        setError('Please select your PG degree.');
        return;
      }
      if (pCgpa === null || pCgpa < 0 || pCgpa > 10) {
        setError('Please enter your PG CGPA (0–10).');
        return;
      }
    }

    // Compulsory Skills validation
    if (skills.length === 0) {
      setSkillsError('At least one skill is compulsory.');
      setError('Please select or add at least one skill in the Skills dropdown.');
      return;
    }

    // Compute normalized summary fields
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
        themePreference: theme,
        onboardingCompleted: true,
      });
      setSavedNotice('Your profile, qualifications, and skills have been saved.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onDeleteAccount();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete account.');
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F4DDD0] pb-5 dark:border-[#302622]">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
            Profile &amp; Account Settings
          </h1>
          <p className="mt-1 text-sm text-[#6E5E58] dark:text-[#B8A7A0]">
            {user.email} · Your profile powers eligibility checks, fee exemption detection, and AI guidance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onSignOut()}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#ECCAC0] bg-white px-4 py-2 text-xs font-semibold text-[#241C19] transition-colors hover:bg-[#FEF2EA] dark:border-[#3D312C] dark:bg-[#1E1816] dark:text-[#FAF1EC] dark:hover:bg-[#2A211D]"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {error && (
        <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {savedNotice && (
        <div className="mt-5 flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {/* Compulsory Personal & Regional Section */}
        <section className="rounded-2xl border border-[#F4DDD0] bg-white p-6 shadow-xs dark:border-[#302622] dark:bg-[#1E1816]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
              Personal &amp; Regional Details{' '}
              <span className="text-sm font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
            </h2>
            <span className="text-xs font-medium text-[#C85A40] dark:text-[#F08B71]">
              All fields in this section are compulsory
            </span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Full Name <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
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
                className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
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
                className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              >
                <option value="">Select Gender</option>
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
                className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              >
                <option value="">Select State or Union Territory</option>
                <optgroup label="28 States">
                  {states.map((r) => (
                    <option key={r.code} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="8 Union Territories">
                  {uts.map((r) => (
                    <option key={r.code} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Category <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
              </label>
              <select
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              >
                <option value="">Select Category</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Nationality <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
              </label>
              <select
                required
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              >
                <option value="">Select Nationality</option>
                <option value="Indian">Indian Citizen</option>
                <option value="Subject of Nepal / Bhutan">Subject of Nepal / Bhutan</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
        </section>

        {/* Detailed Educational Qualifications Section */}
        <section className="rounded-2xl border border-[#F4DDD0] bg-white p-6 shadow-xs dark:border-[#302622] dark:bg-[#1E1816]">
          <h2 className="font-display text-xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
            Educational Qualifications
          </h2>
          <p className="mt-1 text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
            Enter Class 10 &amp; 12 percentages, Diploma details (if applicable), and UG/PG/Nil status with CGPA.
          </p>

          {/* 10th & 12th */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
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
                className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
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
                className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              />
            </div>
          </div>

          {/* Diploma */}
          <div className="mt-5 border-t border-[#F4DDD0] pt-5 dark:border-[#302622]">
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Do you hold a Diploma?{' '}
              <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
            </label>
            <div className="mt-2 flex gap-2.5">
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
                Yes, Diploma Completed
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
                    className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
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
                    className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Higher Education: UG / PG / Nil */}
          <div className="mt-5 border-t border-[#F4DDD0] pt-5 dark:border-[#302622]">
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              UG / PG / Nil Selection{' '}
              <span className="font-semibold text-[#C85A40] dark:text-[#F08B71]">*</span>
            </label>
            <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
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
                    className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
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
                    placeholder="e.g., 8.15"
                    className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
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
                    className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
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
                    placeholder="e.g., 8.7"
                    className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Compulsory Skills Dropdown, Interests & App Preferences */}
        <section className="rounded-2xl border border-[#F4DDD0] bg-white p-6 shadow-xs dark:border-[#302622] dark:bg-[#1E1816]">
          <h2 className="font-display text-xl font-semibold text-[#241C19] dark:text-[#FAF1EC]">
            Skills, Interests &amp; Preferences
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Preferred Interface &amp; AI Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
                className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeLabel} ({l.label})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Appearance Theme
              </span>
              <button
                type="button"
                onClick={onToggleTheme}
                className="mt-1 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ECCAC0] bg-[#FEF2EA] px-4 py-2.5 text-sm font-medium text-[#241C19] transition-colors hover:bg-[#FDE6D8] dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC] dark:hover:bg-[#2A211D]"
              >
                {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                <span>Switch to {theme === 'light' ? 'Dark' : 'Light'} Mode</span>
              </button>
            </div>
          </div>

          <div className="mt-5">
            <SkillsDropdownInput
              selectedSkills={skills}
              onChange={(next) => {
                setSkills(next);
                if (next.length > 0) setSkillsError(null);
              }}
              required
              label="Skills"
              helperText="Select from all skills in the dropdown or type and add any new skill."
              error={skillsError}
            />
          </div>

          <div className="mt-5">
            <p className="text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">Interests</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {COMMON_INTERESTS.map((intr) => {
                const active = interests.includes(intr);
                return (
                  <button
                    key={intr}
                    type="button"
                    onClick={() => toggleTag(interests, setInterests, intr)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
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
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#D4654A] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#BD5238] disabled:opacity-60 dark:bg-[#D4654A] dark:hover:bg-[#E3775C]"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Save All Profile Changes</span>
          </button>
        </div>
      </form>

      {/* Danger Zone: Permanent Account Deletion */}
      <section className="mt-10 rounded-2xl border border-rose-300 bg-rose-50/50 p-6 dark:border-rose-900/60 dark:bg-rose-950/20">
        <h2 className="font-display text-lg font-semibold text-rose-900 dark:text-rose-200">
          Delete Account &amp; Personal Data
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-rose-800 dark:text-rose-300">
          Permanently deletes your GovPath AI account, saved profile, document checklists,
          application progress, saved examinations, and AI chat history from our database. This
          action cannot be undone.
        </p>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:bg-[#1E1816] dark:text-rose-300"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete My Account</span>
          </button>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
            >
              {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Confirm Permanent Deletion</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="cursor-pointer rounded-xl border border-[#ECCAC0] bg-white px-4 py-2 text-xs font-medium text-[#241C19] dark:border-[#3D312C] dark:bg-[#1E1816] dark:text-[#FAF1EC]"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
