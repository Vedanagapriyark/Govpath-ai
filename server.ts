import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import {
  appendChatMessages,
  createExaminationAdmin,
  createLocalUser,
  deleteChatConversation,
  deleteExaminationAdmin,
  deleteUserAccount,
  findUserByEmail,
  getChatHistoryForUser,
  getExaminationByIdOrSlug,
  getProgressForUser,
  getSavedExamsForUser,
  getUserProfileByUserId,
  listExaminations,
  listRegionsWithCounts,
  saveExamForUser,
  setResetCodeForUser,
  unsaveExamForUser,
  updateExaminationAdmin,
  updateUserPassword,
  updateUserProfile,
  upsertProgressForUser,
} from './src/db/repository.ts';
import { getRegionByCode } from './src/db/seed.ts';
import { hashPassword, hashResetCode, signSessionToken, verifyPassword } from './src/lib/authCrypto.ts';
import { calculateAgeFromDob, evaluateEligibility } from './src/lib/eligibility.ts';
import { generateAssistantReply } from './src/lib/gemini.ts';
import { type AuthRequest, optionalAuth, requireAdmin, requireAuth } from './src/middleware/auth.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Security headers (iframe-safe — never sets X-Frame-Options)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Rate limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again in a few minutes.' },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI assistant rate limit reached. Please wait a moment before sending another question.' },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down.' },
});

app.use('/api', apiLimiter);

// Safe HTTP/HTTPS URL validator
const safeUrlSchema = z
  .string()
  .trim()
  .url()
  .refine((u) => u.startsWith('https://') || u.startsWith('http://'), {
    message: 'URL must use http:// or https://',
  });

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(180),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email(),
});

const resetPasswordSchema = z.object({
  email: z.string().trim().email(),
  code: z.string().trim().min(6).max(12),
  newPassword: z.string().min(8).max(128),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  gender: z.enum(['Male', 'Female', 'Other', 'Prefer not to say']).optional(),
  stateUt: z.string().trim().max(100).optional(),
  category: z.enum(['General', 'OBC', 'SC', 'ST', 'EWS', 'PwBD']).optional(),
  educationLevel: z
    .enum(['10th', '12th', 'Diploma', 'Graduate', 'Postgraduate', 'Doctorate'])
    .optional(),
  degreeStream: z.string().trim().max(120).optional(),
  marksPercentage: z.number().min(0).max(100).nullable().optional(),
  cgpa: z.number().min(0).max(10).nullable().optional(),
  tenthPercentage: z.number().min(0).max(100).nullable().optional(),
  twelfthPercentage: z.number().min(0).max(100).nullable().optional(),
  hasDiploma: z.boolean().optional(),
  diplomaStream: z.string().trim().max(120).optional(),
  diplomaPercentage: z.number().min(0).max(100).nullable().optional(),
  higherEducationType: z.enum(['Nil', 'UG', 'PG']).optional(),
  ugDegree: z.string().trim().max(120).optional(),
  ugCgpa: z.number().min(0).max(10).nullable().optional(),
  pgDegree: z.string().trim().max(120).optional(),
  pgCgpa: z.number().min(0).max(10).nullable().optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  interests: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  nationality: z.string().trim().max(60).optional(),
  preferredLanguage: z
    .enum(['en', 'hi', 'ta', 'te', 'kn', 'ml', 'bn', 'mr', 'gu', 'pa', 'or', 'as', 'ur'])
    .optional(),
  themePreference: z.enum(['light', 'dark']).optional(),
  onboardingCompleted: z.boolean().optional(),
});

const progressUpdateSchema = z.object({
  currentStep: z.number().int().min(1).max(20),
  completedSteps: z.array(z.number().int().min(1).max(20)).max(20),
  documentChecklist: z.record(z.string(), z.boolean()),
  status: z.enum(['not_started', 'in_progress', 'completed']),
});

const aiChatSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  conversationId: z.string().trim().min(4).max(120).optional(),
  language: z
    .enum(['en', 'hi', 'ta', 'te', 'kn', 'ml', 'bn', 'mr', 'gu', 'pa', 'or', 'as', 'ur'])
    .default('en'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(20)
    .optional(),
});

