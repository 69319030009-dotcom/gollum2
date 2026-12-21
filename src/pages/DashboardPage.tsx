import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Droplets, Play } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { DAY_NAMES, DAY_SHORT, tr } from '../data/i18n';
import { MEDIA_ASSETS } from '../lib/media';
import {
  daysAgoIso,
  formatMinutesLabel,
  formatShortDate,
  getMonBasedDayIndex,
  todayIso,
} from '../lib/utils';
import { Button, SmartImage, StatCard } from '../components/ui/Common';

export function DashboardPage() {
  const {
    currentUser,
    language,
    mySessions,
    myMeasurements,
    myNutritionLogs,
    myWaterLogs,
    myGoals,
    visiblePrograms,
    activeDraft,
    startWorkoutSession,
    addWaterLog,
    isDemoMode,
  } = useApp();
  const navigate = useNavigate();

  const today = todayIso();
  const todayIndex = getMonBasedDayIndex();

  const todayProgram = useMemo(
    () => visiblePrograms.find((p) => p.isFavorite) ?? visiblePrograms[0] ?? null,
    [visiblePrograms]
  );
  const todayDayPlan = todayProgram?.days.find((d) => d.dayOfWeek === todayIndex) ?? null;

  const stats = useMemo(() => {
    const todaySessions = mySessions.filter((s) => s.startedAt.slice(0, 10) === today);
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 6);
    weekStart.setHours(0, 0, 0, 0);

    const weekSessions = mySessions.filter((s) => new Date(s.startedAt) >= weekStart);
    const weeklySeconds = weekSessions.reduce((sum, s) => sum + s.durationSeconds, 0);
    const weeklyCalories = weekSessions.reduce((sum, s) => sum + s.estimatedCalories, 0);

    // Workout streak (consecutive active days counting backward from today or yesterday)
    const uniqueDays = new Set(mySessions.map((s) => s.startedAt.slice(0, 10)));
    let streak = 0;
    const cursor = new Date();
    if (!uniqueDays.has(todayIso())) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (streak < 365) {
      const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(
        cursor.getDate()
      ).padStart(2, '0')}`;
      if (uniqueDays.has(iso)) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    const latestWeight =
      myMeasurements.length > 0
        ? myMeasurements[myMeasurements.length - 1].weightKg
        : currentUser?.weightKg ?? 0;

    const workoutGoalPct = Math.min(
      100,
      Math.round((weekSessions.length / Math.max(1, myGoals.weeklyWorkoutsTarget)) * 100)
    );
    const minutesGoalPct = Math.min(
      100,
      Math.round((weeklySeconds / 60 / Math.max(1, myGoals.weeklyMinutesTarget)) * 100)
    );
    const todayWater = myWaterLogs
      .filter((w) => w.logDate === today)
      .reduce((sum, w) => sum + w.amountMl, 0);
    const waterGoalPct = Math.min(
      100,
      Math.round((todayWater / Math.max(1, myGoals.dailyWaterMl)) * 100)
    );
    const todayCaloriesIn = myNutritionLogs
      .filter((n) => n.logDate === today)
      .reduce((sum, n) => sum + n.calories, 0);
    const overallGoalPct = Math.round((workoutGoalPct + minutesGoalPct + waterGoalPct) / 3);

    return {
      todaySessionsCount: todaySessions.length,
      totalSessions: mySessions.length,
      weeklySeconds,
      weeklyCalories,
      latestWeight,
      streak,
      weekSessionsCount: weekSessions.length,
      workoutGoalPct,
      minutesGoalPct,
      waterGoalPct,
      todayWater,
      todayCaloriesIn,
      overallGoalPct,
    };
  }, [mySessions, myMeasurements, myGoals, myWaterLogs, myNutritionLogs, currentUser, today]);

  // Weekly Activity Chart (last 7 days)
  const weeklyChartData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const iso = daysAgoIso(6 - i);
      const dt = new Date(iso + 'T12:00:00');
      const dayLabel = DAY_SHORT[language][getMonBasedDayIndex(dt)];
      const daySessions = mySessions.filter((s) => s.startedAt.slice(0, 10) === iso);
      return {
        label: dayLabel,
        minutes: Math.round(daySessions.reduce((sum, s) => sum + s.durationSeconds, 0) / 60),
        calories: daySessions.reduce((sum, s) => sum + s.estimatedCalories, 0),
      };
    });
  }, [mySessions, language]);

  // Monthly Volume Progress Chart
  const monthlyProgressData = useMemo(() => {
    const recent = [...mySessions].slice(0, 10).reverse();
    return recent.map((s) => ({
      date: formatShortDate(s.startedAt, language),
      volume: s.totalVolumeKg,
      calories: s.estimatedCalories,
    }));
  }, [mySessions, language]);

  const handleStartToday = () => {
    if (activeDraft) {
      navigate('/session');
      return;
    }
    startWorkoutSession(todayProgram, todayDayPlan && !todayDayPlan.isRestDay ? todayDayPlan : null);
    navigate('/session');
  };

  return (
    <div className="space-y-6">
      {/* Editorial Hero Split: Today's Workout Focus */}
      <section className="relative rounded-xl border border-zinc-800/90 overflow-hidden bg-[#111114]">
        <SmartImage
          src={MEDIA_ASSETS.heroGym}
          alt="Today workout hero"
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/95 via-[#09090B]/80 to-[#09090B]/30" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-xs font-medium text-zinc-400">
              {DAY_NAMES[language][todayIndex]} · {formatShortDate(today, language)}
              {isDemoMode && (
                <>
                  {' '}· <span className="text-amber-400">{tr(language, 'โหมดทดลอง', 'Demo Mode')}</span>
                </>
              )}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-zinc-50 leading-[1.05] [text-wrap:balance]">
              {activeDraft
                ? tr(language, 'กลับไปบันทึกเซสชันที่กำลังฝึกอยู่', 'Continue Your Active Session')
                : todayDayPlan && !todayDayPlan.isRestDay
                  ? todayDayPlan.title
                  : tr(language, 'พร้อมฝึกวันนี้หรือยัง?', 'Ready to Train Today?')}
            </h1>
            <p className="text-sm text-zinc-300">
              {todayProgram ? todayProgram.name : tr(language, 'ฝึกอิสระ', 'Freestyle')}
              {todayDayPlan && !todayDayPlan.isRestDay && (
                <>
                  {' '}· {todayDayPlan.exercises.length} {tr(language, 'ท่าออกกำลังกาย', 'exercises')}
                </>
              )}
              {todayDayPlan?.isRestDay && (
                <> · {tr(language, 'วันพักฟื้น — ยืดเหยียดหรือเดินเบาๆ ได้', 'Recovery day — light mobility or walk')}</>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button size="lg" onClick={handleStartToday}>
              <Play className="w-4 h-4 fill-current" />
              <span>
                {activeDraft
                  ? tr(language, 'ฝึกต่อทันที', 'Resume Workout')
                  : tr(language, 'เริ่มโปรแกรมวันนี้', "Start Today's Plan")}
              </span>
            </Button>
            <Button variant="secondary" size="lg" onClick={() => navigate('/planner')}>
              <span>{tr(language, 'จัดการตารางฝึก', 'Open Planner')}</span>
            </Button>
          </div>
        </div>
      </section>

      {/* 6 Real-Data KPI Row */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label={tr(language, 'ฝึกวันนี้', 'Workout Today')}
          value={stats.todaySessionsCount}
          meta={tr(language, 'เซสชันที่บันทึก', 'logged sessions')}
          highlight={stats.todaySessionsCount > 0}
        />
        <StatCard
          label={tr(language, 'เซสชันทั้งหมด', 'Total Sessions')}
          value={stats.totalSessions}
          meta={tr(language, 'ประวัติทั้งหมด', 'all-time records')}
        />
        <StatCard
          label={tr(language, 'เวลาฝึกสัปดาห์นี้', 'Weekly Duration')}
          value={formatMinutesLabel(stats.weeklySeconds, language)}
          meta={`${tr(language, 'เป้า', 'Goal')} ${myGoals.weeklyMinutesTarget}m`}
        />
        <StatCard
          label={tr(language, 'เผาผลาญ (ประมาณ)', 'Calories Burned')}
          value={`${stats.weeklyCalories.toLocaleString()}`}
          meta={tr(language, 'kcal · 7 วันล่าสุด', 'kcal · last 7 days')}
        />
        <StatCard
          label={tr(language, 'น้ำหนักปัจจุบัน', 'Current Weight')}
          value={stats.latestWeight > 0 ? `${stats.latestWeight.toFixed(1)}` : '-'}
          meta={`${tr(language, 'KG · เป้า', 'KG · Goal')} ${myGoals.targetWeightKg}`}
        />
        <StatCard
          label={tr(language, 'ฝึกต่อเนื่อง', 'Workout Streak')}
          value={`${stats.streak}`}
          meta={tr(language, 'วันต่อเนื่อง', 'consecutive days')}
        />
      </section>

      {/* Charts Grid */}
      <section className="grid lg:grid-cols-2 gap-6">
        {/* Weekly Activity Bar Chart */}
        <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-zinc-100">
                {tr(language, 'กิจกรรมรายสัปดาห์ (นาที)', 'Weekly Activity (Minutes)')}
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                {tr(language, '7 วันล่าสุดจากบันทึกการฝึกจริง', 'Last 7 days from logged sessions')}
              </p>
            </div>
            <span className="font-mono text-xs text-[#A3FF12] tabular-nums">
              {stats.weekSessionsCount}/{myGoals.weeklyWorkoutsTarget} {tr(language, 'วัน', 'days')}
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                <XAxis dataKey="label" stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: '#17171B',
                    borderColor: '#3F3F46',
                    borderRadius: 8,
                    color: '#F4F4F5',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="minutes" name={tr(language, 'นาที', 'Minutes')} fill="#A3FF12" radius={[6, 6, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Volume Progress Area Chart */}
        <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-zinc-100">
                {tr(language, 'พัฒนาการน้ำหนักรวม (Volume)', 'Volume Progress (KG)')}
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                {tr(language, 'น้ำหนักรวมต่อเซสชันย้อนหลัง', 'Total KG lifted across recent sessions')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/reports')}
              className="text-xs text-zinc-400 hover:text-[#A3FF12] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{tr(language, 'ดูรายงาน', 'View Reports')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyProgressData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="neonVolumeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A3FF12" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#A3FF12" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                <XAxis dataKey="date" stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#17171B',
                    borderColor: '#3F3F46',
                    borderRadius: 8,
                    color: '#F4F4F5',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="volume"
                  name={tr(language, 'ปริมาตรรวม (kg)', 'Volume (kg)')}
                  stroke="#A3FF12"
                  strokeWidth={2}
                  fill="url(#neonVolumeFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Bottom Split: Goal Completion + Recent History */}
      <section className="grid lg:grid-cols-5 gap-6">
        {/* Goal Completion & Quick Water */}
        <div className="lg:col-span-2 rounded-xl border border-zinc-800/90 bg-[#111114] p-5 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-end justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-zinc-100">
                  {tr(language, 'ความสำเร็จตามเป้าหมาย', 'Goal Completion')}
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {tr(language, 'สรุปความคืบหน้าประจำสัปดาห์และวันนี้', 'Weekly training & daily hydration')}
                </p>
              </div>
              <span className="font-display text-3xl font-bold text-[#A3FF12] tabular-nums">
                {stats.overallGoalPct}%
              </span>
            </div>

            <div className="space-y-4">
              {[
                {
                  label: tr(language, 'จำนวนวันฝึกสัปดาห์นี้', 'Weekly Workouts'),
                  val: `${stats.weekSessionsCount} / ${myGoals.weeklyWorkoutsTarget} ${tr(language, 'วัน', 'days')}`,
                  pct: stats.workoutGoalPct,
                },
                {
                  label: tr(language, 'เวลาฝึกรวม', 'Weekly Training Minutes'),
                  val: `${Math.round(stats.weeklySeconds / 60)} / ${myGoals.weeklyMinutesTarget} min`,
                  pct: stats.minutesGoalPct,
                },
                {
                  label: tr(language, 'การดื่มน้ำวันนี้', 'Water Intake Today'),
                  val: `${stats.todayWater} / ${myGoals.dailyWaterMl} ml`,
                  pct: stats.waterGoalPct,
                },
              ].map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-300">{item.label}</span>
                    <span className="font-mono text-zinc-400 tabular-nums">{item.val}</span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-[#A3FF12] rounded-full transition-all duration-300"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-800 flex items-center justify-between gap-3">
            <div className="text-xs text-zinc-400">
              <p className="text-zinc-200 font-medium">
                {tr(language, 'พลังงานที่ทานวันนี้', 'Calories Intake Today')}
              </p>
              <p className="font-mono tabular-nums mt-0.5">
                {stats.todayCaloriesIn.toLocaleString()} / {myGoals.dailyCaloriesTarget.toLocaleString()} kcal
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => addWaterLog(250)}>
              <Droplets className="w-3.5 h-3.5 text-[#A3FF12]" />
              <span>+250 ml</span>
            </Button>
          </div>
        </div>

        {/* Recent Workout History */}
        <div className="lg:col-span-3 rounded-xl border border-zinc-800/90 bg-[#111114] p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-base font-semibold text-zinc-100">
              {tr(language, 'ประวัติการฝึกล่าสุด', 'Recent Workout History')}
            </h2>
            <button
              type="button"
              onClick={() => navigate('/reports')}
              className="text-xs text-zinc-400 hover:text-[#A3FF12] cursor-pointer"
            >
              {tr(language, 'ดูทั้งหมด', 'See All')}
            </button>
          </div>

          {mySessions.length === 0 ? (
            <div className="py-10 text-center text-sm text-zinc-500">
              {tr(language, 'ยังไม่มีประวัติการฝึก เริ่มต้นเซสชันแรกของคุณได้เลย', 'No workout history yet. Start your first session.')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-xs text-zinc-500">
                    <th className="py-2.5 text-left font-medium">{tr(language, 'โปรแกรม / วันที่', 'Session / Date')}</th>
                    <th className="py-2.5 text-right font-medium">{tr(language, 'เวลา', 'Duration')}</th>
                    <th className="py-2.5 text-right font-medium">{tr(language, 'เซต', 'Sets')}</th>
                    <th className="py-2.5 text-right font-medium">{tr(language, 'น้ำหนักรวม', 'Volume')}</th>
                    <th className="py-2.5 text-right font-medium">{tr(language, 'แคลอรี', 'Kcal')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {mySessions.slice(0, 6).map((s) => (
                    <tr key={s.id} className="hover:bg-zinc-900/60 transition-colors">
                      <td className="py-3 pr-3">
                        <p className="font-medium text-zinc-100 truncate max-w-[240px]">{s.dayTitle || s.programName}</p>
                        <p className="text-xs text-zinc-500">
                          {s.programName} · {formatShortDate(s.startedAt, language)}
                        </p>
                      </td>
                      <td className="py-3 text-right font-mono text-xs text-zinc-300 tabular-nums whitespace-nowrap">
                        {formatMinutesLabel(s.durationSeconds, language)}
                      </td>
                      <td className="py-3 text-right font-mono text-xs text-zinc-300 tabular-nums">
                        {s.totalSets}
                      </td>
                      <td className="py-3 text-right font-mono text-xs text-zinc-100 tabular-nums whitespace-nowrap">
                        {s.totalVolumeKg.toLocaleString()} kg
                      </td>
                      <td className="py-3 text-right font-mono text-xs text-[#A3FF12] tabular-nums whitespace-nowrap">
                        ~{s.estimatedCalories}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
