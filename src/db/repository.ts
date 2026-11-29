import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  aiChatMessages,
  applicationProgress,
  examinations,
  regions,
  savedExaminations,
  userProfiles,
  users,
} from './schema.ts';
import { ensureSeeded } from './seed.ts';

const ADMIN_EMAILS = new Set(['vedanagapriya@gmail.com']);

export function isEmailAdmin(email: string): boolean {
  return ADMIN_EMAILS.has(email.trim().toLowerCase());
}

export async function getOrCreateFirebaseUser(uid: string, email: string, name?: string) {
  try {
    const cleanEmail = email.trim().toLowerCase();
    const displayName = (name && name.trim()) || cleanEmail.split('@')[0] || 'GovPath User';
    const role = isEmailAdmin(cleanEmail) ? 'admin' : 'user';

    // Check if an account already exists with this email (e.g. email/password user signing in with Google)
    const existingByEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    let userRow;
    if (existingByEmail.length > 0) {
      const updated = await db
        .update(users)
        .set({
          uid,
          role: existingByEmail[0].role === 'admin' || role === 'admin' ? 'admin' : 'user',
        })
        .where(eq(users.id, existingByEmail[0].id))
        .returning();
      userRow = updated[0];
    } else {
      const inserted = await db
        .insert(users)
        .values({
          uid,
          email: cleanEmail,
          name: displayName,
          role,
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: {
            email: cleanEmail,
          },
        })
        .returning();
      userRow = inserted[0];
    }

    await db
      .insert(userProfiles)
      .values({ userId: userRow.id })
      .onConflictDoNothing({ target: userProfiles.userId });

    return userRow;
  } catch (error) {
    console.error('Failed to sync user record:', error);
    throw new Error('Unable to sync user account right now.', { cause: error });
  }
}

export async function findUserByUid(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Failed to find user by UID:', error);
    throw new Error('Unable to retrieve user account.', { cause: error });
  }
}

export async function findUserByEmail(email: string) {
  try {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email.trim().toLowerCase()))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Failed to find user by email:', error);
    throw new Error('Unable to look up account.', { cause: error });
  }
}

export async function createLocalUser(params: {
  uid: string;
  name: string;
  email: string;
  passwordHash: string;
}) {
  try {
    const cleanEmail = params.email.trim().toLowerCase();
    const role = isEmailAdmin(cleanEmail) ? 'admin' : 'user';
    const [created] = await db
      .insert(users)
      .values({
        uid: params.uid,
        name: params.name.trim(),
        email: cleanEmail,
        passwordHash: params.passwordHash,
        role,
      })
      .returning();

    const [profile] = await db
      .insert(userProfiles)
      .values({ userId: created.id })
      .onConflictDoNothing({ target: userProfiles.userId })
      .returning();

    const finalProfile =
      profile ??
      (await db.select().from(userProfiles).where(eq(userProfiles.userId, created.id)).limit(1))[0];

    return { user: created, profile: finalProfile };
  } catch (error) {
    console.error('Failed to create local user:', error);
    throw new Error('Unable to create user account.', { cause: error });
  }
}

export async function setResetCodeForUser(userId: number, resetTokenHash: string, expiresAt: Date) {
  try {
    await db
      .update(users)
      .set({ resetTokenHash, resetTokenExpiresAt: expiresAt })
      .where(eq(users.id, userId));
  } catch (error) {
    console.error('Failed to store reset code:', error);
    throw new Error('Unable to initiate password recovery.', { cause: error });
  }
}

export async function updateUserPassword(userId: number, passwordHash: string) {
  try {
    await db
      .update(users)
      .set({
        passwordHash,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
      })
      .where(eq(users.id, userId));
  } catch (error) {
    console.error('Failed to update user password:', error);
    throw new Error('Unable to reset password.', { cause: error });
  }
}

export async function getUserProfileByUserId(userId: number) {
  try {
    const rows = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1);

    if (rows[0]) return rows[0];

    const [created] = await db
      .insert(userProfiles)
      .values({ userId })
      .onConflictDoNothing({ target: userProfiles.userId })
      .returning();

    return created;
  } catch (error) {
    console.error('Failed to fetch user profile:', error);
    throw new Error('Unable to load user profile.', { cause: error });
  }
}