const adminExamSchema = z.object({
  slug: z.string().trim().min(3).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(4).max(200),
  shortName: z.string().trim().min(2).max(60),
  conductingAuthority: z.string().trim().min(3).max(180),
  examCategory: z.string().trim().min(2).max(80),
  regionCode: z.string().trim().min(2).max(20),
  minQualification: z.enum(['10th', '12th', 'Diploma', 'Graduate', 'Postgraduate']),
  allowedStreams: z.array(z.string().trim()).default([]),
  minPercentage: z.number().min(0).max(100).nullable().optional(),
  minAge: z.number().int().min(15).max(60),
  maxAge: z.number().int().min(18).max(65),
  ageRelaxations: z.record(z.string(), z.number().int().min(0).max(30)).default({}),
  genderRestriction: z.enum(['Any', 'Male', 'Female']).default('Any'),
  domicileRequired: z.boolean().default(false),
  applicationFee: z.object({
    general: z.string().trim().min(1).max(180),
    scStPwbdWomen: z.string().trim().min(1).max(180),
    note: z.string().trim().max(300),
  }),
  examPattern: z.string().trim().min(5).max(500),
  requiredDocuments: z.array(z.string().trim().min(2)).min(1),
  officialWebsite: safeUrlSchema,
  notificationLink: safeUrlSchema,
  description: z.string().trim().min(10).max(1200),
  eligibilityNotes: z.string().trim().min(5).max(1000),
  dataSource: z.string().trim().min(3).max(200),
  lastVerifiedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

function sanitizeUser(user: {
  id: number;
  uid: string;
  name: string;
  email: string;
  role: string;
  createdAt?: Date;
}) {
  return {
    id: user.id,
    uid: user.uid,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

// ====================== HEALTH CHECK ======================
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// ====================== AUTH ROUTES ======================
app.post('/api/auth/register', authLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
    return;
  }

  try {
    const existing = await findUserByEmail(parsed.data.email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const uid = `local_${crypto.randomUUID()}`;
    const { user, profile } = await createLocalUser({
      uid,
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
    });

    const token = signSessionToken({ uid: user.uid, email: user.email, name: user.name });
    res.status(201).json({ token, user: sanitizeUser(user), profile });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Unable to complete registration right now.' });
  }
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid email and password.' });
    return;
  }

  try {
    const user = await findUserByEmail(parsed.data.email);
    if (!user || !user.passwordHash) {
      res.status(401).json({
        error: 'Invalid email or password. If you signed up with Google, use Google Sign-In.',
      });
      return;
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const profile = await getUserProfileByUserId(user.id);
    const token = signSessionToken({ uid: user.uid, email: user.email, name: user.name });
    res.json({ token, user: sanitizeUser(user), profile });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

app.post('/api/auth/forgot-password', authLimiter, async (req, res) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  try {
    const user = await findUserByEmail(parsed.data.email);
    if (!user || !user.passwordHash) {
      // Generic response to avoid account enumeration while remaining clear
      res.json({
        message: 'If a password-based account exists for this email, a recovery code has been prepared.',
      });
      return;
    }

    const recoveryCode = String(crypto.randomInt(100000, 999999));
    const codeHash = hashResetCode(recoveryCode);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await setResetCodeForUser(user.id, codeHash, expiresAt);

    // In environments without an outbound email provider, display the one-time code for immediate password reset verification
    res.json({
      message: 'Recovery code generated (valid for 15 minutes).',
      previewRecoveryCode: recoveryCode,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Unable to start password recovery.' });
  }
});

app.post('/api/auth/reset-password', authLimiter, async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid reset request.' });
    return;
  }

  try {
    const user = await findUserByEmail(parsed.data.email);
    if (!user || !user.resetTokenHash || !user.resetTokenExpiresAt) {
      res.status(400).json({ error: 'Invalid or expired recovery code.' });
      return;
    }
    if (new Date() > new Date(user.resetTokenExpiresAt)) {
      res.status(400).json({ error: 'Recovery code has expired. Please request a new one.' });
      return;
    }

    const incomingHash = hashResetCode(parsed.data.code);
    if (incomingHash !== user.resetTokenHash) {
      res.status(400).json({ error: 'Incorrect recovery code.' });
      return;
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    await updateUserPassword(user.id, newHash);
    res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Unable to reset password right now.' });
  }
});

app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.dbUser!;
    const profile = await getUserProfileByUserId(user.id);
    res.json({ user: sanitizeUser(user), profile });
  } catch (error) {
    console.error('Fetch current user failed:', error);
    res.status(500).json({ error: 'Unable to load account details.' });
  }
});

app.delete('/api/account', requireAuth, async (req: AuthRequest, res) => {
  try {
    await deleteUserAccount(req.dbUser!.id);
    res.json({ message: 'Your account and all associated personal data have been permanently deleted.' });
  } catch (error) {
    console.error('Delete account failed:', error);
    res.status(500).json({ error: 'Unable to delete account right now.' });
  }
});

// ====================== PROFILE ROUTES ======================
app.get('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const profile = await getUserProfileByUserId(req.dbUser!.id);
    res.json({ profile });
  } catch (error) {
    console.error('Profile fetch failed:', error);
    res.status(500).json({ error: 'Unable to load profile.' });
  }
});

app.put('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data.' });
    return;
  }

  // Enforce compulsory Personal & Regional Details + Skills on full profile / onboarding submissions
  // (Quick language or theme toggles only send preferredLanguage or themePreference)
  const data = parsed.data;
  const isPreferenceOnlyPatch =
    Object.keys(data).every((k) => k === 'preferredLanguage' || k === 'themePreference');

  if (!isPreferenceOnlyPatch && data.onboardingCompleted) {
    if (!data.name || data.name.trim().length < 2) {
      res.status(400).json({ error: 'Full Name is required in Personal & Regional Details.' });
      return;
    }
    if (!data.dateOfBirth) {
      res.status(400).json({ error: 'Date of Birth is required in Personal & Regional Details.' });
      return;
    }
    if (!data.gender) {
      res.status(400).json({ error: 'Gender is required in Personal & Regional Details.' });
      return;
    }
    if (!data.stateUt || data.stateUt.trim().length === 0) {
      res.status(400).json({ error: 'State / Union Territory is required in Personal & Regional Details.' });
      return;
    }
    if (!data.category) {
      res.status(400).json({ error: 'Category is required in Personal & Regional Details.' });
      return;
    }
    if (!data.nationality || data.nationality.trim().length === 0) {
      res.status(400).json({ error: 'Nationality is required in Personal & Regional Details.' });
      return;
    }
    if (!data.skills || data.skills.length === 0) {
      res.status(400).json({ error: 'Please select or add at least one skill.' });
      return;
    }
    if (data.tenthPercentage === null || data.tenthPercentage === undefined) {
      res.status(400).json({ error: 'Class 10 percentage is required in Educational Qualifications.' });
      return;
    }
    if (data.higherEducationType === 'UG' && (data.ugCgpa === null || data.ugCgpa === undefined)) {
      res.status(400).json({ error: 'Please enter your UG CGPA.' });
      return;
    }
    if (data.higherEducationType === 'PG' && (data.pgCgpa === null || data.pgCgpa === undefined)) {
      res.status(400).json({ error: 'Please enter your PG CGPA.' });
      return;
    }
  }

  try {
    const { user, profile } = await updateUserProfile(req.dbUser!.id, data);
    res.json({ user: sanitizeUser(user), profile });
  } catch (error) {
    console.error('Profile update failed:', error);
    res.status(500).json({ error: 'Unable to save profile.' });
  }
});

