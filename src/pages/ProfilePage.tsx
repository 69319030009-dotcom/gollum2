import React, { useState } from 'react';
import { LogOut, Upload } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { GOAL_LABELS, tr } from '../data/i18n';
import { getSupabaseModeLabel } from '../lib/supabase';
import { readImageFileAsDataUrl } from '../lib/utils';
import { FitnessGoalType } from '../types';
import {
  Button,
  InputField,
  SectionHeader,
  SelectField,
  UserAvatar,
} from '../components/ui/Common';

export function ProfilePage() {
  const {
    currentUser,
    language,
    setLanguage,
    myGoals,
    updateProfile,
    updateGoals,
    logout,
    notify,
  } = useApp();

  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [age, setAge] = useState(currentUser?.age ? String(currentUser.age) : '');
  const [heightCm, setHeightCm] = useState(currentUser?.heightCm ? String(currentUser.heightCm) : '');
  const [weightKg, setWeightKg] = useState(currentUser?.weightKg ? String(currentUser.weightKg) : '');
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoalType>(currentUser?.fitnessGoal ?? 'build_muscle');

  const [targetWeightKg, setTargetWeightKg] = useState(String(myGoals.targetWeightKg));
  const [weeklyWorkouts, setWeeklyWorkouts] = useState(String(myGoals.weeklyWorkoutsTarget));
  const [weeklyMinutes, setWeeklyMinutes] = useState(String(myGoals.weeklyMinutesTarget));

  const supaInfo = getSupabaseModeLabel();

  if (!currentUser) return null;

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 1.5);
      updateProfile({ avatarUrl: dataUrl });
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      notify('error', tr(language, 'กรุณากรอกชื่อ-นามสกุล', 'Name is required'));
      return;
    }
    updateProfile({
      fullName: fullName.trim(),
      age: age ? Number(age) : undefined,
      heightCm: heightCm ? Number(heightCm) : undefined,
      weightKg: weightKg ? Number(weightKg) : undefined,
      fitnessGoal,
    });
  };

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    updateGoals({
      targetWeightKg: Number(targetWeightKg) || 70,
      weeklyWorkoutsTarget: Math.max(1, Math.min(14, Number(weeklyWorkouts) || 4)),
      weeklyMinutesTarget: Math.max(30, Number(weeklyMinutes) || 240),
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <SectionHeader
        title={tr(language, 'โปรไฟล์และการตั้งค่า', 'Profile & Settings')}
        subtitle={tr(
          language,
          'จัดการข้อมูลส่วนตัว เป้าหมายการออกกำลังกาย ภาษา และสถานะการเชื่อมต่อฐานข้อมูล',
          'Manage your personal profile, fitness goals, language preference, and storage connection status.'
        )}
        action={
          <Button variant="danger" onClick={() => logout()}>
            <LogOut className="w-4 h-4" />
            <span>{tr(language, 'ออกจากระบบ', 'Sign Out')}</span>
          </Button>
        }
      />

      {/* Profile Info Card */}
      <form onSubmit={handleSaveProfile} className="rounded-xl border border-zinc-800/90 bg-[#111114] p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-5 border-b border-zinc-800">
          <UserAvatar name={currentUser.fullName} avatarUrl={currentUser.avatarUrl} size="lg" />
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold text-zinc-100 truncate">{currentUser.fullName}</h2>
            <p className="text-xs text-zinc-400 font-mono mt-0.5">{currentUser.email}</p>
            <p className="text-xs text-zinc-500 capitalize mt-1">
              {tr(language, 'สิทธิ์การใช้งาน', 'Role')}: <span className="text-[#A3FF12]">{currentUser.role}</span>
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-100 hover:bg-zinc-700 cursor-pointer shrink-0">
            <Upload className="w-3.5 h-3.5" />
            <span>{tr(language, 'เปลี่ยนรูปโปรไฟล์', 'Upload Avatar')}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handleAvatarChange} />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <InputField
            label={tr(language, 'ชื่อ-นามสกุล', 'Full Name')}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <SelectField
            label={tr(language, 'เป้าหมายหลัก', 'Primary Goal')}
            value={fitnessGoal}
            onChange={(e) => setFitnessGoal(e.target.value as FitnessGoalType)}
          >
            {Object.entries(GOAL_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v[language]}
              </option>
            ))}
          </SelectField>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <InputField
            label={tr(language, 'อายุ (ปี)', 'Age')}
            type="number"
            min={10}
            max={120}
            value={age}
            onChange={(e) => setAge(e.target.value)}
          />
          <InputField
            label={tr(language, 'ส่วนสูง (CM)', 'Height (CM)')}
            type="number"
            step="0.5"
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
          />
          <InputField
            label={tr(language, 'น้ำหนัก (KG)', 'Weight (KG)')}
            type="number"
            step="0.1"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit">{tr(language, 'บันทึกข้อมูลโปรไฟล์', 'Save Profile')}</Button>
        </div>
      </form>

      {/* Training Goals */}
      <form onSubmit={handleSaveGoals} className="rounded-xl border border-zinc-800/90 bg-[#111114] p-6 space-y-4">
        <h2 className="text-base font-semibold text-zinc-100">
          {tr(language, 'เป้าหมายการฝึกประจำสัปดาห์', 'Weekly Training Targets')}
        </h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <InputField
            label={tr(language, 'น้ำหนักเป้าหมาย (KG)', 'Target Weight (KG)')}
            type="number"
            step="0.1"
            value={targetWeightKg}
            onChange={(e) => setTargetWeightKg(e.target.value)}
          />
          <InputField
            label={tr(language, 'จำนวนวันฝึกต่อสัปดาห์', 'Workouts / Week')}
            type="number"
            min={1}
            max={14}
            value={weeklyWorkouts}
            onChange={(e) => setWeeklyWorkouts(e.target.value)}
          />
          <InputField
            label={tr(language, 'เวลาฝึกรวม (นาที/สัปดาห์)', 'Minutes / Week')}
            type="number"
            min={30}
            value={weeklyMinutes}
            onChange={(e) => setWeeklyMinutes(e.target.value)}
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" variant="secondary">
            {tr(language, 'บันทึกเป้าหมาย', 'Save Targets')}
          </Button>
        </div>
      </form>

      {/* Language & Storage Connection */}
      <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              {tr(language, 'ภาษาที่ใช้งาน', 'Display Language')}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {tr(language, 'สลับระหว่างภาษาไทยและภาษาอังกฤษได้ทันที', 'Switch instantly between Thai and English')}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0B0E] border border-zinc-800 self-start">
            <button
              type="button"
              onClick={() => setLanguage('th')}
              className={`px-4 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                language === 'th' ? 'bg-[#A3FF12] text-[#09090B] font-semibold' : 'text-zinc-400'
              }`}
            >
              ภาษาไทย
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-4 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                language === 'en' ? 'bg-[#A3FF12] text-[#09090B] font-semibold' : 'text-zinc-400'
              }`}
            >
              English
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold text-zinc-100">
            {tr(language, 'สถานะการเชื่อมต่อฐานข้อมูล', 'Database Connection Status')}
          </h3>
          <p className={`text-xs font-medium ${supaInfo.configured ? 'text-[#A3FF12]' : 'text-amber-400'}`}>
            {language === 'th' ? supaInfo.labelTh : supaInfo.labelEn}
          </p>
          {!supaInfo.configured && (
            <p className="text-xs text-zinc-500 leading-relaxed pt-1">
              {tr(
                language,
                'หากต้องการเปิดใช้งานระบบออนไลน์หลายอุปกรณ์ ให้ตั้งค่า VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY ในไฟล์ .env และนำเข้า SQL Migration จาก supabase/migrations/001_initial_schema.sql (ห้ามใส่ Service Role Key ใน Frontend)',
                'To enable multi-device cloud sync, configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env and run supabase/migrations/001_initial_schema.sql (never expose Service Role Key in frontend).'
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