export async function updateUserProfile(
  userId: number,
  data: {
    name?: string;
    dateOfBirth?: string | null;
    gender?: string;
    stateUt?: string;
    category?: string;
    educationLevel?: string;
    degreeStream?: string;
    marksPercentage?: number | null;
    cgpa?: number | null;
    tenthPercentage?: number | null;
    twelfthPercentage?: number | null;
    hasDiploma?: boolean;
    diplomaStream?: string;
    diplomaPercentage?: number | null;
    higherEducationType?: string;
    ugDegree?: string;
    ugCgpa?: number | null;
    pgDegree?: string;
    pgCgpa?: number | null;
    skills?: string[];
    interests?: string[];
    nationality?: string;
    preferredLanguage?: string;
    themePreference?: string;
    onboardingCompleted?: boolean;
  }
) {
  try {
    if (data.name && data.name.trim().length > 0) {
      await db.update(users).set({ name: data.name.trim() }).where(eq(users.id, userId));
    }

    const { name: _name, ...profilePatch } = data;
    const [updated] = await db
      .insert(userProfiles)
      .values({
        userId,
        ...profilePatch,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: userProfiles.userId,
        set: {
          ...profilePatch,
          updatedAt: new Date(),
        },
      })
      .returning();

    const [userRow] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    return { user: userRow, profile: updated };
  } catch (error) {
    console.error('Failed to update user profile:', error);
    throw new Error('Unable to save profile changes.', { cause: error });
  }
}

export async function deleteUserAccount(userId: number) {
  try {
    await db.delete(users).where(eq(users.id, userId));
  } catch (error) {
    console.error('Failed to delete account:', error);
    throw new Error('Unable to delete account right now.', { cause: error });
  }
}

export async function listRegionsWithCounts() {
  try {
    await ensureSeeded();
    const regionRows = await db
      .select()
      .from(regions)
      .orderBy(
        sql`CASE ${regions.regionType} WHEN 'All India' THEN 0 WHEN 'State' THEN 1 ELSE 2 END`,
        asc(regions.name)
      );

    const examCounts = await db
      .select({
        regionId: examinations.regionId,
        examCount: sql<number>`count(*)::int`,
      })
      .from(examinations)
      .groupBy(examinations.regionId);

    const countMap = new Map(examCounts.map((c) => [c.regionId, c.examCount]));

    return regionRows.map((r) => ({
      ...r,
      examCount: countMap.get(r.id) ?? 0,
    }));
  } catch (error) {
    console.error('Failed to list regions:', error);
    throw new Error('Unable to load regions.', { cause: error });
  }
}

export async function listExaminations(filters?: {
  regionCode?: string;
  includeAllIndia?: boolean;
  category?: string;
  search?: string;
}) {
  try {
    await ensureSeeded();
    const conditions = [];

    if (filters?.regionCode && filters.regionCode !== 'ALL') {
      const targetCodes =
        filters.includeAllIndia && filters.regionCode !== 'ALL_INDIA'
          ? [filters.regionCode, 'ALL_INDIA']
          : [filters.regionCode];

      const matchedRegions = await db
        .select({ id: regions.id })
        .from(regions)
        .where(inArray(regions.code, targetCodes));

      const regionIds = matchedRegions.map((r) => r.id);
      if (regionIds.length === 0) return [];
      conditions.push(inArray(examinations.regionId, regionIds));
    }

    if (filters?.category && filters.category !== 'ALL') {
      conditions.push(eq(examinations.examCategory, filters.category));
    }

    if (filters?.search && filters.search.trim().length > 0) {
      const q = `%${filters.search.trim()}%`;
      conditions.push(
        or(
          ilike(examinations.name, q),
          ilike(examinations.shortName, q),
          ilike(examinations.conductingAuthority, q),
          ilike(examinations.regionName, q),
          ilike(examinations.examCategory, q),
          ilike(examinations.description, q)
        )
      );
    }

    const rows =
      conditions.length > 0
        ? await db
            .select()
            .from(examinations)
            .where(and(...conditions))
            .orderBy(asc(examinations.regionId), asc(examinations.name))
        : await db
            .select()
            .from(examinations)
            .orderBy(asc(examinations.regionId), asc(examinations.name));

    return rows;
  } catch (error) {
    console.error('Failed to list examinations:', error);
    throw new Error('Unable to load examinations.', { cause: error });
  }
}

export async function getExaminationByIdOrSlug(idOrSlug: string) {
  try {
    await ensureSeeded();
    const numericId = Number(idOrSlug);
    const rows = Number.isInteger(numericId) && numericId > 0
      ? await db.select().from(examinations).where(eq(examinations.id, numericId)).limit(1)
      : await db.select().from(examinations).where(eq(examinations.slug, idOrSlug)).limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error('Failed to fetch examination:', error);
    throw new Error('Unable to load examination details.', { cause: error });
  }
}