// ====================== REGIONS & EXAMINATIONS ======================
app.get('/api/regions', async (_req, res) => {
  try {
    const regionList = await listRegionsWithCounts();
    res.json({ regions: regionList });
  } catch (error) {
    console.error('Failed to fetch regions:', error);
    res.status(500).json({ error: 'Unable to load Indian states and Union Territories.' });
  }
});

app.get('/api/examinations', async (req, res) => {
  try {
    const regionCode = typeof req.query.regionCode === 'string' ? req.query.regionCode : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const includeAllIndia = req.query.includeAllIndia === 'true';

    const exams = await listExaminations({ regionCode, category, search, includeAllIndia });
    res.json({ examinations: exams, total: exams.length });
  } catch (error) {
    console.error('Failed to fetch examinations:', error);
    res.status(500).json({ error: 'Unable to load examinations catalog.' });
  }
});

app.get('/api/examinations/:idOrSlug', async (req, res) => {
  try {
    const exam = await getExaminationByIdOrSlug(String(req.params.idOrSlug));
    if (!exam) {
      res.status(404).json({ error: 'Examination not found.' });
      return;
    }
    res.json({ examination: exam });
  } catch (error) {
    console.error('Failed to fetch examination:', error);
    res.status(500).json({ error: 'Unable to load examination details.' });
  }
});

