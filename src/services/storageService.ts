import { buildSeedDatabase, DEMO_ADMIN_ID, DEMO_TRAINER_ID, DEMO_USER_ID } from '../data/seedData';
import { createId, generateSalt, hashPassword } from '../lib/utils';
import {
  ActiveSessionDraft,
  AppDatabase,
  AppReminder,
  BodyMeasurement,
  DemoAccountRecord,
  Exercise,
  MuscleCategory,
  NutritionLog,
  Profile,
  UserGoals,
  UserRole,
  WaterLog,
  WorkoutProgram,
  WorkoutSession,
} from '../types';

const DB_KEY = 'fitness_pro_db_v1';
const CURRENT_USER_KEY = 'fitness_pro_session_user_v1';
const ACTIVE_DRAFT_KEY = 'fitness_pro_active_workout_v1';
const LANG_KEY = 'fitness_pro_lang_v1';

async function buildInitialDemoAccounts(): Promise<DemoAccountRecord[]> {
  const now = new Date().toISOString();
  const memberSalt = generateSalt();
  const trainerSalt = generateSalt();
  const adminSalt = generateSalt();
  return [
    {
      profile: {
        id: DEMO_USER_ID,
        email: 'member@fitnesspro.demo',
        fullName: 'กฤตภาส วัฒนกุล (Demo Member)',
        age: 28,
        heightCm: 175,
        weightKg: 73.8,
        fitnessGoal: 'build_muscle',
        role: 'member',
        language: 'th',
        createdAt: now,
        updatedAt: now,
      },
      passwordSalt: memberSalt,
      passwordHash: await hashPassword('demo1234', memberSalt),
    },
    {
      profile: {
        id: DEMO_TRAINER_ID,
        email: 'trainer@fitnesspro.demo',
        fullName: 'โค้ชปิยะพงษ์ แสนสุข (Trainer)',
        age: 33,
        heightCm: 180,
        weightKg: 79.5,
        fitnessGoal: 'strength',
        role: 'trainer',
        language: 'th',
        createdAt: now,
        updatedAt: now,
      },
      passwordSalt: trainerSalt,
      passwordHash: await hashPassword('trainer1234', trainerSalt),
    },
    {
      profile: {
        id: DEMO_ADMIN_ID,
        email: 'admin@fitnesspro.demo',
        fullName: 'ณัฐธิดา ศรีสมบูรณ์ (Admin)',
        age: 31,
        heightCm: 168,
        weightKg: 60.0,
        fitnessGoal: 'general_fitness',
        role: 'admin',
        language: 'th',
        createdAt: now,
        updatedAt: now,
      },
      passwordSalt: adminSalt,
      passwordHash: await hashPassword('admin1234', adminSalt),
    },
  ];
}

export async function loadDatabase(): Promise<AppDatabase> {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppDatabase;
      if (parsed && Array.isArray(parsed.exercises) && Array.isArray(parsed.accounts)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to clean seed if corrupted
  }
  const db = buildSeedDatabase();
  db.accounts = await buildInitialDemoAccounts();
  saveDatabase(db);
  return db;
}

export function saveDatabase(db: AppDatabase): void {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (err) {
    console.error('Failed saving Fitness Pro database to LocalStorage:', err);
  }
}

export async function resetDemoDatabase(): Promise<AppDatabase> {
  const db = buildSeedDatabase();
  db.accounts = await buildInitialDemoAccounts();
  saveDatabase(db);
  localStorage.removeItem(ACTIVE_DRAFT_KEY);
  return db;
}

export function getSavedUserId(): string | null {
  try {
    return localStorage.getItem(CURRENT_USER_KEY);
  } catch {
    return null;
  }
}

export function setSavedUserId(userId: string | null): void {
  if (userId) {
    localStorage.setItem(CURRENT_USER_KEY, userId);
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
  }
}

export function getSavedLanguage(): 'th' | 'en' {
  const val = localStorage.getItem(LANG_KEY);
  return val === 'en' ? 'en' : 'th';
}

export function setSavedLanguage(lang: 'th' | 'en'): void {
  localStorage.setItem(LANG_KEY, lang);
}

export function loadActiveWorkoutDraft(userId: string): ActiveSessionDraft | null {
  try {
    const raw = localStorage.getItem(ACTIVE_DRAFT_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw) as ActiveSessionDraft;
    if (draft.userId !== userId) return null;
    return draft;
  } catch {
    return null;
  }
}

export function saveActiveWorkoutDraft(draft: ActiveSessionDraft | null): void {
  if (draft) {
    localStorage.setItem(ACTIVE_DRAFT_KEY, JSON.stringify(draft));
  } else {
    localStorage.removeItem(ACTIVE_DRAFT_KEY);
  }
}

