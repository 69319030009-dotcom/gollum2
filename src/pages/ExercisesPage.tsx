import React, { useMemo, useState } from 'react';
import { Edit2, Plus, Search, Trash2, AlertTriangle } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { DIFFICULTY_LABELS, tr } from '../data/i18n';
import { getCategoryImage, isSafeImageUrl } from '../lib/media';
import { canManageExercises } from '../services/storageService';
import { DifficultyLevel, Exercise, MuscleCategory } from '../types';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  InputField,
  Modal,
  SectionHeader,
  SelectField,
  SmartImage,
  TextAreaField,
} from '../components/ui/Common';

const EMPTY_FORM = {
  nameEn: '',
  nameTh: '',
  category: 'Chest' as MuscleCategory,
  primaryMuscle: '',
  secondaryMusclesText: '',
  equipment: 'Barbell',
  difficulty: 'beginner' as DifficultyLevel,
  recommendedSets: 3,
  recommendedReps: '8-12',
  instructionsTh: '',
  instructionsEn: '',
  precautionsTh: '',
  precautionsEn: '',
  imageUrl: '',
};

export function ExercisesPage() {
  const { db, currentUser, language, addExercise, updateExercise, deleteExercise } = useApp();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('ALL');
  const [selected, setSelected] = useState<Exercise | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<Exercise | null>(null);

  const canManage = currentUser ? canManageExercises(currentUser.role) : false;
  const exercises = db?.exercises ?? [];
  const categories = db?.categories ?? [];

  const equipments = useMemo(() => {
    const set = new Set(exercises.map((e) => e.equipment));
    return Array.from(set).sort();
  }, [exercises]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (categoryFilter !== 'ALL' && ex.category !== categoryFilter) return false;
      if (equipmentFilter !== 'ALL' && ex.equipment !== equipmentFilter) return false;
      if (difficultyFilter !== 'ALL' && ex.difficulty !== difficultyFilter) return false;
      if (q) {
        const hay = `${ex.nameEn} ${ex.nameTh} ${ex.primaryMuscle} ${ex.equipment} ${ex.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [exercises, search, categoryFilter, equipmentFilter, difficultyFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, category: (categories[0] ?? 'Chest') as MuscleCategory });
    setFormOpen(true);
  };

  const openEdit = (ex: Exercise) => {
    setEditingId(ex.id);
    setForm({
      nameEn: ex.nameEn,
      nameTh: ex.nameTh,
      category: ex.category,
      primaryMuscle: ex.primaryMuscle,
      secondaryMusclesText: ex.secondaryMuscles.join(', '),
      equipment: ex.equipment,
      difficulty: ex.difficulty,
      recommendedSets: ex.recommendedSets,
      recommendedReps: ex.recommendedReps,
      instructionsTh: ex.instructionsTh,
      instructionsEn: ex.instructionsEn,
      precautionsTh: ex.precautionsTh,
      precautionsEn: ex.precautionsEn,
      imageUrl: ex.imageUrl ?? '',
    });
    setSelected(null);
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nameEn.trim() || !form.nameTh.trim()) return;
    const safeImage = isSafeImageUrl(form.imageUrl)
      ? form.imageUrl.trim()
      : getCategoryImage(form.category);

    const payload = {
      nameEn: form.nameEn,
      nameTh: form.nameTh,
      category: form.category,
      primaryMuscle: form.primaryMuscle || form.category,
      secondaryMuscles: form.secondaryMusclesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      equipment: form.equipment,
      difficulty: form.difficulty,
      recommendedSets: Number(form.recommendedSets) || 3,
      recommendedReps: form.recommendedReps || '8-12',
      instructionsTh: form.instructionsTh || form.instructionsEn,
      instructionsEn: form.instructionsEn || form.instructionsTh,
      precautionsTh: form.precautionsTh,
      precautionsEn: form.precautionsEn,
      imageUrl: safeImage,
    };

    if (editingId) {
      updateExercise(editingId, payload);
    } else {
      addExercise(payload);
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={tr(language, 'คลังท่าออกกำลังกาย', 'Exercise Library')}
        subtitle={tr(
          language,
          'ค้นหาและกรองท่าฝึกตามกลุ่มกล้ามเนื้อ อุปกรณ์ และระดับความยาก พร้อมคำแนะนำและข้อควรระวัง',
          'Browse and filter exercises by muscle group, equipment, and difficulty with form guides and precautions.'
        )}
        action={
          canManage ? (
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4" />
              <span>{tr(language, 'เพิ่มท่าออกกำลังกาย', 'Add Exercise')}</span>
            </Button>
          ) : undefined
        }
      />

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCategoryFilter('ALL')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            categoryFilter === 'ALL'
              ? 'bg-[#A3FF12] text-[#09090B] font-semibold'
              : 'bg-[#111114] border border-zinc-800 text-zinc-400 hover:text-zinc-100'
          }`}
        >
          {tr(language, 'ทั้งหมด', 'All')} ({exercises.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              categoryFilter === cat
                ? 'bg-[#A3FF12] text-[#09090B] font-semibold'
                : 'bg-[#111114] border border-zinc-800 text-zinc-400 hover:text-zinc-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Search & Secondary Filters */}
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr(language, 'ค้นหาชื่อท่า หรือกล้ามเนื้อ...', 'Search exercise or muscle...')}
            className="w-full rounded-lg bg-[#111114] border border-zinc-800 focus:border-[#A3FF12] pl-10 pr-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 min-h-[42px]"
          />
        </div>
        <select
          value={equipmentFilter}
          onChange={(e) => setEquipmentFilter(e.target.value)}
          aria-label="Filter by equipment"
          className="rounded-lg bg-[#111114] border border-zinc-800 focus:border-[#A3FF12] px-3.5 py-2.5 text-sm text-zinc-100 min-h-[42px]"
        >
          <option value="ALL">{tr(language, 'อุปกรณ์ทั้งหมด', 'All Equipment')}</option>
          {equipments.map((eq) => (
            <option key={eq} value={eq}>
              {eq}
            </option>
          ))}
        </select>
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          aria-label="Filter by difficulty"
          className="rounded-lg bg-[#111114] border border-zinc-800 focus:border-[#A3FF12] px-3.5 py-2.5 text-sm text-zinc-100 min-h-[42px]"
        >
          <option value="ALL">{tr(language, 'ทุกระดับความยาก', 'All Difficulties')}</option>
          <option value="beginner">{DIFFICULTY_LABELS.beginner[language]}</option>
          <option value="intermediate">{DIFFICULTY_LABELS.intermediate[language]}</option>
          <option value="advanced">{DIFFICULTY_LABELS.advanced[language]}</option>
        </select>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          title={tr(language, 'ไม่พบท่าออกกำลังกาย', 'No exercises found')}
          description={tr(
            language,
            'ลองเปลี่ยนคำค้นหาหรือล้างตัวกรองเพื่อดูท่าทั้งหมด',
            'Try adjusting your search or clearing the active filters.'
          )}
          actionLabel={tr(language, 'ล้างตัวกรอง', 'Clear Filters')}
          onAction={() => {
            setSearch('');
            setCategoryFilter('ALL');
            setEquipmentFilter('ALL');
            setDifficultyFilter('ALL');
          }}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((ex) => (
            <article
              key={ex.id}
              onClick={() => setSelected(ex)}
              className="group rounded-xl border border-zinc-800/90 bg-[#111114] overflow-hidden hover:border-zinc-600 transition-colors cursor-pointer flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-900 relative">
                <SmartImage
                  src={ex.imageUrl || getCategoryImage(ex.category)}
                  alt={language === 'th' ? ex.nameTh : ex.nameEn}
                  fallbackTitle={ex.nameEn}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111114] via-transparent to-transparent opacity-80" />
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-xs text-zinc-400">
                    {ex.category} · {ex.equipment} · {DIFFICULTY_LABELS[ex.difficulty][language]}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-zinc-100 group-hover:text-[#A3FF12] transition-colors">
                    {language === 'th' ? ex.nameTh : ex.nameEn}
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {language === 'th' ? ex.nameEn : ex.nameTh}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-zinc-800/70 text-xs">
                  <span className="text-zinc-400 truncate pr-2">{ex.primaryMuscle}</span>
                  <span className="font-mono text-[#A3FF12] tabular-nums whitespace-nowrap">
                    {ex.recommendedSets} × {ex.recommendedReps}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        open={Boolean(selected)}
        title={selected ? (language === 'th' ? selected.nameTh : selected.nameEn) : ''}
        onClose={() => setSelected(null)}
        maxWidth="max-w-2xl"
      >
        {selected && (
          <div className="space-y-5">
            <div className="aspect-[16/9] rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800">
              <SmartImage
                src={selected.imageUrl || getCategoryImage(selected.category)}
                alt={selected.nameEn}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span className="text-zinc-100 font-medium">{selected.category}</span>
              <span>·</span>
              <span>{selected.equipment}</span>
              <span>·</span>
              <span>{DIFFICULTY_LABELS[selected.difficulty][language]}</span>
              <span>·</span>
              <span className="font-mono text-[#A3FF12] tabular-nums">
                {selected.recommendedSets} {tr(language, 'เซต', 'sets')} × {selected.recommendedReps}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-800">
              <div>
                <p className="text-xs text-zinc-500">{tr(language, 'กล้ามเนื้อหลัก', 'Primary Muscle')}</p>
                <p className="text-sm font-medium text-zinc-100 mt-1">{selected.primaryMuscle}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">{tr(language, 'กล้ามเนื้อรอง', 'Secondary Muscles')}</p>
                <p className="text-sm text-zinc-300 mt-1">
                  {selected.secondaryMuscles.length > 0 ? selected.secondaryMuscles.join(', ') : '-'}
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-zinc-800">
              <h4 className="text-sm font-semibold text-zinc-100">
                {tr(language, 'วิธีการฝึกที่ถูกต้อง', 'Instructions')}
              </h4>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {language === 'th' ? selected.instructionsTh : selected.instructionsEn}
              </p>
            </div>

            {(selected.precautionsTh || selected.precautionsEn) && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-amber-300">
                    {tr(language, 'ข้อควรระวังในการฝึก', 'Safety Precautions')}
                  </p>
                  <p className="text-xs text-amber-100/80 mt-1 leading-relaxed">
                    {language === 'th' ? selected.precautionsTh : selected.precautionsEn}
                  </p>
                </div>
              </div>
            )}

            {canManage && (
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-800">
                <Button variant="secondary" size="sm" onClick={() => openEdit(selected)}>
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>{tr(language, 'แก้ไข', 'Edit')}</span>
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setDeleteTarget(selected);
                    setSelected(null);
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{tr(language, 'ลบ', 'Delete')}</span>
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Admin/Trainer Add & Edit Modal */}
      <Modal
        open={formOpen}
        title={
          editingId
            ? tr(language, 'แก้ไขท่าออกกำลังกาย', 'Edit Exercise')
            : tr(language, 'เพิ่มท่าออกกำลังกายใหม่', 'New Exercise')
        }
        onClose={() => setFormOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <InputField
              label={tr(language, 'ชื่อท่า (ไทย)', 'Name (Thai)')}
              value={form.nameTh}
              onChange={(e) => setForm({ ...form, nameTh: e.target.value })}
              required
            />
            <InputField
              label={tr(language, 'ชื่อท่า (อังกฤษ)', 'Name (English)')}
              value={form.nameEn}
              onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
              required
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <SelectField
              label={tr(language, 'หมวดหมู่', 'Category')}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as MuscleCategory })}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </SelectField>
            <InputField
              label={tr(language, 'อุปกรณ์', 'Equipment')}
              value={form.equipment}
              onChange={(e) => setForm({ ...form, equipment: e.target.value })}
              required
            />
            <SelectField
              label={tr(language, 'ระดับความยาก', 'Difficulty')}
              value={form.difficulty}
              onChange={(e) => setForm({ ...form, difficulty: e.target.value as DifficultyLevel })}
            >
              <option value="beginner">{DIFFICULTY_LABELS.beginner[language]}</option>
              <option value="intermediate">{DIFFICULTY_LABELS.intermediate[language]}</option>
              <option value="advanced">{DIFFICULTY_LABELS.advanced[language]}</option>
            </SelectField>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <InputField
              label={tr(language, 'กล้ามเนื้อหลัก', 'Primary Muscle')}
              value={form.primaryMuscle}
              onChange={(e) => setForm({ ...form, primaryMuscle: e.target.value })}
              required
            />
            <InputField
              label={tr(language, 'กล้ามเนื้อรอง (คั่นด้วยจุลภาค)', 'Secondary Muscles (comma separated)')}
              value={form.secondaryMusclesText}
              onChange={(e) => setForm({ ...form, secondaryMusclesText: e.target.value })}
              placeholder="Triceps, Anterior Deltoid"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <InputField
              label={tr(language, 'เซตแนะนำ', 'Recommended Sets')}
              type="number"
              min={1}
              max={20}
              value={form.recommendedSets}
              onChange={(e) => setForm({ ...form, recommendedSets: Number(e.target.value) })}
            />
            <InputField
              label={tr(language, 'ครั้งแนะนำ', 'Recommended Reps')}
              value={form.recommendedReps}
              onChange={(e) => setForm({ ...form, recommendedReps: e.target.value })}
              placeholder="8-12"
            />
            <InputField
              label={tr(language, 'ลิงก์รูปภาพ (ไม่บังคับ)', 'Image URL (optional)')}
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              placeholder="https://..."
            />
          </div>

          <TextAreaField
            label={tr(language, 'วิธีฝึก (ไทย)', 'Instructions (Thai)')}
            rows={3}
            value={form.instructionsTh}
            onChange={(e) => setForm({ ...form, instructionsTh: e.target.value })}
            required
          />
          <TextAreaField
            label={tr(language, 'ข้อควรระวัง (ไทย)', 'Precautions (Thai)')}
            rows={2}
            value={form.precautionsTh}
            onChange={(e) => setForm({ ...form, precautionsTh: e.target.value })}
          />

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
              {tr(language, 'ยกเลิก', 'Cancel')}
            </Button>
            <Button type="submit">{tr(language, 'บันทึกท่าฝึก', 'Save Exercise')}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={tr(language, 'ยืนยันการลบท่าฝึก', 'Delete Exercise')}
        message={tr(
          language,
          `ต้องการลบ "${deleteTarget?.nameTh ?? ''}" ออกจากคลังท่าฝึกหรือไม่?`,
          `Are you sure you want to delete "${deleteTarget?.nameEn ?? ''}"?`
        )}
        confirmLabel={tr(language, 'ลบท่าฝึก', 'Delete')}
        cancelLabel={tr(language, 'ยกเลิก', 'Cancel')}
        onConfirm={() => {
          if (deleteTarget) deleteExercise(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