// ====================== ADMIN EXAMINATION MANAGEMENT ======================
app.post('/api/admin/examinations', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const parsed = adminExamSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid examination fields.' });
    return;
  }

  try {
    const regionRow = await getRegionByCode(parsed.data.regionCode);
    if (!regionRow) {
      res.status(400).json({ error: 'Selected region code does not exist.' });
      return;
    }

    const created = await createExaminationAdmin({
      slug: parsed.data.slug,
      name: parsed.data.name,
      shortName: parsed.data.shortName,
      conductingAuthority: parsed.data.conductingAuthority,
      examCategory: parsed.data.examCategory,
      regionId: regionRow.id,
      regionName: regionRow.name,
      minQualification: parsed.data.minQualification,
      allowedStreams: parsed.data.allowedStreams,
      minPercentage: parsed.data.minPercentage ?? null,
      minAge: parsed.data.minAge,
      maxAge: parsed.data.maxAge,
      ageRelaxations: parsed.data.ageRelaxations,
      genderRestriction: parsed.data.genderRestriction,
      domicileRequired: parsed.data.domicileRequired,
      applicationFee: parsed.data.applicationFee,
      examPattern: parsed.data.examPattern,
      requiredDocuments: parsed.data.requiredDocuments,
      applicationSteps: [
        {
          stepNumber: 1,
          title: 'Verify Official Notification',
          detail: `Download the official notification from ${parsed.data.officialWebsite} to confirm dates, vacancies, and syllabus.`,
          tip: 'Confirm age cut-off date before applying.',
        },
        {
          stepNumber: 2,
          title: 'Register on Official Portal',
          detail: `Complete online registration at ${parsed.data.officialWebsite} with accurate personal and academic details.`,
          tip: 'Keep scanned photo, signature, and ID ready.',
        },
        {
          stepNumber: 3,
          title: 'Submit Application & Fee',
          detail: 'Fill the form carefully, pay the prescribed fee via the official portal if applicable, and download the confirmation receipt.',
          tip: 'Verify all entries against your Class 10 certificate.',
        },
      ],
      skillsMatched: ['General Studies', 'Quantitative Aptitude', 'Communication'],
      interestsMatched: ['Public Service', parsed.data.examCategory],
      officialWebsite: parsed.data.officialWebsite,
      notificationLink: parsed.data.notificationLink,
      description: parsed.data.description,
      eligibilityNotes: parsed.data.eligibilityNotes,
      dataSource: parsed.data.dataSource,
      lastVerifiedDate: parsed.data.lastVerifiedDate,
      needsVerification: true,
    });

    res.status(201).json({ examination: created });
  } catch (error) {
    console.error('Admin create exam failed:', error);
    res.status(500).json({ error: 'Unable to create examination. Ensure the slug is unique.' });
  }
});

app.put('/api/admin/examinations/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid examination ID.' });
    return;
  }

  const partialSchema = adminExamSchema.partial();
  const parsed = partialSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update fields.' });
    return;
  }

  try {
    const patch: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.regionCode) {
      const regionRow = await getRegionByCode(parsed.data.regionCode);
      if (!regionRow) {
        res.status(400).json({ error: 'Invalid region code.' });
        return;
      }
      patch.regionId = regionRow.id;
      patch.regionName = regionRow.name;
      delete patch.regionCode;
    }

    const updated = await updateExaminationAdmin(id, patch);
    if (!updated) {
      res.status(404).json({ error: 'Examination not found.' });
      return;
    }
    res.json({ examination: updated });
  } catch (error) {
    console.error('Admin update exam failed:', error);
    res.status(500).json({ error: 'Unable to update examination.' });
  }
});

app.delete('/api/admin/examinations/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid examination ID.' });
    return;
  }
  try {
    await deleteExaminationAdmin(id);
    res.json({ message: 'Examination removed.' });
  } catch (error) {
    console.error('Admin delete exam failed:', error);
    res.status(500).json({ error: 'Unable to delete examination.' });
  }
});

// ====================== SAVED EXAMINATIONS ======================
app.get('/api/saved-exams', requireAuth, async (req: AuthRequest, res) => {
  try {
    const saved = await getSavedExamsForUser(req.dbUser!.id);
    res.json({ savedExams: saved });
  } catch (error) {
    console.error('Fetch saved exams failed:', error);
    res.status(500).json({ error: 'Unable to load saved examinations.' });
  }
});

app.post('/api/saved-exams/:examId', requireAuth, async (req: AuthRequest, res) => {
  const examId = Number(req.params.examId);
  if (!Number.isInteger(examId) || examId <= 0) {
    res.status(400).json({ error: 'Invalid examination ID.' });
    return;
  }
  try {
    await saveExamForUser(req.dbUser!.id, examId);
    res.status(201).json({ examId, saved: true });
  } catch (error) {
    console.error('Save exam failed:', error);
    res.status(500).json({ error: 'Unable to save examination.' });
  }
});

