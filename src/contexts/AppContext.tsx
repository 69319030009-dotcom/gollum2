import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import {
  createId,
  estimateWorkoutCalories,
  generateSalt,
  hashPassword,
  playSoftBeep,
  todayIso,
} from '../lib/utils';
import {
  authenticateDemoUser,
  canManageExercises,
  createDefaultGoals,
  ensureCategoryExists,
  getSavedLanguage,
  getSavedUserId,
  getUserGoals,
  getUserMeasurements,
  getUserNutritionLogs,
  getUserReminders,
  getUserSessions,
  getUserWaterLogs,
  getVisiblePrograms,
  loadActiveWorkoutDraft,
  loadDatabase,
  registerDemoUser,
  resetDemoDatabase,
  sanitizeExercise,
  saveActiveWorkoutDraft,
  saveDatabase,
  setSavedLanguage,
  setSavedUserId,
} from '../services/storageService';
import {
  ActiveSessionDraft,
  AppDatabase,
  AppReminder,
  BodyMeasurement,
  Exercise,
  Language,
  MuscleCategory,
  NutritionLog,
  Profile,
  ToastMessage,
  UserGoals,
  UserRole,
  WaterLog,
  WorkoutDay,
  WorkoutProgram,
  WorkoutSession,
} from '../types';

interface AppContextValue {
  isReady: boolean;
  isDemoMode: boolean;
  language: Language;
  setLanguage: (lang: Language) => void;
  currentUser: Profile | null;
  db: AppDatabase | null;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (type: 'success' | 'error' | 'info', message: string) => void;

