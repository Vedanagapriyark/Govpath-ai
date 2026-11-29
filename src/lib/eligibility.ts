export type EligibilityStatus = 'eligible' | 'potentially_eligible' | 'not_eligible';

export interface UserEligibilityProfile {
  dateOfBirth?: string | null;
  gender?: string | null;
  stateUt?: string | null;
  category?: string | null;
  educationLevel?: string | null;
  degreeStream?: string | null;
  tenthPercentage?: number | null;
  twelfthPercentage?: number | null;
  hasDiploma?: boolean;
  diplomaStream?: string | null;
  diplomaPercentage?: number | null;
  higherEducationType?: string | null; // 'Nil' | 'UG' | 'PG'
  ugDegree?: string | null;
  ugCgpa?: number | null;
  pgDegree?: string | null;
  pgCgpa?: number | null;
  marksPercentage?: number | null;
  cgpa?: number | null;
  skills?: string[];
  interests?: string[];
  nationality?: string | null;
}

export interface ExamEligibilityInput {
  id: number;
  name: string;
  regionName: string;
  minQualification: string;
  allowedStreams: string[];
  minPercentage?: number | null;
  minAge: number;
  maxAge: number;
  ageRelaxations: Record<string, number>;
  genderRestriction: string;
  domicileRequired: boolean;
  skillsMatched: string[];
  interestsMatched: string[];
  eligibilityNotes: string;
  applicationFee?: {
    general: string;
    scStPwbdWomen: string;
    note: string;
  };
}

export interface FeeSummary {
  isFreeForAll: boolean;
  isFreeForUser: boolean;
  shortLabel: string;
  detailLabel: string;
}

export interface EligibilityResult {
  status: EligibilityStatus;
  skillFitPercent: number;
  userAge: number | null;
  effectiveMaxAge: number;
  relaxationApplied: number;
  matchedSkills: string[];
  unmetRequirements: string[];
  advisories: string[];
  actionToBecomeEligible: string | null;
}

const EDUCATION_RANK: Record<string, number> = {
  '10th': 1,
  '12th': 2,
  Diploma: 3,
  Graduate: 4,
  Postgraduate: 5,
  Doctorate: 6,
};

export function deriveEffectiveEducation(profile: UserEligibilityProfile | null): {
  level: string;
  stream: string;
  percentage: number | null;
} {
  if (!profile) return { level: '', stream: 'Any Stream', percentage: null };

  const higher = profile.higherEducationType;
  if (higher === 'PG') {
    const pct =
      typeof profile.pgCgpa === 'number'
        ? profile.pgCgpa * 9.5
        : typeof profile.ugCgpa === 'number'
          ? profile.ugCgpa * 9.5
          : profile.marksPercentage ?? null;
    return {
      level: 'Postgraduate',
      stream: profile.pgDegree || profile.ugDegree || profile.degreeStream || 'Any Stream',
      percentage: pct,
    };
  }
  if (higher === 'UG') {
    const pct =
      typeof profile.ugCgpa === 'number'
        ? profile.ugCgpa * 9.5
        : typeof profile.cgpa === 'number'
          ? profile.cgpa * 9.5
          : profile.marksPercentage ?? null;
    return {
      level: 'Graduate',
      stream: profile.ugDegree || profile.degreeStream || 'Any Stream',
      percentage: pct,
    };
  }
  if (profile.hasDiploma) {
    return {
      level: 'Diploma',
      stream: profile.diplomaStream || 'Engineering Diploma',
      percentage: profile.diplomaPercentage ?? profile.twelfthPercentage ?? profile.tenthPercentage ?? null,
    };
  }
  if (typeof profile.twelfthPercentage === 'number') {
    return {
      level: '12th',
      stream: profile.degreeStream || 'Any Stream',
      percentage: profile.twelfthPercentage,
    };
  }
  if (typeof profile.tenthPercentage === 'number') {
    return {
      level: '10th',
      stream: 'Any Stream',
      percentage: profile.tenthPercentage,
    };
  }

  return {
    level: profile.educationLevel || 'Graduate',
    stream: profile.degreeStream || 'Any Stream',
    percentage:
      typeof profile.marksPercentage === 'number'
        ? profile.marksPercentage
        : typeof profile.cgpa === 'number'
          ? profile.cgpa * 9.5
          : null,
  };
}

