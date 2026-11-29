export type LanguageCode =
  | 'en'
  | 'hi'
  | 'ta'
  | 'te'
  | 'kn'
  | 'ml'
  | 'bn'
  | 'mr'
  | 'gu'
  | 'pa'
  | 'or'
  | 'as'
  | 'ur';

export interface AuthUser {
  id: number;
  uid: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | string;
  createdAt?: string;
}

export interface UserProfile {
  id?: number;
  userId?: number;
  dateOfBirth: string | null;
  gender: 'Male' | 'Female' | 'Other' | 'Prefer not to say' | string;
  stateUt: string;
  category: 'General' | 'OBC' | 'SC' | 'ST' | 'EWS' | 'PwBD' | string;
  educationLevel: '10th' | '12th' | 'Diploma' | 'Graduate' | 'Postgraduate' | 'Doctorate' | string;
  degreeStream: string;
  marksPercentage: number | null;
  cgpa: number | null;
  tenthPercentage?: number | null;
  twelfthPercentage?: number | null;
  hasDiploma?: boolean;
  diplomaStream?: string | null;
  diplomaPercentage?: number | null;
  higherEducationType?: 'Nil' | 'UG' | 'PG' | string;
  ugDegree?: string | null;
  ugCgpa?: number | null;
  pgDegree?: string | null;
  pgCgpa?: number | null;
  skills: string[];
  interests: string[];
  nationality: string;
  preferredLanguage: LanguageCode;
  themePreference: 'light' | 'dark';
  onboardingCompleted: boolean;
  updatedAt?: string;
}

export interface RegionItem {
  id: number;
  code: string;
  name: string;
  regionType: 'All India' | 'State' | 'Union Territory';
  pscName: string;
  pscUrl: string;
  examCount: number;
}

export interface ApplicationFeeInfo {
  general: string;
  scStPwbdWomen: string;
  note: string;
}

export interface ApplicationStep {
  stepNumber: number;
  title: string;
  detail: string;
  tip: string;
}

export interface Examination {
  id: number;
  slug: string;
  name: string;
  shortName: string;
  conductingAuthority: string;
  examCategory: string;
  regionId: number;
  regionName: string;
  minQualification: string;
  allowedStreams: string[];
  minPercentage: number | null;
  minAge: number;
  maxAge: number;
  ageRelaxations: Record<string, number>;
  genderRestriction: string;
  domicileRequired: boolean;
  applicationFee: ApplicationFeeInfo;
  examPattern: string;
  requiredDocuments: string[];
  applicationSteps: ApplicationStep[];
  skillsMatched: string[];
  interestsMatched: string[];
  officialWebsite: string;
  notificationLink: string;
  description: string;
  eligibilityNotes: string;
  dataSource: string;
  lastVerifiedDate: string;
  needsVerification: boolean;
}

export interface ExamProgress {
  id?: number;
  userId?: number;
  examId: number;
  currentStep: number;
  completedSteps: number[];
  documentChecklist: Record<string, boolean>;
  status: 'not_started' | 'in_progress' | 'completed';
  updatedAt?: string;
}

export interface SavedExamEntry {
  examId: number;
  savedAt: string;
}

export interface ChatMessage {
  id?: number | string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  language?: string;
  createdAt?: string;
  referencedExams?: Array<{
    id: number;
    slug: string;
    shortName: string;
    officialWebsite: string;
  }>;
}

export const EDUCATION_LEVELS = [
  '10th',
  '12th',
  'Diploma',
  'Graduate',
  'Postgraduate',
  'Doctorate',
] as const;

export const HIGHER_EDUCATION_OPTIONS = [
  { value: 'Nil', label: 'Nil (No UG / PG degree)' },
  { value: 'UG', label: 'UG (Undergraduate / Bachelor’s)' },
  { value: 'PG', label: 'PG (Postgraduate / Master’s & above)' },
] as const;

