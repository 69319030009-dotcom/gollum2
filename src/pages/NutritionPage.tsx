import React, { useMemo, useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Edit2, Plus, Settings, Trash2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { MEAL_LABELS, tr } from '../data/i18n';
import { todayIso } from '../lib/utils';
import { MealType, NutritionLog } from '../types';
import {
  Button,
  InputField,
  Modal,
  SectionHeader,
  SelectField,
} from '../components/ui/Common';

const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];
const MACRO_COLORS = ['#A3FF12', '#38BDF8', '#F59E0B'];

export function NutritionPage() {
  const {
    language,
    myNutritionLogs,
    myGoals,
    updateGoals,
    addNutritionLog,
    updateNutritionLog,
    deleteNutritionLog,
  } = useApp();

  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [modalOpen, setModalOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editing, setEditing] = useState<NutritionLog | null>(null);

  const [form, setForm] = useState({
    mealType: 'breakfast' as MealType,
    foodName: '',
    quantity: '1 จาน',
    calories: '',
    proteinG: '',
    carbsG: '',
    fatG: '',
  });

  const [goalForm, setGoalForm] = useState({
    dailyCaloriesTarget: String(myGoals.dailyCaloriesTarget),
    dailyProteinG: String(myGoals.dailyProteinG),
    dailyCarbsG: String(myGoals.dailyCarbsG),
    dailyFatG: String(myGoals.dailyFatG),
  });

  const dayLogs = useMemo(
    () => myNutritionLogs.filter((n) => n.logDate === selectedDate),
    [myNutritionLogs, selectedDate]
  );

  const totals = useMemo(() => {
    return dayLogs.reduce(
      (acc, item) => ({
        calories: acc.calories + item.calories,
        protein: acc.protein + item.proteinG,
        carbs: acc.carbs + item.carbsG,
        fat: acc.fat + item.fatG,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [dayLogs]);

  const macroChart = [
    { name: tr(language, 'โปรตีน (g)', 'Protein (g)'), value: Math.round(totals.protein) },
    { name: tr(language, 'คาร์บ (g)', 'Carbs (g)'), value: Math.round(totals.carbs) },
    { name: tr(language, 'ไขมัน (g)', 'Fat (g)'), value: Math.round(totals.fat) },
  ].filter((x) => x.value > 0);

  const openCreate = (meal: MealType = 'breakfast') => {
    setEditing(null);
    setForm({
      mealType: meal,
      foodName: '',
      quantity: '1 serving',
      calories: '',
      proteinG: '',
      carbsG: '',
      fatG: '',
    });
    setModalOpen(true);
  };

  const openEdit = (log: NutritionLog) => {
    setEditing(log);
    setForm({
      mealType: log.mealType,
      foodName: log.foodName,
      quantity: log.quantity,
      calories: String(log.calories),
      proteinG: String(log.proteinG),
      carbsG: String(log.carbsG),
      fatG: String(log.fatG),
    });
    setModalOpen(true);
  };

  const handleSaveFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.foodName.trim()) return;
    const payload = {
      logDate: selectedDate,
      mealType: form.mealType,
      foodName: form.foodName.trim(),
      quantity: form.quantity.trim() || '1 serving',
      calories: Math.max(0, Math.round(Number(form.calories) || 0)),
      proteinG: Math.max(0, Number(form.proteinG) || 0),
      carbsG: Math.max(0, Number(form.carbsG) || 0),
      fatG: Math.max(0, Number(form.fatG) || 0),
    };
    if (editing) {
      updateNutritionLog(editing.id, payload);
    } else {
      addNutritionLog(payload);
    }
    setModalOpen(false);
  };

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    updateGoals({
      dailyCaloriesTarget: Math.max(800, Math.round(Number(goalForm.dailyCaloriesTarget) || 2200)),
      dailyProteinG: Math.max(0, Math.round(Number(goalForm.dailyProteinG) || 150)),
      dailyCarbsG: Math.max(0, Math.round(Number(goalForm.dailyCarbsG) || 230)),
      dailyFatG: Math.max(0, Math.round(Number(goalForm.dailyFatG) || 65)),
    });
    setGoalModalOpen(false);
  };

  const calPct = Math.min(100, Math.round((totals.calories / Math.max(1, myGoals.dailyCaloriesTarget)) * 100));

  return (
    <div className="space-y-6">
      <SectionHeader
        title={tr(language, 'โภชนาการและแคลอรี', 'Nutrition & Calorie Tracker')}
        subtitle={tr(
          language,
          'บันทึกอาหารแยกมื้อเช้า กลางวัน เย็น และของว่าง พร้อมคำนวณสัดส่วนสารอาหารหลักประจำวัน',
          'Log daily meals across breakfast, lunch, dinner, and snacks with macro breakdowns.'
        )}
        action={
          <>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Select date"
              className="rounded-lg bg-[#111114] border border-zinc-800 px-3 py-2 text-sm text-zinc-100 min-h-[42px]"
            />
            <Button
              variant="secondary"
              onClick={() => {
                setGoalForm({
                  dailyCaloriesTarget: String(myGoals.dailyCaloriesTarget),
                  dailyProteinG: String(myGoals.dailyProteinG),
                  dailyCarbsG: String(myGoals.dailyCarbsG),
                  dailyFatG: String(myGoals.dailyFatG),
                });
                setGoalModalOpen(true);
              }}
            >
              <Settings className="w-4 h-4" />
              <span>{tr(language, 'ตั้งเป้าหมาย', 'Goals')}</span>
            </Button>
            <Button onClick={() => openCreate('breakfast')}>
              <Plus className="w-4 h-4" />
              <span>{tr(language, 'เพิ่มอาหาร', 'Add Food')}</span>
            </Button>
          </>
        }
      />

      {/* Summary & Macro Chart */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-zinc-800/90 bg-[#111114] p-5 space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs text-zinc-400">{tr(language, 'พลังงานรวมที่รับประทาน (ค่าประมาณ)', 'Estimated Daily Intake')}</p>
              <p className="mt-1 font-display text-4xl font-bold text-zinc-50 tabular-nums">
                {totals.calories.toLocaleString()}{' '}
                <span className="text-lg text-zinc-500 font-normal">
                  / {myGoals.dailyCaloriesTarget.toLocaleString()} kcal
                </span>
              </p>
            </div>
            <span className="font-mono text-sm text-[#A3FF12] tabular-nums">{calPct}%</span>
          </div>

          <div className="h-2.5 rounded-full bg-zinc-800 overflow-hidden">
            <div className="h-full bg-[#A3FF12] rounded-full transition-all duration-300" style={{ width: `${calPct}%` }} />
          </div>

          <div className="grid sm:grid-cols-3 gap-4 pt-2">
            {[
              { label: tr(language, 'โปรตีน', 'Protein'), val: totals.protein, target: myGoals.dailyProteinG, color: 'bg-[#A3FF12]' },
              { label: tr(language, 'คาร์โบไฮเดรต', 'Carbs'), val: totals.carbs, target: myGoals.dailyCarbsG, color: 'bg-sky-400' },
              { label: tr(language, 'ไขมัน', 'Fat'), val: totals.fat, target: myGoals.dailyFatG, color: 'bg-amber-400' },
            ].map((m) => (
              <div key={m.label} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-300">{m.label}</span>
                  <span className="font-mono tabular-nums text-zinc-400">
                    {Math.round(m.val)} / {m.target}g
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full ${m.color} rounded-full`}
                    style={{ width: `${Math.min(100, (m.val / Math.max(1, m.target)) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="text-xs text-zinc-500 pt-2 border-t border-zinc-800/80">
            {tr(
              language,
              'หมายเหตุ: ข้อมูลแคลอรีและสารอาหารเป็นค่าประมาณเพื่อการติดตามทั่วไป ไม่ใช่คำแนะนำหรือค่าทางการแพทย์',
              'Disclaimer: Calorie and macronutrient figures are estimates for personal tracking only, not medical advice.'
            )}
          </p>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-zinc-800/90 bg-[#111114] p-5 flex flex-col">
          <h2 className="text-base font-semibold text-zinc-100 mb-2">
            {tr(language, 'สัดส่วนสารอาหารรายวัน', 'Daily Macro Ratio')}
          </h2>
          <div className="flex-1 min-h-[200px]">
            {macroChart.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-zinc-500">
                {tr(language, 'ยังไม่มีข้อมูลอาหารในวันนี้', 'No meals logged for this date.')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={macroChart}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={82}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {macroChart.map((entry, index) => (
                      <Cell key={entry.name} fill={MACRO_COLORS[index % MACRO_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#17171B',
                      borderColor: '#3F3F46',
                      borderRadius: 8,
                      color: '#F4F4F5',
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="flex items-center justify-center gap-4 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#A3FF12]" /> {tr(language, 'โปรตีน', 'Protein')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" /> {tr(language, 'คาร์บ', 'Carbs')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> {tr(language, 'ไขมัน', 'Fat')}
            </span>
          </div>
        </div>
      </div>

      {/* Meals Breakdown */}
      <div className="grid md:grid-cols-2 gap-5">
        {MEALS.map((meal) => {
          const items = dayLogs.filter((n) => n.mealType === meal);
          const mealKcal = items.reduce((s, x) => s + x.calories, 0);
          return (
            <div key={meal} className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-800">
                <div>
                  <h3 className="text-base font-semibold text-zinc-100">{MEAL_LABELS[meal][language]}</h3>
                  <p className="text-xs font-mono text-zinc-500 tabular-nums">{mealKcal} kcal</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => openCreate(meal)}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>{tr(language, 'เพิ่ม', 'Add')}</span>
                </Button>
              </div>

              {items.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">
                  {tr(language, 'ยังไม่ได้บันทึกรายการอาหาร', 'No items logged')}
                </p>
              ) : (
                <div className="divide-y divide-zinc-800/70">
                  {items.map((item) => (
                    <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-100 truncate">{item.foodName}</p>
                        <p className="text-xs text-zinc-500 tabular-nums">
                          {item.quantity} · P {item.proteinG}g · C {item.carbsG}g · F {item.fatG}g
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-xs text-[#A3FF12] tabular-nums">{item.calories} kcal</span>
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="p-1.5 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                          aria-label="Edit food"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteNutritionLog(item.id)}
                          className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer"
                          aria-label="Delete food"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add / Edit Food Modal */}
      <Modal
        open={modalOpen}
        title={editing ? tr(language, 'แก้ไขรายการอาหาร', 'Edit Food') : tr(language, 'เพิ่มรายการอาหาร', 'Add Food')}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSaveFood} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <SelectField
              label={tr(language, 'มื้ออาหาร', 'Meal')}
              value={form.mealType}
              onChange={(e) => setForm({ ...form, mealType: e.target.value as MealType })}
            >
              {MEALS.map((m) => (
                <option key={m} value={m}>
                  {MEAL_LABELS[m][language]}
                </option>
              ))}
            </SelectField>
            <InputField
              label={tr(language, 'ปริมาณ', 'Quantity')}
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              placeholder="1 จาน / 200g"
            />
          </div>
          <InputField
            label={tr(language, 'ชื่ออาหาร', 'Food Name')}
            value={form.foodName}
            onChange={(e) => setForm({ ...form, foodName: e.target.value })}
            required
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <InputField
              label="Kcal"
              type="number"
              min={0}
              value={form.calories}
              onChange={(e) => setForm({ ...form, calories: e.target.value })}
              required
            />
            <InputField
              label={tr(language, 'โปรตีน (g)', 'Protein (g)')}
              type="number"
              step="0.5"
              min={0}
              value={form.proteinG}
              onChange={(e) => setForm({ ...form, proteinG: e.target.value })}
            />
            <InputField
              label={tr(language, 'คาร์บ (g)', 'Carbs (g)')}
              type="number"
              step="0.5"
              min={0}
              value={form.carbsG}
              onChange={(e) => setForm({ ...form, carbsG: e.target.value })}
            />
            <InputField
              label={tr(language, 'ไขมัน (g)', 'Fat (g)')}
              type="number"
              step="0.5"
              min={0}
              value={form.fatG}
              onChange={(e) => setForm({ ...form, fatG: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              {tr(language, 'ยกเลิก', 'Cancel')}
            </Button>
            <Button type="submit">{tr(language, 'บันทึกอาหาร', 'Save Food')}</Button>
          </div>
        </form>
      </Modal>

      {/* Nutrition Goals Modal */}
      <Modal
        open={goalModalOpen}
        title={tr(language, 'ตั้งเป้าหมายโภชนาการรายวัน', 'Daily Nutrition Goals')}
        onClose={() => setGoalModalOpen(false)}
      >
        <form onSubmit={handleSaveGoals} className="space-y-4">
          <InputField
            label={tr(language, 'แคลอรีเป้าหมายต่อวัน (kcal)', 'Daily Calories Target (kcal)')}
            type="number"
            min={800}
            value={goalForm.dailyCaloriesTarget}
            onChange={(e) => setGoalForm({ ...goalForm, dailyCaloriesTarget: e.target.value })}
            required
          />
          <div className="grid grid-cols-3 gap-3">
            <InputField
              label={tr(language, 'โปรตีน (g)', 'Protein (g)')}
              type="number"
              min={0}
              value={goalForm.dailyProteinG}
              onChange={(e) => setGoalForm({ ...goalForm, dailyProteinG: e.target.value })}
            />
            <InputField
              label={tr(language, 'คาร์บ (g)', 'Carbs (g)')}
              type="number"
              min={0}
              value={goalForm.dailyCarbsG}
              onChange={(e) => setGoalForm({ ...goalForm, dailyCarbsG: e.target.value })}
            />
            <InputField
              label={tr(language, 'ไขมัน (g)', 'Fat (g)')}
              type="number"
              min={0}
              value={goalForm.dailyFatG}
              onChange={(e) => setGoalForm({ ...goalForm, dailyFatG: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setGoalModalOpen(false)}>
              {tr(language, 'ยกเลิก', 'Cancel')}
            </Button>
            <Button type="submit">{tr(language, 'บันทึกเป้าหมาย', 'Save Goals')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