export async function createExaminationAdmin(input: typeof examinations.$inferInsert) {
  try {
    await ensureSeeded();
    const [created] = await db.insert(examinations).values(input).returning();
    return created;
  } catch (error) {
    console.error('Failed to create examination:', error);
    throw new Error('Unable to create examination record.', { cause: error });
  }
}

export async function updateExaminationAdmin(
  id: number,
  patch: Partial<typeof examinations.$inferInsert>
) {
  try {
    const [updated] = await db
      .update(examinations)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(examinations.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Failed to update examination:', error);
    throw new Error('Unable to update examination record.', { cause: error });
  }
}

export async function deleteExaminationAdmin(id: number) {
  try {
    await db.delete(examinations).where(eq(examinations.id, id));
  } catch (error) {
    console.error('Failed to delete examination:', error);
    throw new Error('Unable to delete examination record.', { cause: error });
  }
}

export async function getSavedExamsForUser(userId: number) {
  try {
    return await db
      .select({
        examId: savedExaminations.examId,
        savedAt: savedExaminations.savedAt,
      })
      .from(savedExaminations)
      .where(eq(savedExaminations.userId, userId))
      .orderBy(desc(savedExaminations.savedAt));
  } catch (error) {
    console.error('Failed to load saved exams:', error);
    throw new Error('Unable to load saved examinations.', { cause: error });
  }
}

export async function saveExamForUser(userId: number, examId: number) {
  try {
    await db
      .insert(savedExaminations)
      .values({ userId, examId })
      .onConflictDoNothing({ target: [savedExaminations.userId, savedExaminations.examId] });
  } catch (error) {
    console.error('Failed to save exam:', error);
    throw new Error('Unable to save examination.', { cause: error });
  }
}

export async function unsaveExamForUser(userId: number, examId: number) {
  try {
    await db
      .delete(savedExaminations)
      .where(and(eq(savedExaminations.userId, userId), eq(savedExaminations.examId, examId)));
  } catch (error) {
    console.error('Failed to remove saved exam:', error);
    throw new Error('Unable to remove saved examination.', { cause: error });
  }
}

export async function getProgressForUser(userId: number) {
  try {
    return await db
      .select()
      .from(applicationProgress)
      .where(eq(applicationProgress.userId, userId))
      .orderBy(desc(applicationProgress.updatedAt));
  } catch (error) {
    console.error('Failed to load progress:', error);
    throw new Error('Unable to load application progress.', { cause: error });
  }
}

export async function upsertProgressForUser(
  userId: number,
  examId: number,
  payload: {
    currentStep: number;
    completedSteps: number[];
    documentChecklist: Record<string, boolean>;
    status: string;
  }
) {
  try {
    const [row] = await db
      .insert(applicationProgress)
      .values({
        userId,
        examId,
        currentStep: payload.currentStep,
        completedSteps: payload.completedSteps,
        documentChecklist: payload.documentChecklist,
        status: payload.status,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [applicationProgress.userId, applicationProgress.examId],
        set: {
          currentStep: payload.currentStep,
          completedSteps: payload.completedSteps,
          documentChecklist: payload.documentChecklist,
          status: payload.status,
          updatedAt: new Date(),
        },
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Failed to save application progress:', error);
    throw new Error('Unable to save application progress.', { cause: error });
  }
}

export async function getChatHistoryForUser(userId: number, conversationId?: string) {
  try {
    const conditions = [eq(aiChatMessages.userId, userId)];
    if (conversationId) {
      conditions.push(eq(aiChatMessages.conversationId, conversationId));
    }
    return await db
      .select()
      .from(aiChatMessages)
      .where(and(...conditions))
      .orderBy(asc(aiChatMessages.createdAt));
  } catch (error) {
    console.error('Failed to fetch chat history:', error);
    throw new Error('Unable to load chat history.', { cause: error });
  }
}

export async function appendChatMessages(
  userId: number,
  conversationId: string,
  language: string,
  userContent: string,
  assistantContent: string
) {
  try {
    await db.insert(aiChatMessages).values([
      {
        userId,
        conversationId,
        role: 'user',
        content: userContent,
        language,
      },
      {
        userId,
        conversationId,
        role: 'assistant',
        content: assistantContent,
        language,
      },
    ]);
  } catch (error) {
    console.error('Failed to save chat messages:', error);
    throw new Error('Unable to store conversation history.', { cause: error });
  }
}

export async function deleteChatConversation(userId: number, conversationId: string) {
  try {
    await db
      .delete(aiChatMessages)
      .where(
        and(eq(aiChatMessages.userId, userId), eq(aiChatMessages.conversationId, conversationId))
      );
  } catch (error) {
    console.error('Failed to delete conversation:', error);
    throw new Error('Unable to clear conversation.', { cause: error });
  }
}