export function getFeeSummary(
  fee: { general: string; scStPwbdWomen: string; note: string },
  profile: UserEligibilityProfile | null
): FeeSummary {
  const genLower = (fee.general || '').toLowerCase();
  const resLower = (fee.scStPwbdWomen || '').toLowerCase();

  const isFreeForAll =
    genLower.includes('₹0') ||
    genLower.includes('no fee') ||
    genLower.includes('no examination fee') ||
    genLower.startsWith('exempted') ||
    genLower.includes('free');

  if (isFreeForAll) {
    return {
      isFreeForAll: true,
      isFreeForUser: true,
      shortLabel: 'Free (Fee Exempted)',
      detailLabel: 'Free — No examination fee',
    };
  }

  const hasReservedExemption =
    resLower.includes('exempted') ||
    resLower.includes('₹0') ||
    resLower.includes('no fee') ||
    resLower.includes('free') ||
    resLower.includes('full refund');

  const userCat = profile?.category || '';
  const userGender = profile?.gender || '';

  const userMatchesExemptCategory =
    hasReservedExemption &&
    ((['SC', 'ST'].includes(userCat) && (resLower.includes('sc') || resLower.includes('st') || resLower.includes('reserved'))) ||
      (userCat === 'PwBD' && (resLower.includes('pwbd') || resLower.includes('differently abled'))) ||
      (userGender === 'Female' && (resLower.includes('women') || resLower.includes('female'))));

  const feeMatch = fee.general.match(/₹[\d,]+(?:\s*[–-]\s*₹?[\d,]+)?/);
  const compactAmount = feeMatch ? feeMatch[0] : fee.general.split('(')[0].trim();

  if (userMatchesExemptCategory) {
    return {
      isFreeForAll: false,
      isFreeForUser: true,
      shortLabel: 'Free for You (Exempted)',
      detailLabel: `Free for your category/gender (General: ${compactAmount})`,
    };
  }

  if (hasReservedExemption) {
    return {
      isFreeForAll: false,
      isFreeForUser: false,
      shortLabel: `${compactAmount} · Free (SC/ST/PwBD/Women)`,
      detailLabel: `Paid (${compactAmount}) — Free for exempted categories`,
    };
  }

  return {
    isFreeForAll: false,
    isFreeForUser: false,
    shortLabel: `${compactAmount} (Not Free)`,
    detailLabel: `Paid — ${compactAmount} (concession may apply)`,
  };
}

