import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Lock, Plus, Trash2, Unlock, Upload } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { tr } from '../data/i18n';
import {
  calculateBmi,
  formatShortDate,
  getBmiLabel,
  readImageFileAsDataUrl,
  todayIso,
} from '../lib/utils';
import {
  Button,
  EmptyState,
  InputField,
  Modal,
  SectionHeader,
  SmartImage,
  StatCard,
} from '../components/ui/Common';

export function ProgressPage() {
  const {
    currentUser,
    language,
    myMeasurements,
    addMeasurement,
    deleteMeasurement,
    toggleMeasurementPrivacy,
    notify,
  } = useApp();

  const [rangeMode, setRangeMode] = useState<'week' | 'month' | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    recordedDate: todayIso(),
    weightKg: String(currentUser?.weightKg ?? ''),
    heightCm: String(currentUser?.heightCm ?? ''),
    waistCm: '',
    chestCm: '',
    armCm: '',
    thighCm: '',
    photoUrl: '',
    photoPrivate: true,
    notes: '',
  });

  const latest = myMeasurements[myMeasurements.length - 1] ?? null;
  const previous = myMeasurements.length > 1 ? myMeasurements[myMeasurements.length - 2] : null;
  const first = myMeasurements[0] ?? null;

  const bmi = calculateBmi(
    latest?.weightKg ?? currentUser?.weightKg,
    latest?.heightCm ?? currentUser?.heightCm
  );

  const filteredData = useMemo(() => {
    const now = new Date();
    const list = myMeasurements.filter((m) => {
      if (rangeMode === 'all') return true;
      const dt = new Date(m.recordedDate + 'T12:00:00');
      const diffDays = (now.getTime() - dt.getTime()) / (1000 * 60 * 60 * 24);
      return rangeMode === 'week' ? diffDays <= 7 : diffDays <= 31;
    });
    return list.map((m) => ({
      date: formatShortDate(m.recordedDate, language),
      weight: m.weightKg,
      waist: m.waistCm ?? null,
      chest: m.chestCm ?? null,
    }));
  }, [myMeasurements, rangeMode, language]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 2);
      setForm((prev) => ({ ...prev, photoUrl: dataUrl }));
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const weight = Number(form.weightKg);
    if (!weight || weight < 20 || weight > 400) {
      notify('error', tr(language, 'กรุณากรอกน้ำหนักระหว่าง 20 - 400 KG', 'Enter weight between 20 - 400 KG'));
      return;
    }
    addMeasurement({
      recordedDate: form.recordedDate,
      weightKg: weight,
      heightCm: form.heightCm ? Number(form.heightCm) : undefined,
      waistCm: form.waistCm ? Number(form.waistCm) : undefined,
      chestCm: form.chestCm ? Number(form.chestCm) : undefined,
      armCm: form.armCm ? Number(form.armCm) : undefined,
      thighCm: form.thighCm ? Number(form.thighCm) : undefined,
      photoUrl: form.photoUrl || undefined,
      photoPrivate: form.photoPrivate,
      notes: form.notes.trim(),
    });
    setModalOpen(false);
    setForm((prev) => ({
      ...prev,
      waistCm: '',
      chestCm: '',
      armCm: '',
      thighCm: '',
      photoUrl: '',
      notes: '',
    }));
  };

  const weightDelta = latest && previous ? (latest.weightKg - previous.weightKg).toFixed(1) : null;
  const waistDelta =
    latest?.waistCm && first?.waistCm ? (latest.waistCm - first.waistCm).toFixed(1) : null;

  const photos = myMeasurements.filter((m) => Boolean(m.photoUrl));

  return (
    <div className="space-y-6">
      <SectionHeader
        title={tr(language, 'ติดตามพัฒนาการร่างกาย', 'Progress Tracking')}
        subtitle={tr(
          language,
          'บันทึกน้ำหนัก สัดส่วนรอบเอว อก แขน ต้นขา และภาพพัฒนาการส่วนตัว (ข้อมูลแยกเฉพาะบัญชีของคุณ)',
          'Track weight, body measurements, and private progress photos stored exclusively under your account.'
        )}
        action={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>{tr(language, 'บันทึกสัดส่วนใหม่', 'Log Measurement')}</span>
          </Button>
        }
      />

      {/* KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={tr(language, 'น้ำหนักล่าสุด', 'Latest Weight')}
          value={latest ? `${latest.weightKg.toFixed(1)} kg` : '-'}
          meta={
            weightDelta
              ? `${Number(weightDelta) > 0 ? '+' : ''}${weightDelta} kg ${tr(language, 'จากครั้งก่อน', 'vs previous')}`
              : tr(language, 'ยังไม่มีข้อมูลเปรียบเทียบ', 'No prior record')
          }
          highlight
        />
        <StatCard
          label={tr(language, 'รอบเอวล่าสุด', 'Latest Waist')}
          value={latest?.waistCm ? `${latest.waistCm.toFixed(1)} cm` : '-'}
          meta={
            waistDelta
              ? `${Number(waistDelta) > 0 ? '+' : ''}${waistDelta} cm ${tr(language, 'จากเริ่มต้น', 'since start')}`
              : '-'
          }
        />
        <StatCard
          label={tr(language, 'รอบอก / แขน / ต้นขา', 'Chest / Arm / Thigh')}
          value={
            latest?.chestCm || latest?.armCm || latest?.thighCm
              ? `${latest?.chestCm ?? '-'} / ${latest?.armCm ?? '-'} / ${latest?.thighCm ?? '-'}`
              : '-'
          }
          meta="CM"
        />
        <StatCard
          label={tr(language, 'BMI (ข้อมูลประกอบเท่านั้น)', 'BMI (Reference Only)')}
          value={bmi !== null ? bmi : '-'}
          meta={getBmiLabel(bmi, language)}
        />
      </section>

      <p className="text-xs text-zinc-500">
        {tr(
          language,
          'หมายเหตุ: ค่า BMI เป็นเพียงดัชนีอ้างอิงเบื้องต้นเท่านั้น ไม่ใช่การวินิจฉัยทางการแพทย์ เนื่องจากไม่ได้คำนวณมวลกล้ามเนื้อและไขมันแยกจากกัน',
          'Note: BMI is a general reference figure only and not a medical diagnosis, as it does not distinguish muscle mass from body fat.'
        )}
      </p>

      {/* Weight & Waist Trend Chart */}
      <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              {tr(language, 'กราฟเปรียบเทียบน้ำหนักและรอบเอว', 'Weight & Waist Trend')}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {tr(language, 'เลือกช่วงเวลารายสัปดาห์ รายเดือน หรือทั้งหมด', 'Compare weekly, monthly, or all-time records')}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0B0E] border border-zinc-800 self-start">
            {([
              ['week', tr(language, 'สัปดาห์', 'Weekly')],
              ['month', tr(language, 'เดือน', 'Monthly')],
              ['all', tr(language, 'ทั้งหมด', 'All')],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setRangeMode(val)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  rangeMode === val ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-72 w-full">
          {filteredData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-zinc-500">
              {tr(language, 'ไม่มีข้อมูลในช่วงเวลานี้', 'No measurements in selected timeframe.')}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={filteredData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                <XAxis dataKey="date" stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#17171B',
                    borderColor: '#3F3F46',
                    borderRadius: 8,
                    color: '#F4F4F5',
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="weight"
                  name={tr(language, 'น้ำหนัก (KG)', 'Weight (KG)')}
                  stroke="#A3FF12"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#A3FF12' }}
                />
                <Line
                  type="monotone"
                  dataKey="waist"
                  name={tr(language, 'รอบเอว (CM)', 'Waist (CM)')}
                  stroke="#94A3B8"
                  strokeWidth={2}
                  connectNulls
                  dot={{ r: 3, fill: '#94A3B8' }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Private Progress Photos Gallery */}
      <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">
              {tr(language, 'ภาพพัฒนาการส่วนตัว', 'Private Progress Photos')}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {tr(language, 'ตั้งค่าความเป็นส่วนตัวและเก็บเฉพาะในบัญชีของคุณ', 'Privacy-controlled gallery visible only to your account')}
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setModalOpen(true)}>
            <Upload className="w-3.5 h-3.5" />
            <span>{tr(language, 'เพิ่มภาพ', 'Add Photo')}</span>
          </Button>
        </div>

        {photos.length === 0 ? (
          <p className="text-sm text-zinc-500 py-6 text-center">
            {tr(language, 'ยังไม่มีภาพพัฒนาการที่อัปโหลด', 'No progress photos uploaded yet.')}
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {photos.map((m) => (
              <div key={m.id} className="rounded-lg border border-zinc-800 overflow-hidden bg-[#0B0B0E]">
                <div className="aspect-[3/4] relative overflow-hidden">
                  <SmartImage src={m.photoUrl} alt={m.recordedDate} className="w-full h-full object-cover" />
                </div>
                <div className="p-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-mono text-zinc-200 tabular-nums">{m.weightKg.toFixed(1)} kg</p>
                    <p className="text-zinc-500 truncate">{formatShortDate(m.recordedDate, language)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleMeasurementPrivacy(m.id)}
                    title={m.photoPrivate ? 'Private' : 'Visible to coach'}
                    className="p-1.5 rounded bg-zinc-900 text-zinc-300 hover:text-[#A3FF12] cursor-pointer"
                  >
                    {m.photoPrivate ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* History Table */}
      {myMeasurements.length === 0 ? (
        <EmptyState
          title={tr(language, 'ยังไม่มีประวัติการวัดสัดส่วน', 'No measurements yet')}
          description={tr(language, 'เริ่มบันทึกน้ำหนักและสัดส่วนครั้งแรกเพื่อดูกราฟพัฒนาการ', 'Log your first weight and measurements to see trends.')}
          actionLabel={tr(language, 'บันทึกสัดส่วนแรก', 'Log First Entry')}
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5 overflow-x-auto">
          <h2 className="text-base font-semibold text-zinc-100 mb-4">
            {tr(language, 'ประวัติการเปลี่ยนแปลงทั้งหมด', 'Measurement History')}
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-xs text-zinc-500">
                <th className="py-2.5 text-left font-medium">{tr(language, 'วันที่', 'Date')}</th>
                <th className="py-2.5 text-right font-medium">KG</th>
                <th className="py-2.5 text-right font-medium">{tr(language, 'เอว (cm)', 'Waist')}</th>
                <th className="py-2.5 text-right font-medium">{tr(language, 'อก (cm)', 'Chest')}</th>
                <th className="py-2.5 text-right font-medium">{tr(language, 'แขน (cm)', 'Arm')}</th>
                <th className="py-2.5 text-right font-medium">{tr(language, 'ต้นขา (cm)', 'Thigh')}</th>
                <th className="py-2.5 text-right font-medium">BMI</th>
                <th className="py-2.5 text-right font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {[...myMeasurements].reverse().map((m) => (
                <tr key={m.id} className="hover:bg-zinc-900/50">
                  <td className="py-3 pr-3 whitespace-nowrap">
                    <p className="text-zinc-100">{formatShortDate(m.recordedDate, language)}</p>
                    {m.notes && <p className="text-xs text-zinc-500 truncate max-w-[200px]">{m.notes}</p>}
                  </td>
                  <td className="py-3 text-right font-mono text-zinc-100 tabular-nums">{m.weightKg.toFixed(1)}</td>
                  <td className="py-3 text-right font-mono text-zinc-400 tabular-nums">{m.waistCm ?? '-'}</td>
                  <td className="py-3 text-right font-mono text-zinc-400 tabular-nums">{m.chestCm ?? '-'}</td>
                  <td className="py-3 text-right font-mono text-zinc-400 tabular-nums">{m.armCm ?? '-'}</td>
                  <td className="py-3 text-right font-mono text-zinc-400 tabular-nums">{m.thighCm ?? '-'}</td>
                  <td className="py-3 text-right font-mono text-zinc-300 tabular-nums">
                    {calculateBmi(m.weightKg, m.heightCm ?? currentUser?.heightCm) ?? '-'}
                  </td>
                  <td className="py-3 text-right pl-2">
                    <button
                      type="button"
                      onClick={() => deleteMeasurement(m.id)}
                      className="p-1.5 rounded text-zinc-500 hover:text-red-400 cursor-pointer"
                      aria-label="Delete measurement"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Measurement Modal */}
      <Modal
        open={modalOpen}
        title={tr(language, 'บันทึกสัดส่วนร่างกาย', 'Log Body Measurement')}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <InputField
              label={tr(language, 'วันที่บันทึก', 'Date')}
              type="date"
              value={form.recordedDate}
              onChange={(e) => setForm({ ...form, recordedDate: e.target.value })}
              required
            />
            <InputField
              label={tr(language, 'น้ำหนักตัว (KG)', 'Weight (KG)')}
              type="number"
              step="0.1"
              min={20}
              max={400}
              value={form.weightKg}
              onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <InputField
              label={tr(language, 'ส่วนสูง (CM)', 'Height (CM)')}
              type="number"
              step="0.5"
              value={form.heightCm}
              onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
            />
            <InputField
              label={tr(language, 'รอบเอว (CM)', 'Waist (CM)')}
              type="number"
              step="0.1"
              value={form.waistCm}
              onChange={(e) => setForm({ ...form, waistCm: e.target.value })}
            />
            <InputField
              label={tr(language, 'รอบอก (CM)', 'Chest (CM)')}
              type="number"
              step="0.1"
              value={form.chestCm}
              onChange={(e) => setForm({ ...form, chestCm: e.target.value })}
            />
            <InputField
              label={tr(language, 'รอบแขน (CM)', 'Arm (CM)')}
              type="number"
              step="0.1"
              value={form.armCm}
              onChange={(e) => setForm({ ...form, armCm: e.target.value })}
            />
            <InputField
              label={tr(language, 'รอบต้นขา (CM)', 'Thigh (CM)')}
              type="number"
              step="0.1"
              value={form.thighCm}
              onChange={(e) => setForm({ ...form, thighCm: e.target.value })}
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-zinc-800">
            <label className="block text-xs font-medium text-zinc-400">
              {tr(language, 'ภาพพัฒนาการส่วนตัว (ไม่เกิน 2MB, JPG/PNG/WEBP)', 'Progress Photo (max 2MB)')}
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoUpload}
              className="block w-full text-xs text-zinc-400 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:text-zinc-100 file:cursor-pointer"
            />
            <label className="flex items-center gap-2 text-xs text-zinc-300 pt-1">
              <input
                type="checkbox"
                checked={form.photoPrivate}
                onChange={(e) => setForm({ ...form, photoPrivate: e.target.checked })}
                className="accent-[#A3FF12]"
              />
              <span>{tr(language, 'ตั้งเป็นส่วนตัวเฉพาะฉันเท่านั้น', 'Keep photo strictly private')}</span>
            </label>
          </div>

          <InputField
            label={tr(language, 'หมายเหตุ', 'Notes')}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              {tr(language, 'ยกเลิก', 'Cancel')}
            </Button>
            <Button type="submit">{tr(language, 'บันทึกข้อมูล', 'Save')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