export const DIPLOMA_STREAMS = [
  'Engineering Diploma (Civil)',
  'Engineering Diploma (Mechanical)',
  'Engineering Diploma (Electrical)',
  'Engineering Diploma (Electronics & Communication)',
  'Engineering Diploma (Computer Science / IT)',
  'Engineering Diploma (Automobile / Instrumentation)',
  'ITI / Technical Trade',
  'D.El.Ed / Diploma in Education',
  'D.Pharm / Medical & Paramedical Diploma',
  'Diploma in Computer Applications (DCA / PGDCA)',
  'Diploma in Agriculture / Horticulture',
  'Other Diploma',
] as const;

export const UG_DEGREES = [
  'B.Tech / B.E. (Engineering)',
  'B.Sc (Science)',
  'B.A (Arts / Humanities)',
  'B.Com (Commerce / Finance)',
  'BBA / BMS (Management)',
  'BCA (Computer Applications)',
  'B.Ed (Education)',
  'LLB / BA LLB (Law)',
  'MBBS / BDS / BAMS / BHMS (Medical)',
  'B.Pharm / B.Sc Nursing',
  'B.Sc Agriculture / Forestry',
  'B.Arch / B.Plan',
  'Other Undergraduate Degree',
] as const;

export const PG_DEGREES = [
  'M.Tech / M.E. (Engineering)',
  'M.Sc (Science)',
  'M.A (Arts / Humanities)',
  'M.Com (Commerce / Finance)',
  'MBA / PGDM (Management)',
  'MCA (Computer Applications)',
  'M.Ed (Education)',
  'LLM (Law)',
  'MD / MS / MDS (Medical)',
  'M.Pharm',
  'Ph.D / Doctorate',
  'Other Postgraduate Degree',
] as const;

export const DEGREE_STREAMS = [
  'Any Stream',
  'B.Tech / B.E.',
  'Engineering Diploma',
  'ITI / Technical Trade',
  'B.Sc',
  'M.Sc / Science PG',
  'B.A / Humanities',
  'B.Com / Finance',
  'B.Ed / D.El.Ed / Education',
  'MBBS / Medical',
  'LLB / Law',
  'MBA / Management',
] as const;

export const CATEGORIES = ['General', 'OBC', 'SC', 'ST', 'EWS', 'PwBD'] as const;

export const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'] as const;

export const COMMON_SKILLS = [
  'General Studies',
  'General Awareness',
  'Quantitative Aptitude',
  'Logical Reasoning',
  'English Comprehension',
  'Analytical Writing',
  'Current Affairs',
  'Public Policy',
  'Indian Polity & Constitution',
  'Indian History & Culture',
  'Geography & Environment',
  'Economics',
  'Financial Awareness',
  'Banking & Insurance Knowledge',
  'Accounting & Auditing',
  'Statistics & Data Interpretation',
  'Computer Literacy',
  'MS Office & Spreadsheets',
  'Typing & Data Entry',
  'Shorthand / Stenography',
  'Clerical Accuracy',
  'Engineering',
  'Civil Engineering',
  'Mechanical Engineering',
  'Electrical Engineering',
  'Electronics & Communication',
  'Software Development',
  'Database & SQL',
  'Cybersecurity & Networking',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology & Life Sciences',
  'Agriculture & Rural Development',
  'Law & Legal Drafting',
  'Teaching & Pedagogy',
  'Child Development & Psychology',
  'Research & Analysis',
  'Project Management',
  'Leadership',
  'Communication',
  'Physical Fitness',
  'First Aid & Healthcare',
  'Local Language Proficiency',
  'Hindi Proficiency',
  'Translation & Proofreading',
];

export const COMMON_INTERESTS = [
  'Civil Services',
  'State Administration',
  'Governance',
  'Central Ministries',
  'Banking',
  'Finance',
  'Railways',
  'Defence',
  'Law & Order',
  'Engineering',
  'Space & Science',
  'Research',
  'Education & Teaching',
  'Public Sector',
  'Clerical & Office Work',
  'Postal & Communications',
];