  // Auth
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    email: string;
    password: string;
    fullName: string;
    age?: number;
    heightCm?: number;
    weightKg?: number;
  }) => Promise<void>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => void;
  updateGoals: (patch: Partial<UserGoals>) => void;

  // Scoped user data selectors
  mySessions: WorkoutSession[];
  myMeasurements: BodyMeasurement[];
  myNutritionLogs: NutritionLog[];
  myWaterLogs: WaterLog[];
  myReminders: AppReminder[];
  myGoals: UserGoals;
  visiblePrograms: WorkoutProgram[];

  // Exercises CRUD
  addExercise: (input: Omit<Exercise, 'id' | 'createdAt'>) => void;
  updateExercise: (id: string, patch: Partial<Exercise>) => void;
  deleteExercise: (id: string) => void;

  // Programs CRUD
  saveProgram: (program: WorkoutProgram) => void;
  deleteProgram: (id: string) => void;
  duplicateProgram: (id: string) => WorkoutProgram | null;
  toggleFavoriteProgram: (id: string) => void;

  // Active Workout Session (persists across refreshes)
  activeDraft: ActiveSessionDraft | null;
  startWorkoutSession: (program: WorkoutProgram | null, day?: WorkoutDay | null) => void;
  updateActiveDraft: (updater: (prev: ActiveSessionDraft) => ActiveSessionDraft) => void;
  completeActiveWorkout: (notes?: string) => WorkoutSession | null;
  cancelActiveWorkout: () => void;
  deleteSession: (id: string) => void;

  // Progress measurements
  addMeasurement: (input: Omit<BodyMeasurement, 'id' | 'userId' | 'createdAt'>) => void;
  deleteMeasurement: (id: string) => void;
  toggleMeasurementPrivacy: (id: string) => void;

  // Nutrition
  addNutritionLog: (input: Omit<NutritionLog, 'id' | 'userId' | 'createdAt'>) => void;
  updateNutritionLog: (id: string, patch: Partial<NutritionLog>) => void;
  deleteNutritionLog: (id: string) => void;

  // Water & Reminders
  addWaterLog: (amountMl: number, date?: string) => void;
  deleteWaterLog: (id: string) => void;
  saveReminder: (reminder: Omit<AppReminder, 'id' | 'userId' | 'createdAt'> & { id?: string }) => void;
  deleteReminder: (id: string) => void;
  toggleReminder: (id: string) => void;

  // Admin actions
  updateUserRole: (userId: string, role: UserRole) => void;
  addCategory: (name: string) => void;
  deleteCategory: (name: string) => void;
  resetDemoData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [language, setLanguageState] = useState<Language>(() => getSavedLanguage());
  const [db, setDb] = useState<AppDatabase | null>(null);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [activeDraft, setActiveDraft] = useState<ActiveSessionDraft | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const restAlertedRef = useRef(false);

  const notify = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    setSavedLanguage(lang);
  }, []);

  const commitDb = useCallback((updater: (prev: AppDatabase) => AppDatabase) => {
    setDb((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveDatabase(next);
      return next;
    });
  }, []);

  // Bootstrap database & saved session
  useEffect(() => {
    let mounted = true;
    (async () => {
      const loaded = await loadDatabase();
      if (!mounted) return;
      setDb(loaded);

      const savedId = getSavedUserId();
      if (savedId) {
        const account = loaded.accounts.find((a) => a.profile.id === savedId);
        if (account) {
          setCurrentUser(account.profile);
          const draft = loadActiveWorkoutDraft(account.profile.id);
          if (draft) {
            // Reconcile elapsed time if workout was actively running before refresh
            if (!draft.isPaused) {
              const deltaSec = Math.max(0, Math.floor((Date.now() - draft.lastTickAt) / 1000));
              const clampedDelta = Math.min(deltaSec, 60 * 60 * 3); // cap 3h stale recovery
              draft.elapsedSeconds += clampedDelta;
              if (draft.restActive) {
                draft.restRemainingSeconds = Math.max(0, draft.restRemainingSeconds - deltaSec);
                if (draft.restRemainingSeconds === 0) draft.restActive = false;
              }
              draft.lastTickAt = Date.now();
            }
            setActiveDraft(draft);
          }
        }
      }
      setIsReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Persist active workout draft whenever it changes
  useEffect(() => {
    if (!isReady) return;
    saveActiveWorkoutDraft(activeDraft);
  }, [activeDraft, isReady]);

  // Global 1-second tick for active workout session & rest countdown
  useEffect(() => {
    if (!activeDraft || (activeDraft.isPaused && !activeDraft.restActive)) return;
    const timer = window.setInterval(() => {
      setActiveDraft((prev) => {
        if (!prev) return null;
        const nextElapsed = prev.isPaused ? prev.elapsedSeconds : prev.elapsedSeconds + 1;
        let nextRest = prev.restRemainingSeconds;
        let nextRestActive = prev.restActive;
        if (prev.restActive && prev.restRemainingSeconds > 0) {
          nextRest = prev.restRemainingSeconds - 1;
          if (nextRest <= 0) {
            nextRest = 0;
            nextRestActive = false;
            if (!restAlertedRef.current) {
              restAlertedRef.current = true;
              playSoftBeep();
              notify(
                'info',
                language === 'th' ? 'หมดเวลาพักแล้ว เริ่มเซตถัดไปได้เลย' : 'Rest timer complete. Start your next set.'
              );
            }
          } else {
            restAlertedRef.current = false;
          }
        }
        return {
          ...prev,
          elapsedSeconds: nextElapsed,
          restRemainingSeconds: nextRest,
          restActive: nextRestActive,
          lastTickAt: Date.now(),
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeDraft?.id, activeDraft?.isPaused, activeDraft?.restActive, language, notify]);

  // Auth handlers
  const login = useCallback(
    async (email: string, password: string) => {
      if (!db) throw new Error('System loading');
      if (isSupabaseConfigured) {
        const supabase = getSupabaseClient();
        if (supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw new Error(error.message);
          if (data.user) {
            const { data: prof } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();
            const mapped: Profile = {
              id: data.user.id,
              email: data.user.email ?? email,
              fullName: prof?.full_name ?? email.split('@')[0],
              avatarUrl: prof?.avatar_url ?? undefined,
              age: prof?.age ?? undefined,
              heightCm: prof?.height_cm ? Number(prof.height_cm) : undefined,
              weightKg: prof?.weight_kg ? Number(prof.weight_kg) : undefined,
              fitnessGoal: prof?.fitness_goal ?? 'build_muscle',
              role: (prof?.role as UserRole) ?? 'member',
              language: (prof?.language as Language) ?? language,
              createdAt: prof?.created_at ?? new Date().toISOString(),
              updatedAt: prof?.updated_at ?? new Date().toISOString(),
            };
            setCurrentUser(mapped);
            setSavedUserId(mapped.id);
            notify('success', language === 'th' ? 'เข้าสู่ระบบสำเร็จ' : 'Signed in successfully');
            return;
          }
        }
      }
      const user = await authenticateDemoUser(db, email, password);
      if (!user) {
        throw new Error(
          language === 'th' ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' : 'Invalid email or password'
        );
      }
      setCurrentUser(user);
      setSavedUserId(user.id);
      const draft = loadActiveWorkoutDraft(user.id);
      setActiveDraft(draft);
      notify('success', language === 'th' ? `ยินดีต้อนรับ ${user.fullName}` : `Welcome back, ${user.fullName}`);
    },
    [db, language, notify]
  );

  const register = useCallback(
    async (payload: {
      email: string;
      password: string;
      fullName: string;
      age?: number;
      heightCm?: number;
      weightKg?: number;
    }) => {
      if (!db) throw new Error('System loading');
      if (isSupabaseConfigured) {
        const supabase = getSupabaseClient();
        if (supabase) {
          const { error } = await supabase.auth.signUp({
            email: payload.email,
            password: payload.password,
            options: { data: { full_name: payload.fullName } },
          });
          if (error) throw new Error(error.message);
          notify(
            'success',
            language === 'th'
              ? 'สมัครสมาชิกสำเร็จ กรุณาตรวจสอบอีเมลเพื่อยืนยัน'
              : 'Account created. Please check your email to verify.'
          );
          return;
        }
      }
      const { db: nextDb, profile } = await registerDemoUser(db, payload);
      setDb(nextDb);
      setCurrentUser(profile);
      setSavedUserId(profile.id);
      notify('success', language === 'th' ? 'สมัครสมาชิกและเข้าสู่ระบบสำเร็จ' : 'Account created and signed in');
    },
    [db, language, notify]
  );

  const logout = useCallback(async () => {
    if (isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (supabase) await supabase.auth.signOut();
    }
    setCurrentUser(null);
    setSavedUserId(null);
    setActiveDraft(null);
    notify('info', language === 'th' ? 'ออกจากระบบเรียบร้อยแล้ว' : 'Signed out');
  }, [language, notify]);

  const requestPasswordReset = useCallback(
    async (email: string) => {
      if (isSupabaseConfigured) {
        const supabase = getSupabaseClient();
        if (supabase) {
          const { error } = await supabase.auth.resetPasswordForEmail(email);
          if (error) throw new Error(error.message);
        }
      } else if (db) {
        // In Demo Mode, verify account exists and reset to known demo notice
        const exists = db.accounts.some((a) => a.profile.email.toLowerCase() === email.trim().toLowerCase());
        if (!exists) {
          throw new Error(
            language === 'th' ? 'ไม่พบอีเมลนี้ในระบบทดลอง' : 'Email not found in demo accounts'
          );
        }
        // Reset password in demo mode safely using salted hash to let user retry with "demo1234"
        const salt = generateSalt();
        const newHash = await hashPassword('demo1234', salt);
        commitDb((prev) => ({
          ...prev,
          accounts: prev.accounts.map((a) =>
            a.profile.email.toLowerCase() === email.trim().toLowerCase()
              ? { ...a, passwordSalt: salt, passwordHash: newHash }
              : a
          ),
        }));
        notify(
          'success',
          language === 'th'
            ? 'โหมดทดลอง: รีเซ็ตรหัสผ่านเป็น demo1234 เรียบร้อย'
            : 'Demo mode: Password reset to demo1234'
        );
        return;
      }
      notify(
        'success',
        language === 'th'
          ? 'ส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมลของคุณแล้ว'
          : 'Password reset link sent to your email'
      );
    },
    [commitDb, db, language, notify]
  );

  const updateProfile = useCallback(
    (patch: Partial<Profile>) => {
      if (!currentUser) return;
      // Prevent privilege escalation via profile self-update
      const { role: _ignoredRole, id: _ignoredId, ...safePatch } = patch;
      const updated: Profile = {
        ...currentUser,
        ...safePatch,
        updatedAt: new Date().toISOString(),
      };
      setCurrentUser(updated);
      commitDb((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.profile.id === currentUser.id ? { ...a, profile: updated } : a
        ),
      }));
      notify('success', language === 'th' ? 'บันทึกโปรไฟล์แล้ว' : 'Profile updated');
    },
    [commitDb, currentUser, language, notify]
  );

  const updateGoals = useCallback(
    (patch: Partial<UserGoals>) => {
      if (!currentUser) return;
      commitDb((prev) => {
        const existing = prev.userGoals.find((g) => g.userId === currentUser.id);
        const merged: UserGoals = {
          ...(existing ?? createDefaultGoals(currentUser.id, currentUser.weightKg ?? 70)),
          ...patch,
          userId: currentUser.id,
        };
        const others = prev.userGoals.filter((g) => g.userId !== currentUser.id);
        return { ...prev, userGoals: [...others, merged] };
      });
      notify('success', language === 'th' ? 'บันทึกเป้าหมายแล้ว' : 'Goals updated');
    },
    [commitDb, currentUser, language, notify]
  );

  // Exercises CRUD (Admin/Trainer enforced)
  const addExercise = useCallback(
    (input: Omit<Exercise, 'id' | 'createdAt'>) => {
      if (!currentUser || !canManageExercises(currentUser.role)) {
        notify('error', language === 'th' ? 'คุณไม่มีสิทธิ์เพิ่มท่าฝึก' : 'Permission denied');
        return;
      }
      const clean = sanitizeExercise(input);
      const item: Exercise = {
        ...clean,
        id: createId('ex'),
        isCustom: true,
        createdBy: currentUser.id,
        createdAt: new Date().toISOString(),
      };
      commitDb((prev) => ({
        ...prev,
        exercises: [item, ...prev.exercises],
        categories: ensureCategoryExists(prev.categories, item.category),
      }));
      notify('success', language === 'th' ? 'เพิ่มท่าออกกำลังกายแล้ว' : 'Exercise added');
    },
    [commitDb, currentUser, language, notify]
  );

  const updateExercise = useCallback(
    (id: string, patch: Partial<Exercise>) => {
      if (!currentUser || !canManageExercises(currentUser.role)) {
        notify('error', language === 'th' ? 'คุณไม่มีสิทธิ์แก้ไขท่าฝึก' : 'Permission denied');
        return;
      }
      commitDb((prev) => ({
        ...prev,
        exercises: prev.exercises.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      }));
      notify('success', language === 'th' ? 'แก้ไขท่าออกกำลังกายแล้ว' : 'Exercise updated');
    },
    [commitDb, currentUser, language, notify]
  );

  const deleteExercise = useCallback(
    (id: string) => {
      if (!currentUser || !canManageExercises(currentUser.role)) {
        notify('error', language === 'th' ? 'คุณไม่มีสิทธิ์ลบท่าฝึก' : 'Permission denied');
        return;
      }
      commitDb((prev) => ({
        ...prev,
        exercises: prev.exercises.filter((e) => e.id !== id),
      }));
      notify('success', language === 'th' ? 'ลบท่าออกกำลังกายแล้ว' : 'Exercise deleted');
    },
    [commitDb, currentUser, language, notify]
  );

  // Programs CRUD
  const saveProgram = useCallback(
    (program: WorkoutProgram) => {
      if (!currentUser) return;
      const now = new Date().toISOString();
      commitDb((prev) => {
        const exists = prev.programs.some((p) => p.id === program.id);
        if (exists) {
          return {
            ...prev,
            programs: prev.programs.map((p) =>
              p.id === program.id ? { ...program, updatedAt: now } : p
            ),
          };
        }
        return {
          ...prev,
          programs: [
            {
              ...program,
              userId: program.isTemplate && currentUser.role === 'admin' ? undefined : currentUser.id,
              createdAt: now,
              updatedAt: now,
            },
            ...prev.programs,
          ],
        };
      });
      notify('success', language === 'th' ? 'บันทึกโปรแกรมฝึกแล้ว' : 'Workout program saved');
    },
    [commitDb, currentUser, language, notify]
  );

  const deleteProgram = useCallback(
    (id: string) => {
      if (!currentUser) return;
      commitDb((prev) => ({
        ...prev,
        programs: prev.programs.filter((p) => {
          if (p.id !== id) return true;
          if (currentUser.role === 'admin') return false;
          return p.userId !== currentUser.id;
        }),
      }));
      notify('success', language === 'th' ? 'ลบโปรแกรมฝึกแล้ว' : 'Program deleted');
    },
    [commitDb, currentUser, language, notify]
  );

  const duplicateProgram = useCallback(
    (id: string): WorkoutProgram | null => {
      if (!db || !currentUser) return null;
      const orig = db.programs.find((p) => p.id === id);
      if (!orig) return null;
      const now = new Date().toISOString();
      const copy: WorkoutProgram = {
        ...orig,
        id: createId('prog'),
        userId: currentUser.id,
        name: `${orig.name} (Copy)`,
        isTemplate: false,
        isFavorite: false,
        days: orig.days.map((d) => ({
          ...d,
          id: createId('day'),
          exercises: d.exercises.map((e) => ({ ...e, id: createId('we') })),
        })),
        createdAt: now,
        updatedAt: now,
      };
      commitDb((prev) => ({ ...prev, programs: [copy, ...prev.programs] }));
      notify('success', language === 'th' ? 'คัดลอกโปรแกรมเรียบร้อย' : 'Program duplicated');
      return copy;
    },
    [commitDb, currentUser, db, language, notify]
  );

  const toggleFavoriteProgram = useCallback(
    (id: string) => {
      commitDb((prev) => ({
        ...prev,
        programs: prev.programs.map((p) =>
          p.id === id ? { ...p, isFavorite: !p.isFavorite } : p
        ),
      }));
    },
    [commitDb]
  );

  // Active Workout Session
  const startWorkoutSession = useCallback(
    (program: WorkoutProgram | null, day?: WorkoutDay | null) => {
      if (!db || !currentUser) return;
      const targetDay =
        day ??
        program?.days.find((d) => !d.isRestDay && d.exercises.length > 0) ??
        null;

      const blocks = (targetDay?.exercises ?? []).map((item) => {
        const ex = db.exercises.find((e) => e.id === item.exerciseId);
        const exName = ex ? (language === 'th' ? ex.nameTh : ex.nameEn) : 'Exercise';
        const cat: MuscleCategory = ex?.category ?? 'Full Body';
        const repNum = parseInt(item.targetReps, 10) || 10;
        return {
          exerciseId: item.exerciseId,
          exerciseName: exName,
          category: cat,
          targetReps: item.targetReps,
          restSeconds: item.restSeconds || 60,
          skipped: false,
          sets: Array.from({ length: Math.max(1, item.targetSets) }, (_, idx) => ({
            id: createId('set'),
            exerciseId: item.exerciseId,
            exerciseName: exName,
            category: cat,
            setNumber: idx + 1,
            targetReps: item.targetReps,
            reps: repNum,
            weightKg: item.targetWeightKg || 0,
            completed: false,
            skipped: false,
            restSeconds: item.restSeconds || 60,
          })),
        };
      });

      const draft: ActiveSessionDraft = {
        id: createId('ses'),
        userId: currentUser.id,
        programId: program?.id,
        programName: program?.name ?? (language === 'th' ? 'ฝึกอิสระ' : 'Freestyle Workout'),
        dayTitle: targetDay?.title ?? (language === 'th' ? 'เซสชันวันนี้' : "Today's Session"),
        startedAt: new Date().toISOString(),
        elapsedSeconds: 0,
        lastTickAt: Date.now(),
        isPaused: false,
        currentExerciseIndex: 0,
        restRemainingSeconds: 0,
        restActive: false,
        restDurationDefault: 60,
        exercises: blocks,
        notes: '',
      };
      setActiveDraft(draft);
      notify('info', language === 'th' ? 'เริ่มบันทึกการฝึกแล้ว' : 'Workout session started');
    },
    [currentUser, db, language, notify]
  );

  const updateActiveDraft = useCallback(
    (updater: (prev: ActiveSessionDraft) => ActiveSessionDraft) => {
      setActiveDraft((prev) => (prev ? updater(prev) : null));
    },
    []
  );

  const completeActiveWorkout = useCallback(
    (notes = ''): WorkoutSession | null => {
      if (!activeDraft || !currentUser) return null;
      let totalSets = 0;
      let totalReps = 0;
      let totalVolumeKg = 0;
      activeDraft.exercises.forEach((ex) => {
        ex.sets.forEach((s) => {
          if (s.completed) {
            totalSets += 1;
            totalReps += s.reps;
            totalVolumeKg += s.weightKg * s.reps;
          }
        });
      });

      const estimatedCalories = estimateWorkoutCalories(
        Math.max(60, activeDraft.elapsedSeconds),
        currentUser.weightKg ?? 70,
        totalSets
      );

      const completedSession: WorkoutSession = {
        id: activeDraft.id,
        userId: currentUser.id,
        programId: activeDraft.programId,
        programName: activeDraft.programName,
        dayTitle: activeDraft.dayTitle,
        startedAt: activeDraft.startedAt,
        completedAt: new Date().toISOString(),
        durationSeconds: Math.max(60, activeDraft.elapsedSeconds),
        estimatedCalories,
        totalVolumeKg: Math.round(totalVolumeKg),
        totalSets,
        totalReps,
        status: 'completed',
        notes: notes || activeDraft.notes,
        exercises: activeDraft.exercises,
      };

      commitDb((prev) => ({
        ...prev,
        sessions: [completedSession, ...prev.sessions],
      }));
      setActiveDraft(null);
      notify('success', language === 'th' ? 'บันทึกประวัติการฝึกเรียบร้อยแล้ว' : 'Workout saved to history');
      return completedSession;
    },
    [activeDraft, commitDb, currentUser, language, notify]
  );

  const cancelActiveWorkout = useCallback(() => {
    setActiveDraft(null);
    notify('info', language === 'th' ? 'ยกเลิกเซสชันแล้ว' : 'Workout session cancelled');
  }, [language, notify]);

  const deleteSession = useCallback(
    (id: string) => {
      if (!currentUser) return;
      commitDb((prev) => ({
        ...prev,
        sessions: prev.sessions.filter((s) => !(s.id === id && s.userId === currentUser.id)),
      }));
      notify('success', language === 'th' ? 'ลบประวัติการฝึกแล้ว' : 'Workout session deleted');
    },
    [commitDb, currentUser, language, notify]
  );

  // Body Measurements CRUD
  const addMeasurement = useCallback(
    (input: Omit<BodyMeasurement, 'id' | 'userId' | 'createdAt'>) => {
      if (!currentUser) return;
      const entry: BodyMeasurement = {
        ...input,
        id: createId('m'),
        userId: currentUser.id,
        createdAt: new Date().toISOString(),
      };
      commitDb((prev) => ({
        ...prev,
        measurements: [...prev.measurements, entry],
        accounts: prev.accounts.map((a) =>
          a.profile.id === currentUser.id
            ? {
                ...a,
                profile: {
                  ...a.profile,
                  weightKg: entry.weightKg,
                  heightCm: entry.heightCm ?? a.profile.heightCm,
                  updatedAt: new Date().toISOString(),
                },
              }
            : a
        ),
      }));
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              weightKg: entry.weightKg,
              heightCm: entry.heightCm ?? prev.heightCm,
            }
          : prev
      );
      notify('success', language === 'th' ? 'บันทึกสัดส่วนร่างกายแล้ว' : 'Measurement saved');
    },
    [commitDb, currentUser, language, notify]
  );

  const deleteMeasurement = useCallback(
    (id: string) => {
      if (!currentUser) return;
      commitDb((prev) => ({
        ...prev,
        measurements: prev.measurements.filter((m) => !(m.id === id && m.userId === currentUser.id)),
      }));
      notify('success', language === 'th' ? 'ลบรายการแล้ว' : 'Measurement deleted');
    },
    [commitDb, currentUser, language, notify]
  );

  const toggleMeasurementPrivacy = useCallback(
    (id: string) => {
      if (!currentUser) return;
      commitDb((prev) => ({
        ...prev,
        measurements: prev.measurements.map((m) =>
          m.id === id && m.userId === currentUser.id ? { ...m, photoPrivate: !m.photoPrivate } : m
        ),
      }));
    },
    [commitDb, currentUser]
  );

  // Nutrition CRUD
  const addNutritionLog = useCallback(
    (input: Omit<NutritionLog, 'id' | 'userId' | 'createdAt'>) => {
      if (!currentUser) return;
      const entry: NutritionLog = {
        ...input,
        id: createId('nut'),
        userId: currentUser.id,
        createdAt: new Date().toISOString(),
      };
      commitDb((prev) => ({
        ...prev,
        nutritionLogs: [entry, ...prev.nutritionLogs],
      }));
      notify('success', language === 'th' ? 'บันทึกรายการอาหารแล้ว' : 'Food entry added');
    },
    [commitDb, currentUser, language, notify]
  );

  const updateNutritionLog = useCallback(
    (id: string, patch: Partial<NutritionLog>) => {
      if (!currentUser) return;
      commitDb((prev) => ({
        ...prev,
        nutritionLogs: prev.nutritionLogs.map((n) =>
          n.id === id && n.userId === currentUser.id ? { ...n, ...patch } : n
        ),
      }));
      notify('success', language === 'th' ? 'อัปเดตรายการอาหารแล้ว' : 'Food entry updated');
    },
    [commitDb, currentUser, language, notify]
  );

  const deleteNutritionLog = useCallback(
    (id: string) => {
      if (!currentUser) return;
      commitDb((prev) => ({
        ...prev,
        nutritionLogs: prev.nutritionLogs.filter((n) => !(n.id === id && n.userId === currentUser.id)),
      }));
      notify('success', language === 'th' ? 'ลบรายการอาหารแล้ว' : 'Food entry deleted');
    },
    [commitDb, currentUser, language, notify]
  );

  // Water Logs
  const addWaterLog = useCallback(
    (amountMl: number, date = todayIso()) => {
      if (!currentUser || amountMl <= 0) return;
      const entry: WaterLog = {
        id: createId('w'),
        userId: currentUser.id,
        logDate: date,
        amountMl: Math.round(amountMl),
        createdAt: new Date().toISOString(),
      };
      commitDb((prev) => ({ ...prev, waterLogs: [...prev.waterLogs, entry] }));
      notify(
        'success',
        language === 'th' ? `บันทึกดื่มน้ำ +${amountMl} ml` : `Logged +${amountMl} ml water`
      );
    },
    [commitDb, currentUser, language, notify]
  );

  const deleteWaterLog = useCallback(
    (id: string) => {
      if (!currentUser) return;
      commitDb((prev) => ({
        ...prev,
        waterLogs: prev.waterLogs.filter((w) => !(w.id === id && w.userId === currentUser.id)),
      }));
    },
    [commitDb, currentUser]
  );

  // Reminders
  const saveReminder = useCallback(
    (reminder: Omit<AppReminder, 'id' | 'userId' | 'createdAt'> & { id?: string }) => {
      if (!currentUser) return;
      commitDb((prev) => {
        if (reminder.id) {
          return {
            ...prev,
            reminders: prev.reminders.map((r) =>
              r.id === reminder.id && r.userId === currentUser.id ? { ...r, ...reminder } : r
            ),
          };
        }
        const entry: AppReminder = {
          ...reminder,
          id: createId('rem'),
          userId: currentUser.id,
          createdAt: new Date().toISOString(),
        };
        return { ...prev, reminders: [entry, ...prev.reminders] };
      });
      notify('success', language === 'th' ? 'บันทึกการแจ้งเตือนแล้ว' : 'Reminder saved');
    },
    [commitDb, currentUser, language, notify]
  );

  const deleteReminder = useCallback(
    (id: string) => {
      if (!currentUser) return;
      commitDb((prev) => ({
        ...prev,
        reminders: prev.reminders.filter((r) => !(r.id === id && r.userId === currentUser.id)),
      }));
      notify('success', language === 'th' ? 'ลบการแจ้งเตือนแล้ว' : 'Reminder deleted');
    },
    [commitDb, currentUser, language, notify]
  );

  const toggleReminder = useCallback(
    (id: string) => {
      if (!currentUser) return;
      commitDb((prev) => ({
        ...prev,
        reminders: prev.reminders.map((r) =>
          r.id === id && r.userId === currentUser.id ? { ...r, enabled: !r.enabled } : r
        ),
      }));
    },
    [commitDb, currentUser]
  );

  // Admin actions
  const updateUserRole = useCallback(
    (userId: string, role: UserRole) => {
      if (!currentUser || currentUser.role !== 'admin') {
        notify('error', language === 'th' ? 'เฉพาะผู้ดูแลระบบเท่านั้น' : 'Admin only');
        return;
      }
      commitDb((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.profile.id === userId ? { ...a, profile: { ...a.profile, role } } : a
        ),
      }));
      if (userId === currentUser.id) {
        setCurrentUser((prev) => (prev ? { ...prev, role } : prev));
      }
      notify('success', language === 'th' ? 'อัปเดตสิทธิ์ผู้ใช้แล้ว' : 'User role updated');
    },
    [commitDb, currentUser, language, notify]
  );

  const addCategory = useCallback(
    (name: string) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      const clean = name.trim() as MuscleCategory;
      if (!clean) return;
      commitDb((prev) => ({
        ...prev,
        categories: prev.categories.includes(clean) ? prev.categories : [...prev.categories, clean],
      }));
      notify('success', language === 'th' ? 'เพิ่มหมวดหมู่แล้ว' : 'Category added');
    },
    [commitDb, currentUser, language, notify]
  );

  const deleteCategory = useCallback(
    (name: string) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      commitDb((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c !== name),
      }));
      notify('success', language === 'th' ? 'ลบหมวดหมู่แล้ว' : 'Category deleted');
    },
    [commitDb, currentUser, language, notify]
  );

  const resetDemoData = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'admin') return;
    const fresh = await resetDemoDatabase();
    setDb(fresh);
    const updatedMe = fresh.accounts.find((a) => a.profile.id === currentUser.id)?.profile ?? fresh.accounts[0].profile;
    setCurrentUser(updatedMe);
    setSavedUserId(updatedMe.id);
    setActiveDraft(null);
    notify('success', language === 'th' ? 'รีเซ็ตข้อมูลตัวอย่างเรียบร้อยแล้ว' : 'Demo data reset');
  }, [currentUser, language, notify]);

  // Scoped selectors
  const mySessions = useMemo(
    () => (db && currentUser ? getUserSessions(db, currentUser.id) : []),
    [db, currentUser]
  );
  const myMeasurements = useMemo(
    () => (db && currentUser ? getUserMeasurements(db, currentUser.id) : []),
    [db, currentUser]
  );
  const myNutritionLogs = useMemo(
    () => (db && currentUser ? getUserNutritionLogs(db, currentUser.id) : []),
    [db, currentUser]
  );
  const myWaterLogs = useMemo(
    () => (db && currentUser ? getUserWaterLogs(db, currentUser.id) : []),
    [db, currentUser]
  );
  const myReminders = useMemo(
    () => (db && currentUser ? getUserReminders(db, currentUser.id) : []),
    [db, currentUser]
  );
  const myGoals = useMemo(
    () => (db && currentUser ? getUserGoals(db, currentUser.id) : createDefaultGoals('guest')),
    [db, currentUser]
  );
  const visiblePrograms = useMemo(
    () => (db && currentUser ? getVisiblePrograms(db, currentUser) : []),
    [db, currentUser]
  );

  const value: AppContextValue = {
    isReady,
    isDemoMode: !isSupabaseConfigured,
    language,
    setLanguage,
    currentUser,
    db,
    toasts,
    dismissToast,
    notify,
    login,
    register,
    logout,
    requestPasswordReset,
    updateProfile,
    updateGoals,
    mySessions,
    myMeasurements,
    myNutritionLogs,
    myWaterLogs,
    myReminders,
    myGoals,
    visiblePrograms,
    addExercise,
    updateExercise,
    deleteExercise,
    saveProgram,
    deleteProgram,
    duplicateProgram,
    toggleFavoriteProgram,
    activeDraft,
    startWorkoutSession,
    updateActiveDraft,
    completeActiveWorkout,
    cancelActiveWorkout,
    deleteSession,
    addMeasurement,
    deleteMeasurement,
    toggleMeasurementPrivacy,
    addNutritionLog,
    updateNutritionLog,
    deleteNutritionLog,
    addWaterLog,
    deleteWaterLog,
    saveReminder,
    deleteReminder,
    toggleReminder,
    updateUserRole,
    addCategory,
    deleteCategory,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
