import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, ShieldCheck } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { tr } from '../data/i18n';
import { MEDIA_ASSETS } from '../lib/media';
import { isValidEmail } from '../lib/utils';
import { Button, InputField, SmartImage } from '../components/ui/Common';

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthPage() {
  const { login, register, requestPasswordReset, isDemoMode, language, setLanguage } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('member@fitnesspro.demo');
  const [password, setPassword] = useState('demo1234');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isValidEmail(email)) {
      setError(tr(language, 'กรุณากรอกอีเมลให้ถูกต้อง', 'Please enter a valid email address'));
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        if (!password) {
          setError(tr(language, 'กรุณากรอกรหัสผ่าน', 'Please enter your password'));
          return;
        }
        await login(email, password);
        navigate('/', { replace: true });
      } else if (mode === 'register') {
        if (!fullName.trim()) {
          setError(tr(language, 'กรุณากรอกชื่อ-นามสกุล', 'Please enter your full name'));
          return;
        }
        if (password.length < 6) {
          setError(tr(language, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร', 'Password must be at least 6 characters'));
          return;
        }
        await register({
          email,
          password,
          fullName,
          age: age ? Number(age) : undefined,
          heightCm: heightCm ? Number(heightCm) : undefined,
          weightKg: weightKg ? Number(weightKg) : undefined,
        });
        navigate('/', { replace: true });
      } else {
        await requestPasswordReset(email);
        setMode('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : tr(language, 'เกิดข้อผิดพลาด', 'Something went wrong'));
    } finally {
      setSubmitting(false);
    }
  };

  const quickFillDemo = (demoEmail: string, demoPass: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 grid lg:grid-cols-2">
      {/* Left Visual Column */}
      <div className="relative hidden lg:flex flex-col justify-between p-10 overflow-hidden border-r border-zinc-800/80">
        <SmartImage
          src={MEDIA_ASSETS.heroGym}
          alt="Fitness Pro training facility"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/65 to-[#09090B]/40" />

        <div className="relative z-10 flex items-center justify-between">
          <span className="font-display text-3xl font-bold tracking-wide text-zinc-50">
            FITNESS <span className="text-[#A3FF12]">PRO</span>
          </span>
          <div className="flex items-center bg-zinc-900/90 border border-zinc-700/80 rounded-md p-0.5">
            <button
              type="button"
              onClick={() => setLanguage('th')}
              className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                language === 'th' ? 'bg-zinc-700 text-zinc-100' : 'text-zinc-400'
              }`}
            >
              TH
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                language === 'en' ? 'bg-zinc-700 text-zinc-100' : 'text-zinc-400'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-4">
          <h1 className="font-display text-5xl font-bold leading-[1.05] text-zinc-50 [text-wrap:balance]">
            {tr(
              language,
              'วางแผนการฝึก บันทึกเซตจริง และวัดพัฒนาการอย่างเป็นระบบ',
              'Plan every session, log real sets, and measure real progress.'
            )}
          </h1>
          <p className="text-sm text-zinc-300 leading-relaxed">
            {tr(
              language,
              'ระบบจัดการการออกกำลังกายครบวงจร พร้อมคลังท่าฝึก ตารางฝึก 7 วัน ตัวจับเวลาพัก สัดส่วนร่างกาย โภชนาการ และรายงาน CSV',
              'Complete workout management system with exercise library, 7-day planner, live rest timer, body progress tracking, nutrition logs, and CSV reports.'
            )}
          </p>
          <div className="pt-2 flex items-center gap-3 text-xs text-zinc-400">
            <span>{tr(language, 'หน่วย KG / CM / KM / Kcal', 'Units: KG / CM / KM / Kcal')}</span>
            <span aria-hidden="true">·</span>
            <span>{tr(language, 'รองรับ Desktop & Tablet', 'Desktop & Tablet ready')}</span>
            <span aria-hidden="true">·</span>
            <span>{tr(language, 'แยกข้อมูลตามสมาชิก', 'Private member data')}</span>
          </div>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="w-full max-w-md mx-auto space-y-7">
          {/* Mobile Brand & Lang Switch */}
          <div className="flex items-center justify-between lg:hidden">
            <span className="font-display text-2xl font-bold tracking-wide text-zinc-50">
              FITNESS <span className="text-[#A3FF12]">PRO</span>
            </span>
            <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-md p-0.5">
              <button
                type="button"
                onClick={() => setLanguage('th')}
                className={`px-2 py-1 text-xs rounded cursor-pointer ${
                  language === 'th' ? 'bg-zinc-700 text-zinc-100' : 'text-zinc-400'
                }`}
              >
                TH
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 text-xs rounded cursor-pointer ${
                  language === 'en' ? 'bg-zinc-700 text-zinc-100' : 'text-zinc-400'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          <div>
            <h2 className="font-display text-3xl font-bold text-zinc-50">
              {mode === 'login'
                ? tr(language, 'เข้าสู่ระบบ', 'Sign In')
                : mode === 'register'
                  ? tr(language, 'สมัครสมาชิกใหม่', 'Create Account')
                  : tr(language, 'รีเซ็ตรหัสผ่าน', 'Reset Password')}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              {isDemoMode
                ? tr(
                    language,
                    'Demo Mode — ข้อมูลเก็บใน LocalStorage บนเครื่องนี้เท่านั้น (ยังไม่ได้เชื่อมต่อ Supabase)',
                    'Demo Mode — Data is stored locally in this browser only (Supabase not configured).'
                  )
                : tr(
                    language,
                    'เชื่อมต่อฐานข้อมูล Supabase พร้อมระบบรักษาความปลอดภัย RLS',
                    'Connected to Supabase with Row Level Security.'
                  )}
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#111114] border border-zinc-800">
            {(['login', 'register', 'forgot'] as AuthMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError('');
                }}
                className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  mode === m
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {m === 'login'
                  ? tr(language, 'เข้าสู่ระบบ', 'Login')
                  : m === 'register'
                    ? tr(language, 'สมัครสมาชิก', 'Register')
                    : tr(language, 'ลืมรหัสผ่าน', 'Forgot')}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <InputField
                label={tr(language, 'ชื่อ-นามสกุล', 'Full Name')}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={tr(language, 'เช่น สมชาย ใจดี', 'e.g. Somchai Jaidee')}
                required
              />
            )}

            <InputField
              label={tr(language, 'อีเมล', 'Email')}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              required
            />

            {mode !== 'forgot' && (
              <InputField
                label={tr(language, 'รหัสผ่าน', 'Password')}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
              />
            )}

            {mode === 'register' && (
              <div className="grid grid-cols-3 gap-3">
                <InputField
                  label={tr(language, 'อายุ', 'Age')}
                  type="number"
                  min={10}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="25"
                />
                <InputField
                  label={tr(language, 'ส่วนสูง (cm)', 'Height (cm)')}
                  type="number"
                  min={80}
                  max={250}
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="172"
                />
                <InputField
                  label={tr(language, 'น้ำหนัก (kg)', 'Weight (kg)')}
                  type="number"
                  step="0.1"
                  min={25}
                  max={350}
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="70"
                />
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                {error}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {mode === 'forgot' ? <KeyRound className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              <span>
                {submitting
                  ? tr(language, 'กำลังดำเนินการ...', 'Please wait...')
                  : mode === 'login'
                    ? tr(language, 'เข้าสู่ระบบ', 'Sign In')
                    : mode === 'register'
                      ? tr(language, 'สร้างบัญชีและเริ่มใช้งาน', 'Create Account')
                      : tr(language, 'ส่งคำขอรีเซ็ตรหัสผ่าน', 'Send Reset Link')}
              </span>
            </Button>
          </form>

          {/* Demo Account Quick Switcher */}
          {isDemoMode && mode === 'login' && (
            <div className="pt-4 border-t border-zinc-800/90 space-y-3">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <ShieldCheck className="w-3.5 h-3.5 text-[#A3FF12]" />
                <span>{tr(language, 'บัญชีทดลองใช้งานด่วน (Demo Accounts)', 'Quick Demo Accounts')}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => quickFillDemo('member@fitnesspro.demo', 'demo1234')}
                  className="px-3 py-2.5 rounded-lg bg-[#111114] border border-zinc-800 hover:border-[#A3FF12]/60 text-left transition-colors cursor-pointer"
                >
                  <p className="text-xs font-semibold text-zinc-100">Member</p>
                  <p className="text-[11px] text-zinc-500 truncate mt-0.5">demo1234</p>
                </button>
                <button
                  type="button"
                  onClick={() => quickFillDemo('trainer@fitnesspro.demo', 'trainer1234')}
                  className="px-3 py-2.5 rounded-lg bg-[#111114] border border-zinc-800 hover:border-[#A3FF12]/60 text-left transition-colors cursor-pointer"
                >
                  <p className="text-xs font-semibold text-zinc-100">Trainer</p>
                  <p className="text-[11px] text-zinc-500 truncate mt-0.5">trainer1234</p>
                </button>
                <button
                  type="button"
                  onClick={() => quickFillDemo('admin@fitnesspro.demo', 'admin1234')}
                  className="px-3 py-2.5 rounded-lg bg-[#111114] border border-zinc-800 hover:border-[#A3FF12]/60 text-left transition-colors cursor-pointer"
                >
                  <p className="text-xs font-semibold text-zinc-100">Admin</p>
                  <p className="text-[11px] text-zinc-500 truncate mt-0.5">admin1234</p>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
