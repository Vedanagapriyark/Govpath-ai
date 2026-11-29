import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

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

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('user'),
  resetTokenHash: text('reset_token_hash'),
  resetTokenExpiresAt: timestamp('reset_token_expires_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userProfiles = pgTable('user_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  dateOfBirth: text('date_of_birth'),
  gender: text('gender').default('Prefer not to say'),
  stateUt: text('state_ut').default(''),
  category: text('category').default('General'),
  educationLevel: text('education_level').default('Graduate'),
  degreeStream: text('degree_stream').default('Any Stream'),
  tenthPercentage: real('tenth_percentage'),
  twelfthPercentage: real('twelfth_percentage'),
  hasDiploma: boolean('has_diploma').default(false).notNull(),
  diplomaStream: text('diploma_stream').default(''),
  diplomaPercentage: real('diploma_percentage'),
  higherEducationType: text('higher_education_type').default('UG').notNull(), // 'Nil' | 'UG' | 'PG'
  ugDegree: text('ug_degree').default(''),
  ugCgpa: real('ug_cgpa'),
  pgDegree: text('pg_degree').default(''),
  pgCgpa: real('pg_cgpa'),
  marksPercentage: real('marks_percentage'),
  cgpa: real('cgpa'),
  skills: jsonb('skills').$type<string[]>().default([]).notNull(),
  interests: jsonb('interests').$type<string[]>().default([]).notNull(),
  nationality: text('nationality').default('Indian').notNull(),
  preferredLanguage: text('preferred_language').default('en').notNull(),
  themePreference: text('theme_preference').default('light').notNull(),
  onboardingCompleted: boolean('onboarding_completed').default(false).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const regions = pgTable('regions', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull().unique(),
  regionType: text('region_type').notNull(), // 'All India' | 'State' | 'Union Territory'
  pscName: text('psc_name').notNull(),
  pscUrl: text('psc_url').notNull(),
});

export const examinations = pgTable('examinations', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  conductingAuthority: text('conducting_authority').notNull(),
  examCategory: text('exam_category').notNull(),
  regionId: integer('region_id')
    .references(() => regions.id, { onDelete: 'restrict' })
    .notNull(),
  regionName: text('region_name').notNull(),
  minQualification: text('min_qualification').notNull(),
  allowedStreams: jsonb('allowed_streams').$type<string[]>().default([]).notNull(),
  minPercentage: real('min_percentage'),
  minAge: integer('min_age').notNull(),
  maxAge: integer('max_age').notNull(),
  ageRelaxations: jsonb('age_relaxations').$type<Record<string, number>>().default({}).notNull(),
  genderRestriction: text('gender_restriction').default('Any').notNull(),
  domicileRequired: boolean('domicile_required').default(false).notNull(),
  applicationFee: jsonb('application_fee').$type<ApplicationFeeInfo>().notNull(),
  examPattern: text('exam_pattern').notNull(),
  requiredDocuments: jsonb('required_documents').$type<string[]>().default([]).notNull(),
  applicationSteps: jsonb('application_steps').$type<ApplicationStep[]>().default([]).notNull(),
  skillsMatched: jsonb('skills_matched').$type<string[]>().default([]).notNull(),
  interestsMatched: jsonb('interests_matched').$type<string[]>().default([]).notNull(),
  officialWebsite: text('official_website').notNull(),
  notificationLink: text('notification_link').notNull(),
  description: text('description').notNull(),
  eligibilityNotes: text('eligibility_notes').notNull(),
  dataSource: text('data_source').notNull(),
  lastVerifiedDate: text('last_verified_date').notNull(),
  needsVerification: boolean('needs_verification').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const applicationProgress = pgTable(
  'application_progress',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    examId: integer('exam_id')
      .references(() => examinations.id, { onDelete: 'cascade' })
      .notNull(),
    currentStep: integer('current_step').default(1).notNull(),
    completedSteps: jsonb('completed_steps').$type<number[]>().default([]).notNull(),
    documentChecklist: jsonb('document_checklist').$type<Record<string, boolean>>().default({}).notNull(),
    status: text('status').default('not_started').notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('app_progress_user_exam_idx').on(table.userId, table.examId)]
);

export const savedExaminations = pgTable(
  'saved_examinations',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    examId: integer('exam_id')
      .references(() => examinations.id, { onDelete: 'cascade' })
      .notNull(),
    savedAt: timestamp('saved_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('saved_exam_user_exam_idx').on(table.userId, table.examId)]
);

export const aiChatMessages = pgTable('ai_chat_messages', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  conversationId: text('conversation_id').notNull(),
  role: text('role').notNull(), // 'user' | 'assistant'
  content: text('content').notNull(),
  language: text('language').default('en').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(userProfiles, {
    fields: [users.id],
    references: [userProfiles.userId],
  }),
  progress: many(applicationProgress),
  savedExams: many(savedExaminations),
  chatMessages: many(aiChatMessages),
}));

export const userProfilesRelations = relations(userProfiles, ({ one }) => ({
  user: one(users, {
    fields: [userProfiles.userId],
    references: [users.id],
  }),
}));

export const regionsRelations = relations(regions, ({ many }) => ({
  examinations: many(examinations),
}));

export const examinationsRelations = relations(examinations, ({ one, many }) => ({
  region: one(regions, {
    fields: [examinations.regionId],
    references: [regions.id],
  }),
  progress: many(applicationProgress),
  savedBy: many(savedExaminations),
}));

export const applicationProgressRelations = relations(applicationProgress, ({ one }) => ({
  user: one(users, {
    fields: [applicationProgress.userId],
    references: [users.id],
  }),
  examination: one(examinations, {
    fields: [applicationProgress.examId],
    references: [examinations.id],
  }),
}));

export const savedExaminationsRelations = relations(savedExaminations, ({ one }) => ({
  user: one(users, {
    fields: [savedExaminations.userId],
    references: [users.id],
  }),
  examination: one(examinations, {
    fields: [savedExaminations.examId],
    references: [examinations.id],
  }),
}));

export const aiChatMessagesRelations = relations(aiChatMessages, ({ one }) => ({
  user: one(users, {
    fields: [aiChatMessages.userId],
    references: [users.id],
  }),
}));
