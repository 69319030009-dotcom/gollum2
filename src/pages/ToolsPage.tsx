import React, { useEffect, useState } from 'react';
import { Bell, Droplets, Flag, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { DAY_SHORT, tr } from '../data/i18n';
import { formatDuration, getMonBasedDayIndex, playSoftBeep, todayIso } from '../lib/utils';
import { Button, InputField, SectionHeader } from '../components/ui/Common';

export function ToolsPage() {
  const {
    language,
    myWaterLogs,
    myGoals,
    mySessions,
    myReminders,
    visiblePrograms,
    addWaterLog,
    deleteWaterLog,
    updateGoals,
    saveReminder,
    deleteReminder,
    toggleReminder,
    notify,
  } = useApp();

  // Stopwatch state
  const [swSeconds, setSwSeconds] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);

  // Countdown / Rest Timer state
  const [cdInitial, setCdInitial] = useState(60);
  const [cdRemaining, setCdRemaining] = useState(60);
  const [cdRunning, setCdRunning] = useState(false);

  // Water custom input
  const [customWater, setCustomWater] = useState('350');
  const [waterGoalInput, setWaterGoalInput] = useState(String(myGoals.dailyWaterMl));

  // Reminder form
  const [remTitle, setRemTitle] = useState('');
  const [remMsg, setRemMsg] = useState('');
  const [remTime, setRemTime] = useState('18:00');
  const [remDays, setRemDays] = useState<number[]>([0, 2, 4]);

  useEffect(() => {
    if (!swRunning) return;
    const t = window.setInterval(() => setSwSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [swRunning]);

  useEffect(() => {
    if (!cdRunning) return;
    const t = window.setInterval(() => {
      setCdRemaining((prev) => {
        if (prev <= 1) {
          setCdRunning(false);
          playSoftBeep();
          notify('info', tr(language, 'หมดเวลานับถอยหลังแล้ว!', 'Countdown complete!'));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [cdRunning, language, notify]);

  const today = todayIso();
  const todayWaterLogs = myWaterLogs.filter((w) => w.logDate === today);
  const totalWaterMl = todayWaterLogs.reduce((s, w) => s + w.amountMl, 0);
  const waterPct = Math.min(100, Math.round((totalWaterMl / Math.max(1, myGoals.dailyWaterMl)) * 100));

  const primaryProgram = visiblePrograms.find((p) => p.isFavorite) ?? visiblePrograms[0] ?? null;
  const todayDayIdx = getMonBasedDayIndex();

  // Check which Mon-Sun days this week already have a completed workout
  const weekCompletedDays = new Set<number>();
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - todayDayIdx);
  startOfWeek.setHours(0, 0, 0, 0);
  mySessions.forEach((s) => {
    const dt = new Date(s.startedAt);
    if (dt >= startOfWeek) weekCompletedDays.add(getMonBasedDayIndex(dt));
  });

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    saveReminder({
      title: remTitle.trim(),
      message: remMsg.trim() || tr(language, 'ถึงเวลาออกกำลังกายแล้ว', 'Time to train!'),
      reminderTime: remTime,
      days: remDays,
      enabled: true,
      isRead: false,
    });
    setRemTitle('');
    setRemMsg('');
  };

  const toggleRemDay = (idx: number) => {
    setRemDays((prev) =>
      prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx].sort()
    );
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={tr(language, 'เครื่องมือและตัวจับเวลา', 'Timers & Training Tools')}
        subtitle={tr(
          language,
          'นาฬิกาจับเวลา ตัวนับถอยหลังเวลาพัก ปฏิทินประจำสัปดาห์ ตัวบันทึกการดื่มน้ำ และการแจ้งเตือน',
          'Stopwatch, rest countdown timer, weekly calendar, hydration tracker, and workout reminders.'
        )}
      />

      {/* Timers Grid */}
      <section className="grid lg:grid-cols-2 gap-6">
        {/* Stopwatch */}
        <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              {tr(language, 'นาฬิกาจับเวลา (Stopwatch / Workout Timer)', 'Stopwatch / Workout Timer')}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {tr(language, 'จับเวลาการฝึกต่อเนื่องพร้อมบันทึกรอบ (Lap)', 'Track continuous workout time and lap splits')}
            </p>
          </div>
          <div className="py-6 rounded-xl bg-[#0B0B0E] border border-zinc-800 text-center">
            <p className="font-mono text-5xl sm:text-6xl font-semibold text-zinc-50 tabular-nums tracking-tight">
              {formatDuration(swSeconds)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => setSwRunning((r) => !r)}>
              {swRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{swRunning ? tr(language, 'หยุดชั่วคราว', 'Pause') : tr(language, 'เริ่ม', 'Start')}</span>
            </Button>
            <Button
              variant="secondary"
              disabled={swSeconds === 0}
              onClick={() => setLaps((prev) => [swSeconds, ...prev])}
            >
              <Flag className="w-4 h-4" />
              <span>{tr(language, 'บันทึกรอบ', 'Lap')}</span>
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setSwRunning(false);
                setSwSeconds(0);
                setLaps([]);
              }}
            >
              <RotateCcw className="w-4 h-4" />
              <span>{tr(language, 'รีเซ็ต', 'Reset')}</span>
            </Button>
          </div>

          {laps.length > 0 && (
            <div className="max-h-36 overflow-y-auto divide-y divide-zinc-800/70 border-t border-zinc-800 pt-2">
              {laps.map((val, idx) => (
                <div key={`${val}_${idx}`} className="py-1.5 flex justify-between text-xs font-mono tabular-nums">
                  <span className="text-zinc-500">Lap {laps.length - idx}</span>
                  <span className="text-zinc-200">{formatDuration(val)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Countdown / Rest Timer */}
        <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              {tr(language, 'ตัวนับถอยหลัง & เวลาพัก (Countdown / Rest)', 'Countdown & Rest Timer')}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {tr(language, 'ตั้งเวลาพักเซตหรือ Interval พร้อมเสียงแจ้งเตือนเมื่อหมดเวลา', 'Preset rest or interval timer with audio alert')}
            </p>
          </div>
          <div className="py-6 rounded-xl bg-[#0B0B0E] border border-zinc-800 text-center">
            <p
              className={`font-mono text-5xl sm:text-6xl font-semibold tabular-nums tracking-tight ${
                cdRemaining === 0 ? 'text-[#A3FF12]' : 'text-zinc-50'
              }`}
            >
              {formatDuration(cdRemaining)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[30, 45, 60, 90, 120, 180].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setCdRunning(false);
                  setCdInitial(sec);
                  setCdRemaining(sec);
                }}
                className={`px-3 py-2 rounded-lg text-xs font-mono border cursor-pointer ${
                  cdInitial === sec
                    ? 'bg-zinc-800 border-[#A3FF12]/60 text-[#A3FF12]'
                    : 'bg-[#0B0B0E] border-zinc-800 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {sec >= 60 ? `${sec / 60}m` : `${sec}s`}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => setCdRunning((r) => !r)} disabled={cdRemaining === 0}>
              {cdRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{cdRunning ? tr(language, 'หยุดชั่วคราว', 'Pause') : tr(language, 'เริ่มนับถอยหลัง', 'Start Timer')}</span>
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setCdRunning(false);
                setCdRemaining(cdInitial);
              }}
            >
              <RotateCcw className="w-4 h-4" />
              <span>{tr(language, 'รีเซ็ต', 'Reset')}</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Weekly Calendar */}
      <section className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              {tr(language, 'ปฏิทินการฝึกประจำสัปดาห์', 'Weekly Training Calendar')}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {primaryProgram ? primaryProgram.name : tr(language, 'ไม่มีโปรแกรมหลัก', 'No favorite program')}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {DAY_SHORT[language].map((dayLabel, idx) => {
            const plan = primaryProgram?.days.find((d) => d.dayOfWeek === idx);
            const done = weekCompletedDays.has(idx);
            const isToday = idx === todayDayIdx;
            return (
              <div
                key={dayLabel}
                className={`rounded-lg border p-3.5 space-y-2 ${
                  isToday
                    ? 'bg-[#14170E] border-[#A3FF12]/60'
                    : 'bg-[#0B0B0E] border-zinc-800'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className={isToday ? 'font-semibold text-[#A3FF12]' : 'text-zinc-400'}>
                    {dayLabel}
                  </span>
                  {done && (
                    <span className="text-[10px] font-medium text-[#A3FF12]">
                      {tr(language, 'เสร็จแล้ว', 'Done')}
                    </span>
                  )}
                </div>
                <p className="text-xs font-medium text-zinc-100 line-clamp-2 min-h-[2rem]">
                  {plan ? (plan.isRestDay ? tr(language, 'วันพักฟื้น', 'Rest Day') : plan.title) : '-'}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Water Intake & Workout Reminders */}
      <section className="grid lg:grid-cols-2 gap-6">
        {/* Water Intake Tracker */}
        <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5 space-y-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-zinc-100 flex items-center gap-2">
                <Droplets className="w-4 h-4 text-[#A3FF12]" />
                <span>{tr(language, 'บันทึกการดื่มน้ำวันนี้', 'Water Intake Tracker')}</span>
              </h2>
              <p className="font-mono text-2xl font-bold text-zinc-50 mt-1 tabular-nums">
                {totalWaterMl.toLocaleString()}{' '}
                <span className="text-sm font-normal text-zinc-500">/ {myGoals.dailyWaterMl.toLocaleString()} ml</span>
              </p>
            </div>
            <span className="font-mono text-sm text-[#A3FF12] tabular-nums">{waterPct}%</span>
          </div>

          <div className="h-2.5 rounded-full bg-zinc-800 overflow-hidden">
            <div className="h-full bg-[#A3FF12] rounded-full transition-all duration-300" style={{ width: `${waterPct}%` }} />
          </div>

          <div className="flex flex-wrap gap-2">
            {[200, 250, 500, 750].map((ml) => (
              <Button key={ml} variant="secondary" size="sm" onClick={() => addWaterLog(ml)}>
                +{ml} ml
              </Button>
            ))}
          </div>

          <div className="flex items-end gap-2 pt-2 border-t border-zinc-800">
            <div className="flex-1">
              <InputField
                label={tr(language, 'ระบุปริมาณเอง (ml)', 'Custom amount (ml)')}
                type="number"
                min={50}
                max={3000}
                value={customWater}
                onChange={(e) => setCustomWater(e.target.value)}
              />
            </div>
            <Button onClick={() => addWaterLog(Number(customWater) || 250)}>
              <Plus className="w-4 h-4" />
              <span>{tr(language, 'บันทึก', 'Log')}</span>
            </Button>
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <InputField
                label={tr(language, 'เป้าหมายการดื่มน้ำรายวัน (ml)', 'Daily goal (ml)')}
                type="number"
                min={500}
                max={10000}
                value={waterGoalInput}
                onChange={(e) => setWaterGoalInput(e.target.value)}
              />
            </div>
            <Button
              variant="secondary"
              onClick={() => updateGoals({ dailyWaterMl: Math.max(500, Number(waterGoalInput) || 2500) })}
            >
              {tr(language, 'ตั้งเป้า', 'Update')}
            </Button>
          </div>

          {todayWaterLogs.length > 0 && (
            <div className="max-h-32 overflow-y-auto divide-y divide-zinc-800/70 pt-2 border-t border-zinc-800">
              {[...todayWaterLogs].reverse().map((w) => (
                <div key={w.id} className="py-1.5 flex items-center justify-between text-xs">
                  <span className="font-mono text-zinc-200 tabular-nums">+{w.amountMl} ml</span>
                  <button
                    type="button"
                    onClick={() => deleteWaterLog(w.id)}
                    className="text-zinc-500 hover:text-red-400 cursor-pointer"
                    aria-label="Delete water entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Workout Reminders */}
        <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5 space-y-4">
          <h2 className="text-base font-semibold text-zinc-100 flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#A3FF12]" />
            <span>{tr(language, 'การแจ้งเตือนการฝึก', 'Workout Reminders')}</span>
          </h2>

          <form onSubmit={handleAddReminder} className="space-y-3 pb-4 border-b border-zinc-800">
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <InputField
                  label={tr(language, 'หัวข้อแจ้งเตือน', 'Title')}
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  placeholder={tr(language, 'เช่น เตรียมตัวฝึกเย็นนี้', 'e.g. Evening Strength')}
                  required
                />
              </div>
              <InputField
                label={tr(language, 'เวลา', 'Time')}
                type="time"
                value={remTime}
                onChange={(e) => setRemTime(e.target.value)}
                required
              />
            </div>
            <InputField
              label={tr(language, 'ข้อความ', 'Message')}
              value={remMsg}
              onChange={(e) => setRemMsg(e.target.value)}
              placeholder={tr(language, 'วอร์มอัพ 10 นาทีก่อนเริ่ม', 'Warm up for 10 min')}
            />
            <div className="flex flex-wrap items-center gap-1.5">
              {DAY_SHORT[language].map((d, idx) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleRemDay(idx)}
                  className={`px-2.5 py-1.5 rounded text-xs cursor-pointer ${
                    remDays.includes(idx)
                      ? 'bg-[#A3FF12] text-[#09090B] font-semibold'
                      : 'bg-zinc-900 border border-zinc-800 text-zinc-400'
                  }`}
                >
                  {d}
                </button>
              ))}
              <Button type="submit" size="sm" className="ml-auto">
                <Plus className="w-3.5 h-3.5" />
                <span>{tr(language, 'เพิ่มแจ้งเตือน', 'Add')}</span>
              </Button>
            </div>
          </form>

          {myReminders.length === 0 ? (
            <p className="text-xs text-zinc-500 text-center py-4">
              {tr(language, 'ยังไม่มีรายการแจ้งเตือน', 'No reminders set')}
            </p>
          ) : (
            <div className="space-y-2.5">
              {myReminders.map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg border border-zinc-800 bg-[#0B0B0E] p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-100 truncate">
                      {r.title}{' '}
                      <span className="font-mono text-xs text-[#A3FF12] ml-1.5 tabular-nums">{r.reminderTime}</span>
                    </p>
                    <p className="text-xs text-zinc-500 truncate mt-0.5">{r.message}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleReminder(r.id)}
                      className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                        r.enabled ? 'bg-[#A3FF12]/15 text-[#A3FF12]' : 'bg-zinc-800 text-zinc-500'
                      }`}
                    >
                      {r.enabled ? tr(language, 'เปิด', 'On') : tr(language, 'ปิด', 'Off')}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteReminder(r.id)}
                      className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer"
                      aria-label="Delete reminder"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