export function calculateAgeFromDob(dob?: string | null): number | null {
  if (!dob) return null;
  const parsed = new Date(dob);
  if (Number.isNaN(parsed.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - parsed.getFullYear();
  const monthDiff = today.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 100 ? age : null;
}

export function evaluateEligibility(
  exam: ExamEligibilityInput,
  profile: UserEligibilityProfile | null
): EligibilityResult {
  const unmetRequirements: string[] = [];
  const advisories: string[] = [];
  let actionToBecomeEligible: string | null = null;

  const category = profile?.category || 'General';
  const relaxationApplied =
    category && category !== 'General' ? (exam.ageRelaxations?.[category] ?? 0) : 0;
  const effectiveMaxAge = exam.maxAge + relaxationApplied;

  const userAge = calculateAgeFromDob(profile?.dateOfBirth);

  // Skill & Interest Fit computation
  const userSkills = new Set((profile?.skills ?? []).map((s) => s.toLowerCase()));
  const userInterests = new Set((profile?.interests ?? []).map((i) => i.toLowerCase()));
  const targetSkills = exam.skillsMatched ?? [];
  const targetInterests = exam.interestsMatched ?? [];

  const matchedSkills = targetSkills.filter((s) => userSkills.has(s.toLowerCase()));
  const matchedInterests = targetInterests.filter((i) => userInterests.has(i.toLowerCase()));

  const totalTargets = targetSkills.length + targetInterests.length;
  const totalMatched = matchedSkills.length + matchedInterests.length;

  const skillFitPercent =
    totalTargets > 0 && (userSkills.size > 0 || userInterests.size > 0)
      ? Math.min(98, Math.max(25, Math.round((totalMatched / totalTargets) * 100)))
      : 50;

  // If user has no profile yet, mark as potentially_eligible and invite profile completion
  if (!profile || (!profile.educationLevel && !profile.dateOfBirth && !profile.tenthPercentage)) {
    advisories.push('Complete your profile (education, date of birth, category, and state) for tailored eligibility checks.');
    return {
      status: 'potentially_eligible',
      skillFitPercent,
      userAge: null,
      effectiveMaxAge,
      relaxationApplied,
      matchedSkills,
      unmetRequirements,
      advisories,
      actionToBecomeEligible: 'Complete your personal profile to check age and qualification criteria.',
    };
  }

  const derived = deriveEffectiveEducation(profile);

  // 1. Nationality check
  if (profile.nationality && profile.nationality !== 'Indian') {
    advisories.push('Most Indian government examinations require Indian citizenship; verify specific nationality clauses in the official notification.');
  }

  // 2. Minimum Educational Qualification check
  const userEduRank = EDUCATION_RANK[derived.level || 'Graduate'] ?? 0;
  const reqEduRank = EDUCATION_RANK[exam.minQualification] ?? 1;

  if (userEduRank < reqEduRank) {
    unmetRequirements.push(
      `Requires minimum ${exam.minQualification} qualification (your profile lists ${derived.level || 'unspecified'}).`
    );
    actionToBecomeEligible = `Complete ${exam.minQualification} qualification to become eligible.`;
  }

  // 3. Degree / Stream requirement check
  if (exam.allowedStreams && exam.allowedStreams.length > 0 && !exam.allowedStreams.includes('Any Stream')) {
    const userStreams = new Set<string>();
    if (derived.stream && derived.stream !== 'Any Stream') userStreams.add(derived.stream);
    if (profile.ugDegree && profile.ugDegree !== 'Any Stream') userStreams.add(profile.ugDegree);
    if (profile.pgDegree && profile.pgDegree !== 'Any Stream') userStreams.add(profile.pgDegree);
    if (profile.hasDiploma && profile.diplomaStream) userStreams.add(profile.diplomaStream);
    if (profile.hasDiploma) userStreams.add('Engineering Diploma');

    const matchesAllowedStream = (userVal: string, allowed: string): boolean => {
      const u = userVal.toLowerCase();
      const a = allowed.toLowerCase();
      if (u === a || u.includes(a) || a.includes(u)) return true;
      const keywords: Array<[string, string[]]> = [
        ['b.tech', ['b.tech', 'b.e.', 'm.tech', 'm.e.', 'engineering']],
        ['diploma', ['diploma', 'iti']],
        ['iti', ['iti', 'technical trade']],
        ['b.sc', ['b.sc', 'm.sc', 'science']],
        ['m.sc', ['m.sc', 'science pg', 'ph.d']],
        ['b.ed', ['b.ed', 'd.el.ed', 'm.ed', 'education']],
        ['mbbs', ['mbbs', 'bds', 'medical', 'md / ms']],
        ['llb', ['llb', 'llm', 'law']],
        ['b.com', ['b.com', 'm.com', 'commerce', 'finance']],
        ['mba', ['mba', 'pgdm', 'bba', 'management']],
      ];
      for (const [key, group] of keywords) {
        if (a.includes(key) && group.some((kw) => u.includes(kw))) return true;
      }
      return false;
    };

    if (userStreams.size === 0) {
      advisories.push(`Requires specific stream (${exam.allowedStreams.join(' / ')}) — update your degree stream in Profile to confirm.`);
    } else {
      const hasMatch = exam.allowedStreams.some((allowed) =>
        Array.from(userStreams).some((u) => matchesAllowedStream(u, allowed))
      );
      if (!hasMatch) {
        unmetRequirements.push(
          `Requires ${exam.allowedStreams.join(' or ')} stream (your profile lists ${Array.from(userStreams).join(', ')}).`
        );
        if (!actionToBecomeEligible) {
          actionToBecomeEligible = `Requires a degree/diploma in ${exam.allowedStreams.join(' or ')}.`;
        }
      }
    }
  }

  // 4. Minimum Marks / Percentage check
  if (typeof exam.minPercentage === 'number' && exam.minPercentage > 0) {
    const effectivePct = derived.percentage;
    if (effectivePct === null) {
      advisories.push(`Requires around ${exam.minPercentage}% marks (category relaxations may apply) — add your CGPA/marks in Profile.`);
    } else {
      const relaxedThreshold =
        ['SC', 'ST', 'PwBD'].includes(category) ? Math.max(45, exam.minPercentage - 5) : exam.minPercentage;
      if (effectivePct < relaxedThreshold) {
        unmetRequirements.push(
          `Minimum marks requirement is approx. ${relaxedThreshold}% (your profile reflects ${effectivePct.toFixed(1)}%).`
        );
      }
    }
  }

  // 5. Age Limit + Category Relaxation check
  if (userAge === null) {
    advisories.push(`Age requirement: ${exam.minAge}–${effectiveMaxAge} years${relaxationApplied > 0 ? ` (includes +${relaxationApplied}y ${category} relaxation)` : ''}. Add your Date of Birth to check.`);
  } else {
    if (userAge < exam.minAge) {
      const yearsLeft = exam.minAge - userAge;
      unmetRequirements.push(
        `Minimum age is ${exam.minAge} years (you are ${userAge}; eligible in ${yearsLeft} ${yearsLeft === 1 ? 'year' : 'years'}).`
      );
      if (!actionToBecomeEligible) {
        actionToBecomeEligible = `You will meet the minimum age requirement in ${yearsLeft} ${yearsLeft === 1 ? 'year' : 'years'}.`;
      }
    } else if (userAge > effectiveMaxAge) {
      unmetRequirements.push(
        `Upper age limit is ${exam.maxAge} years${relaxationApplied > 0 ? ` (${effectiveMaxAge} years with +${relaxationApplied}y ${category} relaxation)` : ''} — you are currently ${userAge}.`
      );
    }
  }

  // 6. Gender restriction check
  if (exam.genderRestriction && exam.genderRestriction !== 'Any') {
    if (profile.gender && profile.gender !== 'Prefer not to say' && profile.gender !== exam.genderRestriction) {
      unmetRequirements.push(`Restricted to ${exam.genderRestriction} candidates under current notification rules.`);
    }
  }

  // 7. State/UT Domicile check
  if (exam.domicileRequired && exam.regionName !== 'All India') {
    if (!profile.stateUt) {
      advisories.push(`State/UT domicile rules apply for ${exam.regionName}. Select your State/UT in Profile.`);
    } else if (profile.stateUt !== exam.regionName) {
      advisories.push(
        `Domicile / local language rules apply for ${exam.regionName} (your profile lists ${profile.stateUt}). Verify open-category eligibility in the official notification.`
      );
    }
  }

  advisories.push('Always verify latest notification cut-off dates, physical standards, and attempt caps on the official portal.');

  let status: EligibilityStatus;
  if (unmetRequirements.length > 0) {
    status = 'not_eligible';
  } else if (
    userAge === null ||
    advisories.some(
      (a) =>
        a.includes('Requires specific stream') ||
        a.includes('Domicile / local language rules apply') ||
        a.includes('add your CGPA/marks')
    )
  ) {
    status = 'potentially_eligible';
  } else {
    status = 'eligible';
  }

  return {
    status,
    skillFitPercent,
    userAge,
    effectiveMaxAge,
    relaxationApplied,
    matchedSkills,
    unmetRequirements,
    advisories,
    actionToBecomeEligible,
  };
}
