import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Trash2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { tr } from '../data/i18n';
import {
  downloadCsv,
  formatFullDateTime,
  formatMinutesLabel,
  todayIso,
} from '../lib/utils';
import { Button, ConfirmDialog, SectionHeader, StatCard } from '../components/ui/Common';

export function ReportsPage() {
  const { language, mySessions, deleteSession, notify } = useApp();
  const [period, setPeriod] = useState<'week' | 'month' | 'all'>('month');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const now = Date.now();
    return mySessions.filter((s) => {
      if (period === 'all') return true;
      const diffDays = (now - new Date(s.startedAt).getTime()) / (1000 * 60 * 60 * 24);
      return period === 'week' ? diffDays <= 7 : diffDays <= 31;
    });
  }, [mySessions, period]);

  const metrics = useMemo(() => {
    const workoutDays = new Set(filtered.map((s) => s.startedAt.slice(0, 10))).size;
    const totalSeconds = filtered.reduce((s, x) => s + x.durationSeconds, 0);
    const totalVolume = filtered.reduce((s, x) => s + x.totalVolumeKg, 0);
    const totalSets = filtered.reduce((s, x) => s + x.totalSets, 0);
    const totalReps = filtered.reduce((s, x) => s + x.totalReps, 0);
    const totalCalories = filtered.reduce((s, x) => s + x.estimatedCalories, 0);

    // Muscle group set distribution
    const muscleMap = new Map<string, number>();
    filtered.forEach((s) => {
      s.exercises.forEach((ex) => {
        const doneSets = ex.sets.filter((st) => st.completed).length;
        if (doneSets > 0) {
          muscleMap.set(ex.category, (muscleMap.get(ex.category) ?? 0) + doneSets);
        }
      });
    });
    const muscleData = Array.from(muscleMap.entries())
      .map(([muscle, sets]) => ({ muscle, sets }))
      .sort((a, b) => b.sets - a.sets);

    return {
      workoutDays,
      totalSeconds,
      totalVolume,
      totalSets,
      totalReps,
      totalCalories,
      muscleData,
    };
  }, [filtered]);

  // Weekly vs Monthly comparison
  const comparison = useMemo(() => {
    const now = Date.now();
    const week = mySessions.filter((s) => (now - new Date(s.startedAt).getTime()) / 86400000 <= 7);
    const month = mySessions.filter((s) => (now - new Date(s.startedAt).getTime()) / 86400000 <= 31);
    return [
      {
        label: tr(language, '7 วันล่าสุด', 'Last 7 Days'),
        sessions: week.length,
        volume: week.reduce((s, x) => s + x.totalVolumeKg, 0),
        minutes: Math.round(week.reduce((s, x) => s + x.durationSeconds, 0) / 60),
      },
      {
        label: tr(language, '30 วันล่าสุด', 'Last 30 Days'),
        sessions: month.length,
        volume: month.reduce((s, x) => s + x.totalVolumeKg, 0),
        minutes: Math.round(month.reduce((s, x) => s + x.durationSeconds, 0) / 60),
      },
    ];
  }, [mySessions, language]);

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      notify('info', tr(language, 'ไม่มีข้อมูลสำหรับส่งออก', 'No records to export'));
      return;
    }
    downloadCsv(
      `fitness-pro-report-${period}-${todayIso()}.csv`,
      ['Date', 'Program', 'Day Title', 'Duration (min)', 'Total Sets', 'Total Reps', 'Volume (KG)', 'Est. Calories', 'Notes'],
      filtered.map((s) => [
        s.startedAt.slice(0, 10),
        s.programName,
        s.dayTitle,
        Math.round(s.durationSeconds / 60),
        s.totalSets,
        s.totalReps,
        s.totalVolumeKg,
        s.estimatedCalories,
        s.notes,
      ])
    );
    notify('success', tr(language, 'ส่งออกไฟล์ CSV เรียบร้อยแล้ว', 'CSV report downloaded'));
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={tr(language, 'รายงานและสถิติการฝึก', 'Reports & Analytics')}
        subtitle={tr(
          language,
          'วิเคราะห์จำนวนวัน เวลาฝึก น้ำหนักรวม เซต/ครั้ง พัฒนาการกล้ามเนื้อ และส่งออกเป็นไฟล์ CSV',
          'Analyze workout frequency, duration, volume, muscle distribution, and export safe CSV reports.'
        )}
        action={
          <>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#111114] border border-zinc-800">
              {([
                ['week', tr(language, 'รายสัปดาห์', 'Weekly')],
                ['month', tr(language, 'รายเดือน', 'Monthly')],
                ['all', tr(language, 'ทั้งหมด', 'All Time')],
              ] as const).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setPeriod(val)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    period === val ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <Button onClick={handleExportCsv}>
              <Download className="w-4 h-4" />
              <span>{tr(language, 'Export CSV', 'Export CSV')}</span>
            </Button>
          </>
        }
      />

      {/* Metrics Row */}
      <section className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard label={tr(language, 'จำนวนวันฝึก', 'Workout Days')} value={metrics.workoutDays} highlight />
        <StatCard label={tr(language, 'เวลาฝึกรวม', 'Total Duration')} value={formatMinutesLabel(metrics.totalSeconds, language)} />
        <StatCard label={tr(language, 'น้ำหนักรวม', 'Total Volume')} value={`${metrics.totalVolume.toLocaleString()}`} meta="KG" />
        <StatCard label={tr(language, 'จำนวนเซต', 'Total Sets')} value={metrics.totalSets.toLocaleString()} />
        <StatCard label={tr(language, 'จำนวนครั้ง', 'Total Reps')} value={metrics.totalReps.toLocaleString()} />
        <StatCard label={tr(language, 'เผาผลาญ (ประมาณ)', 'Est. Calories')} value={`~${metrics.totalCalories.toLocaleString()}`} meta="Kcal" />
      </section>

      {/* Muscle Distribution + Weekly vs Monthly Comparison */}
      <section className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5">
          <h2 className="text-base font-semibold text-zinc-100 mb-4">
            {tr(language, 'จำนวนเซตแยกตามกลุ่มกล้ามเนื้อ', 'Sets by Muscle Group')}
          </h2>
          <div className="h-64">
            {metrics.muscleData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-zinc-500">
                {tr(language, 'ไม่มีข้อมูลการฝึกในช่วงนี้', 'No workout data in this period.')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.muscleData} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                  <XAxis dataKey="muscle" stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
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
                  <Bar dataKey="sets" name={tr(language, 'เซต', 'Sets')} fill="#A3FF12" radius={[6, 6, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5 space-y-4">
          <h2 className="text-base font-semibold text-zinc-100">
            {tr(language, 'เปรียบเทียบรายสัปดาห์กับรายเดือน', 'Weekly vs Monthly Comparison')}
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {comparison.map((c) => (
              <div key={c.label} className="rounded-lg border border-zinc-800 bg-[#0B0B0E] p-4 space-y-3">
                <p className="text-xs font-medium text-zinc-400">{c.label}</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">{tr(language, 'เซสชัน', 'Sessions')}</span>
                    <span className="font-mono text-zinc-100 tabular-nums">{c.sessions}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">{tr(language, 'เวลาฝึก', 'Minutes')}</span>
                    <span className="font-mono text-zinc-100 tabular-nums">{c.minutes} min</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">{tr(language, 'น้ำหนักรวม', 'Volume')}</span>
                    <span className="font-mono text-[#A3FF12] tabular-nums">{c.volume.toLocaleString()} kg</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Full History Table */}
      <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5 overflow-x-auto">
        <h2 className="text-base font-semibold text-zinc-100 mb-4">
          {tr(language, 'ประวัติการฝึกทั้งหมด', 'Session Log Table')}
        </h2>
        {filtered.length === 0 ? (
          <p className="text-sm text-zinc-500 py-8 text-center">
            {tr(language, 'ยังไม่มีข้อมูลการฝึกในช่วงเวลานี้', 'No sessions recorded in this timeframe.')}
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-xs text-zinc-500">
                <th className="py-2.5 text-left font-medium">{tr(language, 'วันเวลา', 'Date')}</th>
                <th className="py-2.5 text-left font-medium">{tr(language, 'โปรแกรม', 'Program')}</th>
                <th className="py-2.5 text-right font-medium">{tr(language, 'เวลา', 'Duration')}</th>
                <th className="py-2.5 text-right font-medium">{tr(language, 'เซต/ครั้ง', 'Sets / Reps')}</th>
                <th className="py-2.5 text-right font-medium">{tr(language, 'น้ำหนักรวม', 'Volume')}</th>
                <th className="py-2.5 text-right font-medium">{tr(language, 'แคลอรี', 'Kcal')}</th>
                <th className="py-2.5 text-right font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-zinc-900/50">
                  <td className="py-3 pr-3 whitespace-nowrap text-xs text-zinc-400">
                    {formatFullDateTime(s.startedAt, language)}
                  </td>
                  <td className="py-3 pr-3">
                    <p className="font-medium text-zinc-100">{s.dayTitle || s.programName}</p>
                    <p className="text-xs text-zinc-500">{s.programName}</p>
                  </td>
                  <td className="py-3 text-right font-mono text-xs tabular-nums text-zinc-300">
                    {formatMinutesLabel(s.durationSeconds, language)}
                  </td>
                  <td className="py-3 text-right font-mono text-xs tabular-nums text-zinc-300">
                    {s.totalSets} / {s.totalReps}
                  </td>
                  <td className="py-3 text-right font-mono text-xs tabular-nums text-zinc-100">
                    {s.totalVolumeKg.toLocaleString()} kg
                  </td>
                  <td className="py-3 text-right font-mono text-xs tabular-nums text-[#A3FF12]">
                    ~{s.estimatedCalories}
                  </td>
                  <td className="py-3 text-right pl-2">
                    <button
                      type="button"
                      onClick={() => setDeleteId(s.id)}
                      className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer"
                      aria-label="Delete session"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title={tr(language, 'ยืนยันการลบประวัติ', 'Delete Session')}
        message={tr(language, 'ต้องการลบบันทึกการฝึกนี้ใช่หรือไม่?', 'Delete this workout session from history?')}
        confirmLabel={tr(language, 'ลบ', 'Delete')}
        cancelLabel={tr(language, 'ยกเลิก', 'Cancel')}
        onConfirm={() => {
          if (deleteId) deleteSession(deleteId);
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
