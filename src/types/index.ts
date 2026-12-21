export type Language = 'th' | 'en';

export type UserRole = 'member' | 'trainer' | 'admin';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type MuscleCategory =
  | 'Chest'
  | 'Back'
  | 'Shoulder'
  | 'Arms'
  | 'Legs'
  | 'Abs'
  | 'Cardio'
  | 'Full Body';

export type FitnessGoalType =
  | 'fat_loss'
  | 'build_muscle'
  | 'strength'
  | 'endurance'
  | 'general_fitness';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  age?: number;
  heightCm?: number;
  weightKg?: number;
  fitnessGoal: FitnessGoalType;
  role: UserRole;
  language: Language;
  createdAt: string;
  updatedAt: string;
}

export interface DemoAccountRecord {
  profile: Profile;
  passwordSalt: string;
  passwordHash: string;
}

export interface Exercise {
  id: string;
  nameEn: string;
  nameTh: string;
  category: MuscleCategory;
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: string;
  difficulty: DifficultyLevel;
  instructionsTh: string;
  instructionsEn: string;
  precautionsTh: string;
  precautionsEn: string;
  recommendedSets: number;
  recommendedReps: string;
  imageUrl?: string;
  videoUrl?: string;
  isCustom?: boolean;
  createdBy?: string;
  createdAt: string;
}

export interface WorkoutExerciseItem {
  id: string;
  exerciseId: string;
  sortOrder: number;
  targetSets: number;
  targetReps: string;
  targetWeightKg: number;
  restSeconds: number;
  notes: string;
}

export interface WorkoutDay {
  id: string;
  dayOfWeek: number; // 0 = Monday .. 6 = Sunday
  title: string;
  isRestDay: boolean;
  exercises: WorkoutExerciseItem[];
}

export interface WorkoutProgram {
  id: string;
  userId?: string;
  name: string;
  description: string;
  goal: FitnessGoalType;
  difficulty: DifficultyLevel;
  isTemplate: boolean;
  isFavorite: boolean;
  days: WorkoutDay[];
  createdAt: string;
  updatedAt: string;
}

export interface SessionSetLog {
  id: string;
  exerciseId: string;
  exerciseName: string;
  category: MuscleCategory;
  setNumber: number;
  targetReps: string;
  reps: number;
  weightKg: number;
  completed: boolean;
  skipped: boolean;
  restSeconds: number;
  completedAt?: string;
}

export interface SessionExerciseBlock {
  exerciseId: string;
  exerciseName: string;
  category: MuscleCategory;
  targetReps: string;
  restSeconds: number;
  skipped: boolean;
  sets: SessionSetLog[];
}

export interface WorkoutSession {
  id: string;
  userId: string;
  programId?: string;
  programName: string;
  dayTitle: string;
  startedAt: string;
  completedAt?: string;
  durationSeconds: number;
  estimatedCalories: number;
  totalVolumeKg: number;
  totalSets: number;
  totalReps: number;
  status: 'active' | 'paused' | 'completed' | 'cancelled';
  notes: string;
  exercises: SessionExerciseBlock[];
}

export interface ActiveSessionDraft {
  id: string;
  userId: string;
  programId?: string;
  programName: string;
  dayTitle: string;
  startedAt: string;
  elapsedSeconds: number;
  lastTickAt: number;
  isPaused: boolean;
  currentExerciseIndex: number;
  restRemainingSeconds: number;
  restActive: boolean;
  restDurationDefault: number;
  exercises: SessionExerciseBlock[];
  notes: string;
}

export interface BodyMeasurement {
  id: string;
  userId: string;
  recordedDate: string; // YYYY-MM-DD
  weightKg: number;
  heightCm?: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  photoUrl?: string;
  photoPrivate: boolean;
  notes: string;
  createdAt: string;
}

export interface NutritionLog {
  id: string;
  userId: string;
  logDate: string; // YYYY-MM-DD
  mealType: MealType;
  foodName: string;
  quantity: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  createdAt: string;
}

export interface UserGoals {
  userId: string;
  targetWeightKg: number;
  weeklyWorkoutsTarget: number;
  weeklyMinutesTarget: number;
  dailyCaloriesTarget: number;
  dailyProteinG: number;
  dailyCarbsG: number;
  dailyFatG: number;
  dailyWaterMl: number;
}

export interface WaterLog {
  id: string;
  userId: string;
  logDate: string; // YYYY-MM-DD
  amountMl: number;
  createdAt: string;
}

export interface AppReminder {
  id: string;
  userId: string;
  title: string;
  message: string;
  reminderTime: string; // HH:MM
  days: number[]; // 0..6 Mon..Sun
  enabled: boolean;
  isRead: boolean;
  createdAt: string;
}

export interface AppDatabase {
  version: number;
  accounts: DemoAccountRecord[];
  exercises: Exercise[];
  programs: WorkoutProgram[];
  sessions: WorkoutSession[];
  measurements: BodyMeasurement[];
  nutritionLogs: NutritionLog[];
  userGoals: UserGoals[];
  waterLogs: WaterLog[];
  reminders: AppReminder[];
  categories: MuscleCategory[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