app.delete('/api/saved-exams/:examId', requireAuth, async (req: AuthRequest, res) => {
  const examId = Number(req.params.examId);
  if (!Number.isInteger(examId) || examId <= 0) {
    res.status(400).json({ error: 'Invalid examination ID.' });
    return;
  }
  try {
    await unsaveExamForUser(req.dbUser!.id, examId);
    res.json({ examId, saved: false });
  } catch (error) {
    console.error('Unsave exam failed:', error);
    res.status(500).json({ error: 'Unable to remove saved examination.' });
  }
});

// ====================== APPLICATION PROGRESS ======================
app.get('/api/progress', requireAuth, async (req: AuthRequest, res) => {
  try {
    const items = await getProgressForUser(req.dbUser!.id);
    res.json({ progress: items });
  } catch (error) {
    console.error('Fetch progress failed:', error);
    res.status(500).json({ error: 'Unable to load application progress.' });
  }
});

app.put('/api/progress/:examId', requireAuth, async (req: AuthRequest, res) => {
  const examId = Number(req.params.examId);
  if (!Number.isInteger(examId) || examId <= 0) {
    res.status(400).json({ error: 'Invalid examination ID.' });
    return;
  }

  const parsed = progressUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid progress payload.' });
    return;
  }

  try {
    const updated = await upsertProgressForUser(req.dbUser!.id, examId, parsed.data);
    res.json({ progress: updated });
  } catch (error) {
    console.error('Save progress failed:', error);
    res.status(500).json({ error: 'Unable to save application progress.' });
  }
});

// ====================== AI ASSISTANT (GEMINI + RAG) ======================
app.get('/api/ai/history', requireAuth, async (req: AuthRequest, res) => {
  try {
    const conversationId =
      typeof req.query.conversationId === 'string' ? req.query.conversationId : undefined;
    const messages = await getChatHistoryForUser(req.dbUser!.id, conversationId);
    res.json({ messages });
  } catch (error) {
    console.error('Fetch AI history failed:', error);
    res.status(500).json({ error: 'Unable to load conversation history.' });
  }
});

app.delete('/api/ai/history/:conversationId', requireAuth, async (req: AuthRequest, res) => {
  try {
    await deleteChatConversation(req.dbUser!.id, String(req.params.conversationId));
    res.json({ cleared: true });
  } catch (error) {
    console.error('Delete AI history failed:', error);
    res.status(500).json({ error: 'Unable to clear conversation.' });
  }
});

