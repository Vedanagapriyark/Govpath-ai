import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { examinations, regions } from './schema.ts';
import { SEED_EXAMINATIONS, SEED_REGIONS } from './seedData.ts';

let seededOnce = false;
let seedingPromise: Promise<void> | null = null;

async function runSeed(): Promise<void> {
  try {
    const [{ value: regionCount }] = await db.select({ value: count() }).from(regions);
    const [{ value: examCount }] = await db.select({ value: count() }).from(examinations);

    if (Number(regionCount) >= SEED_REGIONS.length && Number(examCount) >= SEED_EXAMINATIONS.length) {
      seededOnce = true;
      return;
    }

    // Upsert all 37 regions (All India + 28 States + 8 Union Territories)
    for (const r of SEED_REGIONS) {
      await db
        .insert(regions)
        .values({
          code: r.code,
          name: r.name,
          regionType: r.regionType,
          pscName: r.pscName,
          pscUrl: r.pscUrl,
        })
        .onConflictDoNothing({ target: regions.code });
    }

    const allRegions = await db.select().from(regions);
    const regionMap = new Map(allRegions.map((r) => [r.code, r]));

    for (const e of SEED_EXAMINATIONS) {
      const regionRow = regionMap.get(e.regionCode);
      if (!regionRow) continue;

      await db
        .insert(examinations)
        .values({
          slug: e.slug,
          name: e.name,
          shortName: e.shortName,
          conductingAuthority: e.conductingAuthority,
          examCategory: e.examCategory,
          regionId: regionRow.id,
          regionName: regionRow.name,
          minQualification: e.minQualification,
          allowedStreams: e.allowedStreams,
          minPercentage: e.minPercentage ?? null,
          minAge: e.minAge,
          maxAge: e.maxAge,
          ageRelaxations: e.ageRelaxations,
          genderRestriction: e.genderRestriction,
          domicileRequired: e.domicileRequired,
          applicationFee: e.applicationFee,
          examPattern: e.examPattern,
          requiredDocuments: e.requiredDocuments,
          applicationSteps: e.applicationSteps,
          skillsMatched: e.skillsMatched,
          interestsMatched: e.interestsMatched,
          officialWebsite: e.officialWebsite,
          notificationLink: e.notificationLink,
          description: e.description,
          eligibilityNotes: e.eligibilityNotes,
          dataSource: e.dataSource,
          lastVerifiedDate: e.lastVerifiedDate,
          needsVerification: true,
        })
        .onConflictDoNothing({ target: examinations.slug });
    }

    seededOnce = true;
  } catch (error) {
    console.error('Database seed failed:', error);
    throw new Error('Failed to initialize examination catalog. Please try again later.', { cause: error });
  }
}

export async function ensureSeeded(): Promise<void> {
  if (seededOnce) return;
  if (!seedingPromise) {
    seedingPromise = runSeed().finally(() => {
      seedingPromise = null;
    });
  }
  await seedingPromise;
}

export async function getRegionByCode(code: string) {
  try {
    const rows = await db.select().from(regions).where(eq(regions.code, code)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Failed to look up region:', error);
    throw new Error('Failed to load region details.', { cause: error });
  }
}
