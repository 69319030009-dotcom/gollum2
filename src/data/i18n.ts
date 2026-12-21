import { DifficultyLevel, FitnessGoalType, Language, MealType } from '../types';

export const DAY_NAMES: Record<Language, string[]> = {
  th: ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'],
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
};

export const DAY_SHORT: Record<Language, string[]> = {
  th: ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};

export const GOAL_LABELS: Record<FitnessGoalType, Record<Language, string>> = {
  fat_loss: { th: 'ลดไขมัน', en: 'Fat Loss' },
  build_muscle: { th: 'เพิ่มกล้ามเนื้อ', en: 'Build Muscle' },
  strength: { th: 'เพิ่มความแข็งแรง', en: 'Strength' },
  endurance: { th: 'เพิ่มความทนทาน', en: 'Endurance' },
  general_fitness: { th: 'สุขภาพทั่วไป', en: 'General Fitness' },
};

export const DIFFICULTY_LABELS: Record<DifficultyLevel, Record<Language, string>> = {
  beginner: { th: 'เริ่มต้น', en: 'Beginner' },
  intermediate: { th: 'ปานกลาง', en: 'Intermediate' },
  advanced: { th: 'ขั้นสูง', en: 'Advanced' },
};

export const MEAL_LABELS: Record<MealType, Record<Language, string>> = {
  breakfast: { th: 'มื้อเช้า', en: 'Breakfast' },
  lunch: { th: 'มื้อกลางวัน', en: 'Lunch' },
  dinner: { th: 'มื้อเย็น', en: 'Dinner' },
  snack: { th: 'ของว่าง', en: 'Snack' },
};

export const NAV_LABELS = {
  dashboard: { th: 'ภาพรวม', en: 'Dashboard' },
  exercises: { th: 'คลังท่าฝึก', en: 'Exercises' },
  planner: { th: 'โปรแกรมฝึก', en: 'Planner' },
  session: { th: 'บันทึกการฝึก', en: 'Workout' },
  progress: { th: 'ติดตามผล', en: 'Progress' },
  nutrition: { th: 'โภชนาการ', en: 'Nutrition' },
  tools: { th: 'เครื่องมือ', en: 'Tools' },
  reports: { th: 'รายงาน', en: 'Reports' },
  admin: { th: 'ผู้ดูแลระบบ', en: 'Admin' },
  profile: { th: 'โปรไฟล์', en: 'Profile' },
};

export function tr(lang: Language, th: string, en: string): string {
  return lang === 'th' ? th : en;
}
