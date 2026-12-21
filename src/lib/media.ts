import { MuscleCategory } from '../types';

export const MEDIA_ASSETS = {
  heroGym: '/src/assets/images/hero_gym_banner_1797842523120.jpg',
  chest: '/src/assets/images/ex_chest_bench_1797842524070.jpg',
  back: '/src/assets/images/ex_back_deadlift_1797842526244.jpg',
  legs: '/src/assets/images/ex_legs_squat_1797842526041.jpg',
  shoulderArms: '/src/assets/images/ex_shoulder_arms_1797842525863.jpg',
  cardioCore: '/src/assets/images/ex_cardio_core_1797842526481.jpg',
} as const;

export function getCategoryImage(category: MuscleCategory): string {
  switch (category) {
    case 'Chest':
      return MEDIA_ASSETS.chest;
    case 'Back':
      return MEDIA_ASSETS.back;
    case 'Legs':
      return MEDIA_ASSETS.legs;
    case 'Shoulder':
    case 'Arms':
      return MEDIA_ASSETS.shoulderArms;
    case 'Abs':
    case 'Cardio':
      return MEDIA_ASSETS.cardioCore;
    case 'Full Body':
    default:
      return MEDIA_ASSETS.heroGym;
  }
}

export function isSafeImageUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/images/')) return true;
  if (trimmed.startsWith('data:image/jpeg;base64,')) return true;
  if (trimmed.startsWith('data:image/png;base64,')) return true;
  if (trimmed.startsWith('data:image/webp;base64,')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