// Helper default goals for newly registered accounts
export function createDefaultGoals(userId: string, weightKg = 70): UserGoals {
  return {
    userId,
    targetWeightKg: weightKg,
    weeklyWorkoutsTarget: 4,
    weeklyMinutesTarget: 240,
    dailyCaloriesTarget: 2200,
    dailyProteinG: 140,
    dailyCarbsG: 230,
    dailyFatG: 65,
    dailyWaterMl: 2500,
  };
}

// Account auth helpers
export async function authenticateDemoUser(
  db: AppDatabase,
  email: string,
  password: string
): Promise<Profile | null> {
  const normalized = email.trim().toLowerCase();
  const account = db.accounts.find((a) => a.profile.email.toLowerCase() === normalized);
  if (!account) return null;
  const computed = await hashPassword(password, account.passwordSalt);
  if (computed !== account.passwordHash) return null;
  return account.profile;
}

export async function registerDemoUser(
  db: AppDatabase,
  payload: {
    email: string;
    password: string;
    fullName: string;
    age?: number;
    heightCm?: number;
    weightKg?: number;
  }
): Promise<{ db: AppDatabase; profile: Profile }> {
  const normalized = payload.email.trim().toLowerCase();
  if (db.accounts.some((a) => a.profile.email.toLowerCase() === normalized)) {
    throw new Error('อีเมลนี้ถูกใช้งานแล้ว / Email already registered');
  }
  const now = new Date().toISOString();
  const salt = generateSalt();
  const profile: Profile = {
    id: createId('user'),
    email: normalized,
    fullName: payload.fullName.trim(),
    age: payload.age,
    heightCm: payload.heightCm,
    weightKg: payload.weightKg,
    fitnessGoal: 'build_muscle',
    role: 'member',
    language: getSavedLanguage(),
    createdAt: now,
    updatedAt: now,
  };
  const nextDb: AppDatabase = {
    ...db,
    accounts: [
      ...db.accounts,
      {
        profile,
        passwordSalt: salt,
        passwordHash: await hashPassword(payload.password, salt),
      },
    ],
    userGoals: [...db.userGoals, createDefaultGoals(profile.id, profile.weightKg ?? 70)],
  };
  saveDatabase(nextDb);
  return { db: nextDb, profile };
}

// Strict user-scoped selectors so users never see another user's health records
export function getUserSessions(db: AppDatabase, userId: string): WorkoutSession[] {
  return db.sessions
    .filter((s) => s.userId === userId)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
}

export function getUserMeasurements(db: AppDatabase, userId: string): BodyMeasurement[] {
  return db.measurements
    .filter((m) => m.userId === userId)
    .sort((a, b) => a.recordedDate.localeCompare(b.recordedDate));
}

export function getUserNutritionLogs(db: AppDatabase, userId: string): NutritionLog[] {
  return db.nutritionLogs
    .filter((n) => n.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getUserWaterLogs(db: AppDatabase, userId: string): WaterLog[] {
  return db.waterLogs.filter((w) => w.userId === userId);
}

export function getUserReminders(db: AppDatabase, userId: string): AppReminder[] {
  return db.reminders.filter((r) => r.userId === userId);
}

export function getUserGoals(db: AppDatabase, userId: string): UserGoals {
  return db.userGoals.find((g) => g.userId === userId) ?? createDefaultGoals(userId);
}

export function getVisiblePrograms(db: AppDatabase, user: Profile): WorkoutProgram[] {
  if (user.role === 'admin') return db.programs;
  return db.programs.filter((p) => p.isTemplate || p.userId === user.id);
}

export function canManageExercises(role: UserRole): boolean {
  return role === 'admin' || role === 'trainer';
}

export function sanitizeExercise(input: Omit<Exercise, 'id' | 'createdAt'>): Omit<Exercise, 'id' | 'createdAt'> {
  return {
    ...input,
    nameEn: input.nameEn.trim(),
    nameTh: input.nameTh.trim(),
    primaryMuscle: input.primaryMuscle.trim(),
    equipment: input.equipment.trim(),
    instructionsTh: input.instructionsTh.trim(),
    instructionsEn: input.instructionsEn.trim(),
    precautionsTh: input.precautionsTh.trim(),
    precautionsEn: input.precautionsEn.trim(),
    recommendedSets: Math.min(20, Math.max(1, Math.round(input.recommendedSets || 3))),
    recommendedReps: input.recommendedReps.trim() || '8-12',
    secondaryMuscles: input.secondaryMuscles.map((m) => m.trim()).filter(Boolean),
  };
}

export function ensureCategoryExists(categories: MuscleCategory[], cat: MuscleCategory): MuscleCategory[] {
  return categories.includes(cat) ? categories : [...categories, cat];
}
