import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Square,
  Timer,
  Trash2,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { tr } from '../data/i18n';
import { createId, formatDuration, formatMinutesLabel } from '../lib/utils';
import { WorkoutSession } from '../types';
import {
  Button,
  ConfirmDialog,
  Modal,
  SectionHeader,
  SelectField,
  TextAreaField,
} from '../components/ui/Common';

export function WorkoutSessionPage() {
  const {
    db,
    language,
    visiblePrograms,
    activeDraft,
    startWorkoutSession,
    updateActiveDraft,
    completeActiveWorkout,
    cancelActiveWorkout,
  } = useApp();
  const navigate = useNavigate();

  const [selectedProgId, setSelectedProgId] = useState(visiblePrograms[0]?.id ?? '');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(0);
  const [addExOpen, setAddExOpen] = useState(false);
  const [pickExId, setPickExId] = useState('');
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [finishNotes, setFinishNotes] = useState('');
  const [summarySession, setSummarySession] = useState<WorkoutSession | null>(null);

  const selectedProgram = visiblePrograms.find((p) => p.id === selectedProgId) ?? null;
  const trainingDays = selectedProgram?.days.filter((d) => !d.isRestDay && d.exercises.length > 0) ?? [];
  const chosenDay =
    trainingDays.find((d) => d.dayOfWeek === selectedDayIdx) ?? trainingDays[0] ?? null;

  // Completion Summary View
  if (summarySession) {
    return (
      <div className="max-w-2xl mx-auto py-8 space-y-6">
        <div className="rounded-xl border border-[#A3FF12]/40 bg-[#14170E] p-8 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-[#A3FF12] text-[#09090B] flex items-center justify-center">
            <Check className="w-6 h-6 stroke-[3]" />
          </div>
          <h1 className="font-display text-4xl font-bold text-zinc-50">
            {tr(language, 'บันทึกการฝึกเรียบร้อยแล้ว', 'Workout Complete')}
          </h1>
          <p className="text-sm text-zinc-300">
            {summarySession.programName} · {summarySession.dayTitle}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: tr(language, 'เวลาฝึก', 'Duration'), value: formatMinutesLabel(summarySession.durationSeconds, language) },
            { label: tr(language, 'เซตที่สำเร็จ', 'Completed Sets'), value: summarySession.totalSets },
            { label: tr(language, 'น้ำหนักรวม', 'Total Volume'), value: `${summarySession.totalVolumeKg.toLocaleString()} kg` },
            { label: tr(language, 'เผาผลาญ (ประมาณ)', 'Est. Calories'), value: `~${summarySession.estimatedCalories} kcal` },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-zinc-800 bg-[#111114] p-4 text-center">
              <p className="text-xs text-zinc-500">{item.label}</p>
              <p className="mt-1.5 font-display text-2xl font-bold text-zinc-50 tabular-nums">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-center gap-3">
          <Button variant="secondary" onClick={() => navigate('/reports')}>
            {tr(language, 'ดูรายงาน', 'View Reports')}
          </Button>
          <Button
            onClick={() => {
              setSummarySession(null);
              navigate('/');
            }}
          >
            {tr(language, 'กลับหน้าภาพรวม', 'Back to Dashboard')}
          </Button>
        </div>
      </div>
    );
  }

  // Launcher View (No active workout)
  if (!activeDraft) {
    return (
      <div className="space-y-6">
        <SectionHeader
          title={tr(language, 'บันทึกการฝึกจริง', 'Live Workout Session')}
          subtitle={tr(
            language,
            'เลือกโปรแกรมและวันฝึกเพื่อเริ่มจับเวลา บันทึกน้ำหนัก/ครั้ง และนับถอยหลังเวลาพัก ข้อมูลเซสชันจะถูกบันทึกอัตโนมัติแม้รีเฟรชหน้า',
            'Pick a program day or start freestyle. Track sets, weights, and rest countdowns with automatic refresh recovery.'
          )}
        />

        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 rounded-xl border border-zinc-800/90 bg-[#111114] p-6 space-y-5">
            <h2 className="text-lg font-semibold text-zinc-100">
              {tr(language, 'เริ่มจากโปรแกรมที่วางไว้', 'Start From Program')}
            </h2>
            <SelectField
              label={tr(language, 'โปรแกรมฝึก', 'Workout Program')}
              value={selectedProgId}
              onChange={(e) => {
                setSelectedProgId(e.target.value);
                setSelectedDayIdx(0);
              }}
            >
              {visiblePrograms.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </SelectField>

            {trainingDays.length > 0 && (
              <div className="space-y-2">
                <span className="block text-xs font-medium text-zinc-400">
                  {tr(language, 'เลือกวันฝึก', 'Select Training Day')}
                </span>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {trainingDays.map((d) => {
                    const active = chosenDay?.dayOfWeek === d.dayOfWeek;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setSelectedDayIdx(d.dayOfWeek)}
                        className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#14170E] border-[#A3FF12]/60 text-zinc-50'
                            : 'bg-[#0B0B0E] border-zinc-800 text-zinc-400 hover:border-zinc-700'
                        }`}
                      >
                        <p className="text-sm font-semibold text-zinc-100">{d.title}</p>
                        <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                          {d.exercises.length} {tr(language, 'ท่าออกกำลังกาย', 'exercises')}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <Button
              size="lg"
              className="w-full"
              onClick={() => startWorkoutSession(selectedProgram, chosenDay)}
              disabled={!selectedProgram || !chosenDay}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{tr(language, 'เริ่มฝึกโปรแกรมนี้', 'Start This Session')}</span>
            </Button>
          </div>

          <div className="lg:col-span-2 rounded-xl border border-zinc-800/90 bg-[#111114] p-6 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-zinc-100">
                {tr(language, 'เริ่มฝึกแบบอิสระ', 'Freestyle Session')}
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                {tr(
                  language,
                  'เพิ่มท่าออกกำลังกายระหว่างฝึกได้เอง เหมาะสำหรับวันที่ต้องการสลับท่าหรือทดลองโปรแกรมใหม่',
                  'Start an empty session and add exercises as you go.'
                )}
              </p>
            </div>
            <Button
              variant="secondary"
              size="lg"
              className="w-full"
              onClick={() => startWorkoutSession(null, null)}
            >
              <Plus className="w-4 h-4" />
              <span>{tr(language, 'เริ่มเซสชันอิสระ', 'Start Freestyle Workout')}</span>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Active Session Computation
  const completedSets = activeDraft.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
    0
  );
  const totalSets = activeDraft.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);

  const toggleSetComplete = (exIndex: number, setId: string) => {
    updateActiveDraft((prev) => {
      let restSecToStart: number | null = null;
      const nextExercises = prev.exercises.map((ex, i) => {
        if (i !== exIndex) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => {
            if (s.id !== setId) return s;
            const nextDone = !s.completed;
            if (nextDone) restSecToStart = s.restSeconds || prev.restDurationDefault;
            return {
              ...s,
              completed: nextDone,
              skipped: false,
              completedAt: nextDone ? new Date().toISOString() : undefined,
            };
          }),
        };
      });
      return {
        ...prev,
        exercises: nextExercises,
        ...(restSecToStart !== null
          ? { restRemainingSeconds: restSecToStart, restActive: true }
          : {}),
      };
    });
  };

  const updateSetValue = (
    exIndex: number,
    setId: string,
    field: 'weightKg' | 'reps',
    value: number
  ) => {
    updateActiveDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex, i) =>
        i !== exIndex
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s) => (s.id === setId ? { ...s, [field]: Math.max(0, value) } : s)),
            }
      ),
    }));
  };

  const addExtraSet = (exIndex: number) => {
    updateActiveDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex, i) => {
        if (i !== exIndex) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: createId('set'),
              exerciseId: ex.exerciseId,
              exerciseName: ex.exerciseName,
              category: ex.category,
              setNumber: ex.sets.length + 1,
              targetReps: ex.targetReps,
              reps: last?.reps ?? 10,
              weightKg: last?.weightKg ?? 0,
              completed: false,
              skipped: false,
              restSeconds: ex.restSeconds,
            },
          ],
        };
      }),
    }));
  };

  const removeSet = (exIndex: number, setId: string) => {
    updateActiveDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex, i) => {
        if (i !== exIndex) return ex;
        const filtered = ex.sets.filter((s) => s.id !== setId);
        return {
          ...ex,
          sets: filtered.map((s, idx) => ({ ...s, setNumber: idx + 1 })),
        };
      }),
    }));
  };

  const skipExercise = (exIndex: number) => {
    updateActiveDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex, i) =>
        i === exIndex ? { ...ex, skipped: !ex.skipped } : ex
      ),
    }));
  };

  const addExerciseToSession = () => {
    const ex = db?.exercises.find((e) => e.id === (pickExId || db?.exercises[0]?.id));
    if (!ex) return;
    const name = language === 'th' ? ex.nameTh : ex.nameEn;
    updateActiveDraft((prev) => ({
      ...prev,
      exercises: [
        ...prev.exercises,
        {
          exerciseId: ex.id,
          exerciseName: name,
          category: ex.category,
          targetReps: ex.recommendedReps,
          restSeconds: 60,
          skipped: false,
          sets: Array.from({ length: ex.recommendedSets }, (_, idx) => ({
            id: createId('set'),
            exerciseId: ex.id,
            exerciseName: name,
            category: ex.category,
            setNumber: idx + 1,
            targetReps: ex.recommendedReps,
            reps: parseInt(ex.recommendedReps, 10) || 10,
            weightKg: 0,
            completed: false,
            skipped: false,
            restSeconds: 60,
          })),
        },
      ],
    }));
    setAddExOpen(false);
  };

  const handleFinish = () => {
    const result = completeActiveWorkout(finishNotes);
    if (result) setSummarySession(result);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Session Control Strip */}
      <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <p className="text-xs text-zinc-400">
            {activeDraft.programName} ·{' '}
            <span className={activeDraft.isPaused ? 'text-amber-400' : 'text-[#A3FF12]'}>
              {activeDraft.isPaused
                ? tr(language, 'พักชั่วคราว', 'Paused')
                : tr(language, 'กำลังบันทึกการฝึก', 'Active')}
            </span>
          </p>
          <h1 className="font-display text-3xl font-bold text-zinc-50 mt-1">{activeDraft.dayTitle}</h1>
          <p className="text-xs text-zinc-400 mt-1 tabular-nums">
            {tr(language, 'สำเร็จแล้ว', 'Progress')}: {completedSets} / {totalSets} {tr(language, 'เซต', 'sets')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-lg bg-[#0B0B0E] border border-zinc-800 text-center">
            <p className="text-[10px] text-zinc-500">{tr(language, 'เวลาฝึก', 'Elapsed')}</p>
            <p className="font-mono text-2xl font-semibold text-zinc-50 tabular-nums leading-tight">
              {formatDuration(activeDraft.elapsedSeconds)}
            </p>
          </div>

          <Button
            variant="secondary"
            onClick={() =>
              updateActiveDraft((prev) => ({
                ...prev,
                isPaused: !prev.isPaused,
                lastTickAt: Date.now(),
              }))
            }
          >
            {activeDraft.isPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4" />}
            <span>{activeDraft.isPaused ? tr(language, 'ทำต่อ', 'Resume') : tr(language, 'พัก', 'Pause')}</span>
          </Button>

          <Button variant="danger" onClick={() => setCancelConfirmOpen(true)}>
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>{tr(language, 'ยกเลิก', 'Cancel')}</span>
          </Button>
          <Button onClick={handleFinish}>
            <Check className="w-4 h-4" />
            <span>{tr(language, 'จบและบันทึก', 'Finish Workout')}</span>
          </Button>
        </div>
      </div>

      {/* Rest Timer Panel */}
      <div
        className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
          activeDraft.restActive
            ? 'bg-[#14170E] border-[#A3FF12]/50'
            : 'bg-[#111114] border-zinc-800/90'
        }`}
      >
        <div className="flex items-center gap-3">
          <Timer className={`w-5 h-5 ${activeDraft.restActive ? 'text-[#A3FF12]' : 'text-zinc-500'}`} />
          <div>
            <p className="text-xs text-zinc-400">{tr(language, 'จับเวลาพักระหว่างเซต', 'Rest Countdown Timer')}</p>
            <p
              className={`font-mono text-2xl font-semibold tabular-nums leading-tight ${
                activeDraft.restActive ? 'text-[#A3FF12]' : 'text-zinc-200'
              }`}
            >
              {formatDuration(activeDraft.restRemainingSeconds)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[45, 60, 90, 120].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() =>
                updateActiveDraft((prev) => ({
                  ...prev,
                  restRemainingSeconds: sec,
                  restDurationDefault: sec,
                  restActive: true,
                }))
              }
              className="px-3 py-2 rounded-lg text-xs font-mono bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-[#A3FF12]/60 cursor-pointer"
            >
              {sec}s
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              updateActiveDraft((prev) => ({
                ...prev,
                restRemainingSeconds: prev.restRemainingSeconds + 15,
                restActive: true,
              }))
            }
            className="px-3 py-2 rounded-lg text-xs bg-zinc-800 text-zinc-100 hover:bg-zinc-700 cursor-pointer"
          >
            +15s
          </button>
          <button
            type="button"
            onClick={() =>
              updateActiveDraft((prev) => ({
                ...prev,
                restRemainingSeconds: 0,
                restActive: false,
              }))
            }
            className="px-3 py-2 rounded-lg text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{tr(language, 'ข้ามพัก', 'Skip')}</span>
          </button>
        </div>
      </div>

      {/* Exercise Cards */}
      <div className="space-y-4">
        {activeDraft.exercises.map((ex, exIdx) => (
          <div
            key={`${ex.exerciseId}_${exIdx}`}
            className={`rounded-xl border p-5 space-y-4 ${
              ex.skipped
                ? 'bg-[#0C0C0F] border-zinc-800/60 opacity-60'
                : 'bg-[#111114] border-zinc-800/90'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-zinc-500">
                  {tr(language, 'ท่าที่', 'Exercise')} {exIdx + 1} · {ex.category} · {tr(language, 'เป้า', 'Target')} {ex.targetReps}
                </p>
                <h2 className="text-lg font-semibold text-zinc-100 mt-0.5">{ex.exerciseName}</h2>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => skipExercise(exIdx)}>
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>{ex.skipped ? tr(language, 'เลิกข้าม', 'Unskip') : tr(language, 'ข้ามท่านี้', 'Skip')}</span>
                </Button>
                <Button variant="secondary" size="sm" onClick={() => addExtraSet(exIdx)}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>{tr(language, 'เพิ่มเซต', 'Add Set')}</span>
                </Button>
              </div>
            </div>

            {!ex.skipped && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-800 text-xs text-zinc-500">
                      <th className="py-2 text-left font-medium w-14">{tr(language, 'เซต', 'Set')}</th>
                      <th className="py-2 text-left font-medium">{tr(language, 'น้ำหนัก (KG)', 'Weight (KG)')}</th>
                      <th className="py-2 text-left font-medium">{tr(language, 'จำนวนครั้ง', 'Reps')}</th>
                      <th className="py-2 text-right font-medium">{tr(language, 'บันทึก', 'Complete')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {ex.sets.map((s) => (
                      <tr key={s.id} className={s.completed ? 'bg-[#14170E]/60' : ''}>
                        <td className="py-2.5 font-mono text-sm text-zinc-300 tabular-nums">{s.setNumber}</td>
                        <td className="py-2.5 pr-3">
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            value={s.weightKg}
                            onChange={(e) => updateSetValue(exIdx, s.id, 'weightKg', Number(e.target.value))}
                            className="w-24 rounded-lg bg-[#0B0B0E] border border-zinc-800 focus:border-[#A3FF12] px-3 py-2 font-mono text-sm tabular-nums text-zinc-100 min-h-[40px]"
                          />
                        </td>
                        <td className="py-2.5 pr-3">
                          <input
                            type="number"
                            min={0}
                            value={s.reps}
                            onChange={(e) => updateSetValue(exIdx, s.id, 'reps', Number(e.target.value))}
                            className="w-24 rounded-lg bg-[#0B0B0E] border border-zinc-800 focus:border-[#A3FF12] px-3 py-2 font-mono text-sm tabular-nums text-zinc-100 min-h-[40px]"
                          />
                        </td>
                        <td className="py-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleSetComplete(exIdx, s.id)}
                              className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                                s.completed
                                  ? 'bg-[#A3FF12] text-[#09090B]'
                                  : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                              }`}
                            >
                              <Check className="w-4 h-4" />
                              <span>
                                {s.completed
                                  ? tr(language, 'เสร็จแล้ว', 'Done')
                                  : tr(language, 'Complete Set', 'Complete Set')}
                              </span>
                            </button>
                            {ex.sets.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeSet(exIdx, s.id)}
                                className="p-2 rounded-lg text-zinc-500 hover:text-red-400 cursor-pointer"
                                aria-label="Remove set"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button
          variant="secondary"
          onClick={() => {
            setPickExId(db?.exercises[0]?.id ?? '');
            setAddExOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          <span>{tr(language, 'เพิ่มท่าออกกำลังกายระหว่างฝึก', 'Add Exercise')}</span>
        </Button>
      </div>

      <TextAreaField
        label={tr(language, 'บันทึกเพิ่มเติมหลังฝึก (ไม่บังคับ)', 'Session Notes (Optional)')}
        rows={2}
        value={finishNotes}
        onChange={(e) => setFinishNotes(e.target.value)}
        placeholder={tr(language, 'เช่น วันนี้แรงดี เพิ่มน้ำหนักท่า Squat ได้ +2.5 kg', 'e.g. Felt strong on squats, +2.5 kg PR')}
      />

      <Modal
        open={addExOpen}
        title={tr(language, 'เพิ่มท่าเข้าเซสชัน', 'Add Exercise to Session')}
        onClose={() => setAddExOpen(false)}
      >
        <div className="space-y-4">
          <SelectField
            label={tr(language, 'เลือกท่าออกกำลังกาย', 'Exercise')}
            value={pickExId}
            onChange={(e) => setPickExId(e.target.value)}
          >
            {(db?.exercises ?? []).map((ex) => (
              <option key={ex.id} value={ex.id}>
                {language === 'th' ? ex.nameTh : ex.nameEn} ({ex.category})
              </option>
            ))}
          </SelectField>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAddExOpen(false)}>
              {tr(language, 'ยกเลิก', 'Cancel')}
            </Button>
            <Button onClick={addExerciseToSession}>{tr(language, 'เพิ่มท่า', 'Add')}</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={cancelConfirmOpen}
        title={tr(language, 'ยืนยันการยกเลิกเซสชัน', 'Cancel Session')}
        message={tr(
          language,
          'ข้อมูลเซสชันที่ยังไม่ได้กดบันทึกจะถูกลบออก ต้องการยกเลิกใช่หรือไม่?',
          'Unsaved sets in this active session will be discarded. Continue?'
        )}
        confirmLabel={tr(language, 'ยกเลิกเซสชัน', 'Cancel Session')}
        cancelLabel={tr(language, 'กลับไปฝึกต่อ', 'Keep Training')}
        onConfirm={() => {
          setCancelConfirmOpen(false);
          cancelActiveWorkout();
        }}
        onCancel={() => setCancelConfirmOpen(false)}
      />
    </div>
  );
}
