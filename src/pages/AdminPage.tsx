import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { tr } from '../data/i18n';
import { UserRole } from '../types';
import {
  Button,
  ConfirmDialog,
  InputField,
  SectionHeader,
  StatCard,
} from '../components/ui/Common';

export function AdminPage() {
  const {
    db,
    currentUser,
    language,
    isDemoMode,
    updateUserRole,
    addCategory,
    deleteCategory,
    resetDemoData,
  } = useApp();
  const navigate = useNavigate();

  const [newCategory, setNewCategory] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const isAdmin = currentUser?.role === 'admin';
  const accounts = db?.accounts ?? [];
  const exercises = db?.exercises ?? [];
  const programs = db?.programs ?? [];
  const categories = db?.categories ?? [];
  const sessions = db?.sessions ?? [];

  const categoryUsage = useMemo(() => {
    return categories.map((cat) => ({
      name: cat,
      count: exercises.filter((e) => e.category === cat).length,
    }));
  }, [categories, exercises]);

  if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'trainer')) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="font-display text-3xl font-bold text-zinc-50">
          {tr(language, 'จำกัดสิทธิ์เฉพาะผู้ดูแลระบบ', 'Restricted Access')}
        </h1>
        <p className="text-sm text-zinc-400">
          {tr(
            language,
            'หน้านี้เปิดให้เฉพาะบัญชี Trainer และ Admin เท่านั้น',
            'This panel is available exclusively to Trainer and Admin accounts.'
          )}
        </p>
        <Button onClick={() => navigate('/')}>{tr(language, 'กลับหน้าภาพรวม', 'Back to Dashboard')}</Button>
      </div>
    );
  }

  const handleAddCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    addCategory(newCategory);
    setNewCategory('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={tr(language, 'แผงควบคุมผู้ดูแลระบบ', 'Admin Panel')}
        subtitle={tr(
          language,
          'จัดการสมาชิก กำหนดสิทธิ์ผู้ใช้ จัดการหมวดหมู่ คลังท่าฝึก และดูรายงานการใช้งานภาพรวม (ไม่แสดงข้อมูลสุขภาพส่วนตัวของสมาชิก)',
          'Manage members, user roles, categories, exercise library, and aggregate usage stats without exposing private health records.'
        )}
        action={
          <>
            <Button variant="secondary" onClick={() => navigate('/exercises')}>
              {tr(language, 'จัดการท่าฝึก', 'Exercises')}
            </Button>
            <Button variant="secondary" onClick={() => navigate('/planner')}>
              {tr(language, 'จัดการโปรแกรม', 'Programs')}
            </Button>
            {isAdmin && isDemoMode && (
              <Button variant="danger" onClick={() => setResetConfirmOpen(true)}>
                <RefreshCw className="w-4 h-4" />
                <span>{tr(language, 'รีเซ็ตข้อมูลตัวอย่าง', 'Reset Demo Data')}</span>
              </Button>
            )}
          </>
        }
      />

      {/* Aggregate Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={tr(language, 'สมาชิกทั้งหมด', 'Total Accounts')} value={accounts.length} highlight />
        <StatCard label={tr(language, 'ท่าออกกำลังกาย', 'Exercises')} value={exercises.length} />
        <StatCard label={tr(language, 'โปรแกรมฝึก', 'Workout Programs')} value={programs.length} />
        <StatCard label={tr(language, 'เซสชันรวมในระบบ', 'Aggregate Sessions')} value={sessions.length} />
      </section>

      {/* Member & Role Management */}
      <section className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5 overflow-x-auto">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-zinc-100">
            {tr(language, 'จัดการสมาชิกและสิทธิ์การใช้งาน', 'Members & Roles')}
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            {tr(
              language,
              'ระบบปกป้องข้อมูลสุขภาพส่วนตัว: ไม่แสดงน้ำหนัก สัดส่วน หรือบันทึกอาหารของสมาชิกรายอื่น',
              'Privacy safeguard active: individual body measurements, photos, and nutrition logs are never exposed here.'
            )}
          </p>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-800 text-xs text-zinc-500">
              <th className="py-2.5 text-left font-medium">{tr(language, 'ชื่อสมาชิก', 'Name')}</th>
              <th className="py-2.5 text-left font-medium">{tr(language, 'อีเมล', 'Email')}</th>
              <th className="py-2.5 text-left font-medium">{tr(language, 'ระดับสิทธิ์', 'Role')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {accounts.map(({ profile }) => (
              <tr key={profile.id} className="hover:bg-zinc-900/50">
                <td className="py-3 pr-3 font-medium text-zinc-100 whitespace-nowrap">{profile.fullName}</td>
                <td className="py-3 pr-3 text-xs text-zinc-400 font-mono">{profile.email}</td>
                <td className="py-3">
                  {isAdmin ? (
                    <select
                      value={profile.role}
                      onChange={(e) => updateUserRole(profile.id, e.target.value as UserRole)}
                      aria-label={`Change role for ${profile.fullName}`}
                      className="rounded-lg bg-[#0B0B0E] border border-zinc-800 px-3 py-1.5 text-xs text-zinc-100 capitalize"
                    >
                      <option value="member">member</option>
                      <option value="trainer">trainer</option>
                      <option value="admin">admin</option>
                    </select>
                  ) : (
                    <span className="text-xs capitalize text-zinc-300">{profile.role}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Usage Chart & Category Manager */}
      <section className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5">
          <h2 className="text-base font-semibold text-zinc-100 mb-4">
            {tr(language, 'จำนวนท่าฝึกในแต่ละหมวดหมู่', 'Exercises per Category')}
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryUsage} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" vertical={false} />
                <XAxis dataKey="name" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717A" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#17171B',
                    borderColor: '#3F3F46',
                    borderRadius: 8,
                    color: '#F4F4F5',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" name={tr(language, 'จำนวนท่า', 'Exercises')} fill="#A3FF12" radius={[6, 6, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-5 space-y-4">
          <h2 className="text-base font-semibold text-zinc-100">
            {tr(language, 'จัดการหมวดหมู่กล้ามเนื้อ', 'Manage Categories')}
          </h2>
          {isAdmin && (
            <form onSubmit={handleAddCat} className="flex items-end gap-2">
              <div className="flex-1">
                <InputField
                  label={tr(language, 'เพิ่มหมวดหมู่ใหม่', 'New Category Name')}
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="e.g. Mobility"
                />
              </div>
              <Button type="submit">
                <Plus className="w-4 h-4" />
                <span>{tr(language, 'เพิ่ม', 'Add')}</span>
              </Button>
            </form>
          )}
          <div className="divide-y divide-zinc-800/70 max-h-56 overflow-y-auto">
            {categories.map((cat) => (
              <div key={cat} className="py-2.5 flex items-center justify-between text-sm">
                <span className="text-zinc-200">{cat}</span>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-zinc-500 tabular-nums">
                    {exercises.filter((e) => e.category === cat).length}
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => deleteCategory(cat)}
                      className="text-zinc-500 hover:text-red-400 cursor-pointer"
                      aria-label={`Delete category ${cat}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={resetConfirmOpen}
        title={tr(language, 'ยืนยันรีเซ็ตข้อมูลตัวอย่าง', 'Reset Demo Database')}
        message={tr(
          language,
          'การรีเซ็ตจะคืนค่าข้อมูลทั้งหมดกลับเป็นค่าเริ่มต้นของ Demo Mode ต้องการดำเนินการต่อหรือไม่?',
          'This will restore all LocalStorage demo data back to the initial sample set. Continue?'
        )}
        confirmLabel={tr(language, 'รีเซ็ตทันที', 'Reset Now')}
        cancelLabel={tr(language, 'ยกเลิก', 'Cancel')}
        onConfirm={() => {
          void resetDemoData();
          setResetConfirmOpen(false);
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
