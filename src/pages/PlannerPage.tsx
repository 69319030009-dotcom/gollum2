import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit2,
  Play,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { DAY_NAMES, DAY_SHORT, DIFFICULTY_LABELS, GOAL_LABELS, tr } from '../data/i18n';
import { createId } from '../lib/utils';
import {
  DifficultyLevel,
  FitnessGoalType,
  WorkoutDay,
  WorkoutProgram,
} from '../types';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  InputField,
  Modal,
  SectionHeader,
  SelectField,
  TextAreaField,
} from '../components/ui/Common';

function buildEmptyDays(): WorkoutDay[] {
  return Array.from({ length: 7 }, (_, i) => ({
    id: createId('day'),
    dayOfWeek: i,
    title: i === 6 ? 'Rest & Recovery' : `Day ${i + 1}`,
    isRestDay: i === 2 || i === 5 || i === 6,
    exercises: [],
  }));
}

export function PlannerPage() {
  const {
    db,
    currentUser,
    language,
    visiblePrograms,
    saveProgram,
    deleteProgram,
    duplicateProgram,
    toggleFavoriteProgram,
    startWorkoutSession,
  } = useApp();
  const navigate = useNavigate();

  const [selectedProgramId, setSelectedProgramId] = useState<string>(visiblePrograms[0]?.id ?? '');
  const [activeDayIdx, setActiveDayIdx] = useState<number>(0);
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [programModalOpen, setProgramModalOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState<WorkoutProgram | null>(null);
  const [progForm, setProgForm] = useState({
    name: '',
    description: '',
    goal: 'build_muscle' as FitnessGoalType,
    difficulty: 'intermediate' as DifficultyLevel,
  });

  const [addExModalOpen, setAddExModalOpen] = useState(false);
  const [exPickId, setExPickId] = useState('');
  const [exSets, setExSets] = useState(3);
  const [exReps, setExReps] = useState('10');
  const [exWeight, setExWeight] = useState(20);
  const [exRest, setExRest] = useState(60);

  const [deleteTarget, setDeleteTarget] = useState<WorkoutProgram | null>(null);

  const exercises = db?.exercises ?? [];

  const filteredPrograms = useMemo(
    () => (onlyFavorites ? visiblePrograms.filter((p) => p.isFavorite) : visiblePrograms),
    [visiblePrograms, onlyFavorites]
  );

  const selectedProgram =
    visiblePrograms.find((p) => p.id === selectedProgramId) ?? filteredPrograms[0] ?? null;

  const activeDay = selectedProgram?.days.find((d) => d.dayOfWeek === activeDayIdx) ?? null;

  const canEditSelected = Boolean(
    selectedProgram &&
      currentUser &&
      (currentUser.role === 'admin' || selectedProgram.userId === currentUser.id)
  );

  const openNewProgram = () => {
    setEditingProgram(null);
    setProgForm({
      name: '',
      description: '',
      goal: 'build_muscle',
      difficulty: 'beginner',
    });
    setProgramModalOpen(true);
  };

  const openEditProgram = (p: WorkoutProgram) => {
    setEditingProgram(p);
    setProgForm({
      name: p.name,
      description: p.description,
      goal: p.goal,
      difficulty: p.difficulty,
    });
    setProgramModalOpen(true);
  };

  const handleSaveProgramMeta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!progForm.name.trim()) return;
    const now = new Date().toISOString();
    if (editingProgram) {
      saveProgram({
        ...editingProgram,
        name: progForm.name.trim(),
        description: progForm.description.trim(),
        goal: progForm.goal,
        difficulty: progForm.difficulty,
        updatedAt: now,
      });
    } else {
      const created: WorkoutProgram = {
        id: createId('prog'),
        userId: currentUser?.id,
        name: progForm.name.trim(),
        description: progForm.description.trim(),
        goal: progForm.goal,
        difficulty: progForm.difficulty,
        isTemplate: false,
        isFavorite: false,
        days: buildEmptyDays(),
        createdAt: now,
        updatedAt: now,
      };
      saveProgram(created);
      setSelectedProgramId(created.id);
    }
    setProgramModalOpen(false);
  };

  // Ensure editing a template duplicates it or saves directly for Admin
  const mutateDay = (dayIdx: number, updater: (day: WorkoutDay) => WorkoutDay) => {
    if (!selectedProgram) return;
    const nextProgram: WorkoutProgram = {
      ...selectedProgram,
      days: selectedProgram.days.map((d) => (d.dayOfWeek === dayIdx ? updater(d) : d)),
    };
    saveProgram(nextProgram);
  };

  const handleAddExerciseToDay = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = exPickId || exercises[0]?.id;
    if (!targetId || !selectedProgram) return;
    mutateDay(activeDayIdx, (d) => ({
      ...d,
      isRestDay: false,
      exercises: [
        ...d.exercises,
        {
          id: createId('we'),
          exerciseId: targetId,
          sortOrder: d.exercises.length,
          targetSets: Math.max(1, Number(exSets) || 3),
          targetReps: exReps.trim() || '10',
          targetWeightKg: Math.max(0, Number(exWeight) || 0),
          restSeconds: Math.max(0, Number(exRest) || 60),
          notes: '',
        },
      ],
    }));
    setAddExModalOpen(false);
  };

  const moveExercise = (index: number, delta: -1 | 1) => {
    if (!activeDay) return;
    const next = [...activeDay.exercises];
    const swap = index + delta;
    if (swap < 0 || swap >= next.length) return;
    [next[index], next[swap]] = [next[swap], next[index]];
    mutateDay(activeDayIdx, (d) => ({
      ...d,
      exercises: next.map((item, i) => ({ ...item, sortOrder: i })),
    }));
  };

  const removeExercise = (itemId: string) => {
    mutateDay(activeDayIdx, (d) => ({
      ...d,
      exercises: d.exercises.filter((x) => x.id !== itemId),
    }));
  };

  const updateExerciseField = (
    itemId: string,
    field: 'targetSets' | 'targetReps' | 'targetWeightKg' | 'restSeconds',
    value: string | number
  ) => {
    mutateDay(activeDayIdx, (d) => ({
      ...d,
      exercises: d.exercises.map((item) =>
        item.id === itemId ? { ...item, [field]: value } : item
      ),
    }));
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={tr(language, 'วางแผนโปรแกรมฝึก', 'Workout Planner')}
        subtitle={tr(
          language,
          'สร้าง แก้ไข คัดลอก และจัดลำดับท่าฝึกประจำสัปดาห์จันทร์ถึงอาทิตย์ พร้อมเริ่มฝึกจริงได้ทันที',
          'Create, edit, duplicate, and organize 7-day routines with custom sets, reps, weight, and rest times.'
        )}
        action={
          <>
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`px-3.5 py-2.5 rounded-lg text-xs font-medium border transition-colors min-h-[42px] inline-flex items-center gap-1.5 cursor-pointer ${
                onlyFavorites
                  ? 'bg-zinc-800 border-[#A3FF12]/60 text-[#A3FF12]'
                  : 'bg-[#111114] border-zinc-800 text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
              <span>{tr(language, 'รายการโปรด', 'Favorites')}</span>
            </button>
            <Button onClick={openNewProgram}>
              <Plus className="w-4 h-4" />
              <span>{tr(language, 'สร้างโปรแกรมใหม่', 'New Program')}</span>
            </Button>
          </>
        }
      />

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Program List */}
        <div className="lg:col-span-4 space-y-2.5">
          {filteredPrograms.length === 0 ? (
            <EmptyState
              title={tr(language, 'ไม่มีโปรแกรมที่ตรงเงื่อนไข', 'No matching programs')}
              description={tr(language, 'สร้างโปรแกรมใหม่หรือแสดงโปรแกรมทั้งหมด', 'Create a new program or show all templates.')}
              actionLabel={tr(language, 'แสดงทั้งหมด', 'Show All')}
              onAction={() => setOnlyFavorites(false)}
            />
          ) : (
            filteredPrograms.map((p) => {
              const isSelected = selectedProgram?.id === p.id;
              const trainingDays = p.days.filter((d) => !d.isRestDay && d.exercises.length > 0).length;
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedProgramId(p.id)}
                  className={`rounded-xl border p-4 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#14170E] border-[#A3FF12]/60'
                      : 'bg-[#111114] border-zinc-800/90 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-zinc-100 truncate">{p.name}</h3>
                      <p className="text-xs text-zinc-400 mt-1">
                        {GOAL_LABELS[p.goal][language]} · {DIFFICULTY_LABELS[p.difficulty][language]} · {trainingDays}{' '}
                        {tr(language, 'วัน/สัปดาห์', 'd/wk')}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Favorite program"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavoriteProgram(p.id);
                      }}
                      className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                        p.isFavorite ? 'text-[#A3FF12]' : 'text-zinc-600 hover:text-zinc-300'
                      }`}
                    >
                      <Star className={`w-4 h-4 ${p.isFavorite ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                  <p className="text-xs text-zinc-500 mt-2 line-clamp-2">{p.description}</p>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Program Schedule Editor */}
        <div className="lg:col-span-8">
          {!selectedProgram ? (
            <EmptyState
              title={tr(language, 'เลือกโปรแกรมเพื่อดูรายละเอียด', 'Select a program')}
              description={tr(language, 'เลือกโปรแกรมทางซ้ายหรือสร้างโปรแกรมใหม่', 'Choose a program on the left or create a custom plan.')}
            />
          ) : (
            <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5 space-y-5">
              {/* Header & Actions */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-zinc-800">
                <div className="min-w-0">
                  <p className="text-xs text-zinc-400">
                    {GOAL_LABELS[selectedProgram.goal][language]} · {DIFFICULTY_LABELS[selectedProgram.difficulty][language]}
                    {selectedProgram.isTemplate && ` · ${tr(language, 'โปรแกรมตัวอย่าง', 'Template')}`}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-50 mt-1">
                    {selectedProgram.name}
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1.5 max-w-2xl">{selectedProgram.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const copy = duplicateProgram(selectedProgram.id);
                      if (copy) setSelectedProgramId(copy.id);
                    }}
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{tr(language, 'คัดลอก', 'Duplicate')}</span>
                  </Button>
                  {canEditSelected && (
                    <>
                      <Button variant="secondary" size="sm" onClick={() => openEditProgram(selectedProgram)}>
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>{tr(language, 'แก้ไข', 'Edit')}</span>
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => setDeleteTarget(selectedProgram)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {/* Mon - Sun Day Selector */}
              <div className="grid grid-cols-7 gap-1.5">
                {selectedProgram.days.map((d) => {
                  const isActive = d.dayOfWeek === activeDayIdx;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setActiveDayIdx(d.dayOfWeek)}
                      className={`py-2.5 px-1 rounded-lg text-center transition-colors cursor-pointer border ${
                        isActive
                          ? 'bg-[#A3FF12] text-[#09090B] border-[#A3FF12] font-semibold'
                          : 'bg-[#0B0B0E] text-zinc-400 border-zinc-800 hover:border-zinc-700 hover:text-zinc-200'
                      }`}
                    >
                      <p className="text-xs">{DAY_SHORT[language][d.dayOfWeek]}</p>
                      <p className={`text-[10px] mt-0.5 tabular-nums ${isActive ? 'text-[#09090B]/80' : 'text-zinc-500'}`}>
                        {d.isRestDay ? tr(language, 'พัก', 'Rest') : `${d.exercises.length}`}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Active Day Body */}
              {activeDay && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-zinc-100">
                        {DAY_NAMES[language][activeDay.dayOfWeek]} — {activeDay.title}
                      </h3>
                      {!canEditSelected && (
                        <p className="text-xs text-amber-400/80 mt-0.5">
                          {tr(
                            language,
                            'กดคัดลอกโปรแกรมเพื่อปรับแต่งเป็นตารางส่วนตัวของคุณ',
                            'Duplicate this template to customize it for your own schedule.'
                          )}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {canEditSelected && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              mutateDay(activeDayIdx, (d) => ({ ...d, isRestDay: !d.isRestDay }))
                            }
                            className="px-3 py-2 text-xs rounded-lg border border-zinc-800 text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                          >
                            {activeDay.isRestDay
                              ? tr(language, 'เปลี่ยนเป็นวันฝึก', 'Mark Training Day')
                              : tr(language, 'เปลี่ยนเป็นวันพัก', 'Mark Rest Day')}
                          </button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setExPickId(exercises[0]?.id ?? '');
                              setAddExModalOpen(true);
                            }}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{tr(language, 'เพิ่มท่า', 'Add Exercise')}</span>
                          </Button>
                        </>
                      )}
                      {!activeDay.isRestDay && activeDay.exercises.length > 0 && (
                        <Button
                          size="sm"
                          onClick={() => {
                            startWorkoutSession(selectedProgram, activeDay);
                            navigate('/session');
                          }}
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{tr(language, 'เริ่มฝึกวันนี้', 'Start Day')}</span>
                        </Button>
                      )}
                    </div>
                  </div>

                  {canEditSelected && !activeDay.isRestDay && (
                    <InputField
                      label={tr(language, 'ชื่อวันฝึก', 'Day Title')}
                      value={activeDay.title}
                      onChange={(e) =>
                        mutateDay(activeDayIdx, (d) => ({ ...d, title: e.target.value }))
                      }
                    />
                  )}

                  {activeDay.isRestDay ? (
                    <div className="rounded-lg border border-zinc-800 bg-[#0B0B0E] py-10 text-center text-sm text-zinc-400">
                      {tr(
                        language,
                        'วันพักฟื้นกล้ามเนื้อ — แนะนำการยืดเหยียด เดินเบาๆ และดื่มน้ำให้เพียงพอ',
                        'Rest & Recovery day — prioritize sleep, hydration, and light mobility.'
                      )}
                    </div>
                  ) : activeDay.exercises.length === 0 ? (
                    <div className="rounded-lg border border-zinc-800 bg-[#0B0B0E] py-10 text-center text-sm text-zinc-500">
                      {tr(language, 'ยังไม่มีท่าออกกำลังกายในวันนี้', 'No exercises scheduled for this day.')}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-zinc-800 text-xs text-zinc-500">
                            <th className="py-2 text-left font-medium">#</th>
                            <th className="py-2 text-left font-medium">{tr(language, 'ท่าฝึก', 'Exercise')}</th>
                            <th className="py-2 text-right font-medium">{tr(language, 'เซต', 'Sets')}</th>
                            <th className="py-2 text-right font-medium">{tr(language, 'ครั้ง', 'Reps')}</th>
                            <th className="py-2 text-right font-medium">KG</th>
                            <th className="py-2 text-right font-medium">{tr(language, 'พัก (วิ)', 'Rest (s)')}</th>
                            {canEditSelected && <th className="py-2 text-right font-medium">{tr(language, 'จัดการ', 'Order')}</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/70">
                          {activeDay.exercises.map((item, idx) => {
                            const ex = exercises.find((e) => e.id === item.exerciseId);
                            return (
                              <tr key={item.id} className="hover:bg-zinc-900/50">
                                <td className="py-3 pr-2 font-mono text-xs text-zinc-500 tabular-nums">
                                  {idx + 1}
                                </td>
                                <td className="py-3 pr-3 min-w-[160px]">
                                  <p className="font-medium text-zinc-100">
                                    {ex ? (language === 'th' ? ex.nameTh : ex.nameEn) : item.exerciseId}
                                  </p>
                                  <p className="text-xs text-zinc-500">{ex?.category}</p>
                                </td>
                                <td className="py-3 text-right">
                                  {canEditSelected ? (
                                    <input
                                      type="number"
                                      min={1}
                                      max={20}
                                      value={item.targetSets}
                                      onChange={(e) =>
                                        updateExerciseField(item.id, 'targetSets', Math.max(1, Number(e.target.value)))
                                      }
                                      className="w-16 rounded bg-[#0B0B0E] border border-zinc-800 px-2 py-1 text-right font-mono text-xs tabular-nums"
                                    />
                                  ) : (
                                    <span className="font-mono text-xs tabular-nums text-zinc-200">{item.targetSets}</span>
                                  )}
                                </td>
                                <td className="py-3 text-right">
                                  {canEditSelected ? (
                                    <input
                                      type="text"
                                      value={item.targetReps}
                                      onChange={(e) => updateExerciseField(item.id, 'targetReps', e.target.value)}
                                      className="w-16 rounded bg-[#0B0B0E] border border-zinc-800 px-2 py-1 text-right font-mono text-xs tabular-nums"
                                    />
                                  ) : (
                                    <span className="font-mono text-xs tabular-nums text-zinc-200">{item.targetReps}</span>
                                  )}
                                </td>
                                <td className="py-3 text-right">
                                  {canEditSelected ? (
                                    <input
                                      type="number"
                                      step="0.5"
                                      min={0}
                                      value={item.targetWeightKg}
                                      onChange={(e) =>
                                        updateExerciseField(item.id, 'targetWeightKg', Math.max(0, Number(e.target.value)))
                                      }
                                      className="w-18 rounded bg-[#0B0B0E] border border-zinc-800 px-2 py-1 text-right font-mono text-xs tabular-nums"
                                    />
                                  ) : (
                                    <span className="font-mono text-xs tabular-nums text-zinc-200">{item.targetWeightKg}</span>
                                  )}
                                </td>
                                <td className="py-3 text-right">
                                  {canEditSelected ? (
                                    <input
                                      type="number"
                                      step="15"
                                      min={0}
                                      value={item.restSeconds}
                                      onChange={(e) =>
                                        updateExerciseField(item.id, 'restSeconds', Math.max(0, Number(e.target.value)))
                                      }
                                      className="w-16 rounded bg-[#0B0B0E] border border-zinc-800 px-2 py-1 text-right font-mono text-xs tabular-nums"
                                    />
                                  ) : (
                                    <span className="font-mono text-xs tabular-nums text-zinc-400">{item.restSeconds}s</span>
                                  )}
                                </td>
                                {canEditSelected && (
                                  <td className="py-3 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => moveExercise(idx, -1)}
                                        disabled={idx === 0}
                                        className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
                                        aria-label="Move up"
                                      >
                                        <ArrowUp className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => moveExercise(idx, 1)}
                                        disabled={idx === activeDay.exercises.length - 1}
                                        className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
                                        aria-label="Move down"
                                      >
                                        <ArrowDown className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removeExercise(item.id)}
                                        className="p-1.5 rounded text-zinc-500 hover:text-red-400 hover:bg-zinc-800 cursor-pointer"
                                        aria-label="Remove exercise"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Program Modal */}
      <Modal
        open={programModalOpen}
        title={
          editingProgram
            ? tr(language, 'แก้ไขโปรแกรมฝึก', 'Edit Program')
            : tr(language, 'สร้างโปรแกรมฝึกใหม่', 'Create Program')
        }
        onClose={() => setProgramModalOpen(false)}
      >
        <form onSubmit={handleSaveProgramMeta} className="space-y-4">
          <InputField
            label={tr(language, 'ชื่อโปรแกรม', 'Program Name')}
            value={progForm.name}
            onChange={(e) => setProgForm({ ...progForm, name: e.target.value })}
            placeholder="e.g. Hypertrophy 4-Day Split"
            required
          />
          <TextAreaField
            label={tr(language, 'รายละเอียด', 'Description')}
            rows={3}
            value={progForm.description}
            onChange={(e) => setProgForm({ ...progForm, description: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <SelectField
              label={tr(language, 'เป้าหมาย', 'Goal')}
              value={progForm.goal}
              onChange={(e) => setProgForm({ ...progForm, goal: e.target.value as FitnessGoalType })}
            >
              {Object.entries(GOAL_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v[language]}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={tr(language, 'ระดับความยาก', 'Difficulty')}
              value={progForm.difficulty}
              onChange={(e) => setProgForm({ ...progForm, difficulty: e.target.value as DifficultyLevel })}
            >
              {Object.entries(DIFFICULTY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v[language]}
                </option>
              ))}
            </SelectField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setProgramModalOpen(false)}>
              {tr(language, 'ยกเลิก', 'Cancel')}
            </Button>
            <Button type="submit">{tr(language, 'บันทึก', 'Save')}</Button>
          </div>
        </form>
      </Modal>

      {/* Add Exercise to Day Modal */}
      <Modal
        open={addExModalOpen}
        title={tr(language, 'เพิ่มท่าออกกำลังกายเข้าตาราง', 'Add Exercise to Day')}
        onClose={() => setAddExModalOpen(false)}
      >
        <form onSubmit={handleAddExerciseToDay} className="space-y-4">
          <SelectField
            label={tr(language, 'เลือกท่าฝึก', 'Select Exercise')}
            value={exPickId}
            onChange={(e) => setExPickId(e.target.value)}
          >
            {exercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {language === 'th' ? ex.nameTh : ex.nameEn} ({ex.category})
              </option>
            ))}
          </SelectField>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <InputField
              label={tr(language, 'เซต', 'Sets')}
              type="number"
              min={1}
              max={20}
              value={exSets}
              onChange={(e) => setExSets(Number(e.target.value))}
            />
            <InputField
              label={tr(language, 'ครั้ง', 'Reps')}
              value={exReps}
              onChange={(e) => setExReps(e.target.value)}
            />
            <InputField
              label="KG"
              type="number"
              step="0.5"
              min={0}
              value={exWeight}
              onChange={(e) => setExWeight(Number(e.target.value))}
            />
            <InputField
              label={tr(language, 'พัก (วิ)', 'Rest (s)')}
              type="number"
              step="15"
              min={0}
              value={exRest}
              onChange={(e) => setExRest(Number(e.target.value))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setAddExModalOpen(false)}>
              {tr(language, 'ยกเลิก', 'Cancel')}
            </Button>
            <Button type="submit">{tr(language, 'เพิ่มเข้าวันฝึก', 'Add to Day')}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={tr(language, 'ยืนยันการลบโปรแกรม', 'Delete Program')}
        message={tr(
          language,
          `ต้องการลบโปรแกรม "${deleteTarget?.name ?? ''}" หรือไม่?`,
          `Are you sure you want to delete "${deleteTarget?.name ?? ''}"?`
        )}
        confirmLabel={tr(language, 'ลบโปรแกรม', 'Delete')}
        cancelLabel={tr(language, 'ยกเลิก', 'Cancel')}
        onConfirm={() => {
          if (deleteTarget) {
            deleteProgram(deleteTarget.id);
            setSelectedProgramId('');
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