app.post('/api/ai/chat', aiLimiter, optionalAuth, async (req: AuthRequest, res) => {
  const parsed = aiChatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid chat message.' });
    return;
  }

  try {
    const { message, language } = parsed.data;
    const conversationId = parsed.data.conversationId || `conv_${crypto.randomUUID()}`;

    // 1. Load user profile if signed in
    let userProfileSummary = 'Guest user (no saved personal profile yet).';
    let profileRow = null;
    if (req.dbUser) {
      profileRow = await getUserProfileByUserId(req.dbUser.id);
      const age = calculateAgeFromDob(profileRow?.dateOfBirth);
      userProfileSummary = [
        `Name: ${req.dbUser.name}`,
        `Age: ${age !== null ? `${age} years (DOB: ${profileRow?.dateOfBirth})` : 'Not provided'}`,
        `Education: ${profileRow?.educationLevel || 'Not specified'} (${profileRow?.degreeStream || 'Any Stream'})`,
        `10th %: ${profileRow?.tenthPercentage ?? 'Not provided'} | 12th %: ${profileRow?.twelfthPercentage ?? 'N/A'}`,
        `Diploma: ${profileRow?.hasDiploma ? `${profileRow.diplomaStream || 'Yes'} (${profileRow.diplomaPercentage ?? 'N/A'}%)` : 'No'}`,
        `Higher Education (${profileRow?.higherEducationType || 'UG'}): UG=${profileRow?.ugDegree || 'N/A'} (CGPA: ${profileRow?.ugCgpa ?? 'N/A'}) | PG=${profileRow?.pgDegree || 'N/A'} (CGPA: ${profileRow?.pgCgpa ?? 'N/A'})`,
        `State/UT: ${profileRow?.stateUt || 'Not specified'}`,
        `Category: ${profileRow?.category || 'General'}`,
        `Gender: ${profileRow?.gender || 'Prefer not to say'}`,
        `Skills: ${(profileRow?.skills ?? []).join(', ') || 'None specified'}`,
        `Interests: ${(profileRow?.interests ?? []).join(', ') || 'None specified'}`,
      ].join('\n');
    }

    // 2. RAG retrieval over verified PostgreSQL examinations catalog
    const allExams = await listExaminations();
    const qLower = message.toLowerCase();
    const tokens = qLower
      .replace(/[^a-z0-9\s+]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2);

    const scoredExams = allExams.map((exam) => {
      let score = 0;
      const haystack = `${exam.name} ${exam.shortName} ${exam.conductingAuthority} ${exam.regionName} ${exam.examCategory} ${exam.minQualification} ${exam.description}`.toLowerCase();

      for (const t of tokens) {
        if (exam.shortName.toLowerCase().includes(t)) score += 6;
        if (exam.regionName.toLowerCase().includes(t)) score += 5;
        if (exam.examCategory.toLowerCase().includes(t)) score += 3;
        if (haystack.includes(t)) score += 2;
      }

      if (profileRow?.stateUt && exam.regionName.toLowerCase() === profileRow.stateUt.toLowerCase()) {
        score += 2;
      }
      if (exam.regionName === 'All India') {
        score += 1;
      }

      return { exam, score };
    });

    scoredExams.sort((a, b) => b.score - a.score);
    const topExams = scoredExams.slice(0, 10).map((item) => item.exam);

    const matchedExamsContext = topExams
      .map((ex) => {
        const evalResult = evaluateEligibility(ex, profileRow);
        return [
          `- ${ex.name} (${ex.shortName}) | Authority: ${ex.conductingAuthority} | Region: ${ex.regionName}`,
          `  Min Qualification: ${ex.minQualification}${ex.allowedStreams.length ? ` (Streams: ${ex.allowedStreams.join(', ')})` : ''} | Age: ${ex.minAge}-${ex.maxAge}y (Effective max for user: ${evalResult.effectiveMaxAge}y)`,
          `  Pattern: ${ex.examPattern}`,
          `  Indicative Fee: General ${ex.applicationFee.general} | Reserved/Women: ${ex.applicationFee.scStPwbdWomen}`,
          `  User Computed Status: ${evalResult.status}${evalResult.unmetRequirements.length ? ` (Unmet: ${evalResult.unmetRequirements.join('; ')})` : ''}`,
          `  Official Website: ${ex.officialWebsite} | Verified: ${ex.lastVerifiedDate}`,
        ].join('\n');
      })
      .join('\n\n');

    // 3. Gather conversation history (DB if authenticated, else client-provided session history)
    let history: Array<{ role: 'user' | 'assistant'; content: string }> = parsed.data.history ?? [];
    if (req.dbUser && parsed.data.conversationId) {
      const dbHistory = await getChatHistoryForUser(req.dbUser.id, conversationId);
      if (dbHistory.length > 0) {
        history = dbHistory.map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content,
        }));
      }
    }

    // 4. Call Gemini 4 Hydrogen on the server
    const reply = await generateAssistantReply({
      language,
      userProfileSummary,
      matchedExamsContext,
      history,
      userMessage: message,
    });

    // 5. Persist chat turn for authenticated users
    if (req.dbUser) {
      await appendChatMessages(req.dbUser.id, conversationId, language, message, reply);
    }

    res.json({
      reply,
      conversationId,
      referencedExams: topExams.slice(0, 4).map((e) => ({
        id: e.id,
        slug: e.slug,
        shortName: e.shortName,
        officialWebsite: e.officialWebsite,
      })),
    });
  } catch (error: unknown) {
    console.error('AI chat error:', error);
    const errMsg = error instanceof Error ? error.message : 'AI service error';
    if (errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('429')) {
      res.status(429).json({
        error: 'The AI assistant is experiencing high demand. Please wait a moment and try again.',
      });
      return;
    }
    if (errMsg.includes('GEMINI_API_KEY') || errMsg.includes('API_KEY_INVALID') || errMsg.includes('403')) {
      res.status(503).json({
        error: 'The AI assistant API key is not configured or needs verification in Settings > Secrets.',
      });
      return;
    }
    res.status(502).json({
      error: 'Unable to reach the AI assistant right now. Please try again shortly.',
    });
  }
});

// ====================== FRONTEND SERVING (VITE DEV / DIST PROD) ======================
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GovPath AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start GovPath AI server:', err);
  process.exit(1);
});
