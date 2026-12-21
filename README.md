# FITNESS PRO — ระบบจัดการการออกกำลังกายและติดตามพัฒนาการ

เว็บแอปพลิเคชัน **FITNESS PRO** สำหรับวางแผนโปรแกรมออกกำลังกาย บันทึกผลการฝึกจริง ติดตามสัดส่วนร่างกาย โภชนาการ เครื่องมือจับเวลา รายงาน CSV และแผงควบคุมผู้ดูแลระบบ รองรับทั้งภาษาไทยและภาษาอังกฤษ บนหน้าจอ Desktop และ Tablet

## ฟีเจอร์หลัก

1. **ระบบสมาชิกและสิทธิ์การใช้งาน (Member / Trainer / Admin)**
   - สมัครสมาชิก เข้าสู่ระบบ ออกจากระบบ รีเซ็ตรหัสผ่าน
   - แยกข้อมูลสุขภาพและการฝึกของสมาชิกแต่ละคนออกจากกันอย่างชัดเจน
2. **หน้าภาพรวม (Dashboard)**
   - แสดง Workout Today, จำนวนเซสชันทั้งหมด, เวลาฝึกสัปดาห์นี้, แคลอรีโดยประมาณ, น้ำหนักปัจจุบัน, Workout Streak
   - กราฟกิจกรรมรายสัปดาห์, กราฟพัฒนาการน้ำหนักรวม (Volume), เปอร์เซ็นต์ความสำเร็จตามเป้าหมาย, ประวัติล่าสุด และปุ่มบันทึกการดื่มน้ำด่วน
3. **คลังท่าออกกำลังกาย (Exercise Library)**
   - ค้นหาและกรองตามกลุ่มกล้ามเนื้อ 8 หมวด (Chest, Back, Shoulder, Arms, Legs, Abs, Cardio, Full Body), อุปกรณ์ และระดับความยาก
   - ดูวิธีฝึก กล้ามเนื้อหลัก/รอง และข้อควรระวัง (Trainer/Admin เพิ่ม แก้ไข ลบได้)
4. **โปรแกรมฝึก 7 วัน (Workout Planner)**
   - มีโปรแกรมตัวอย่าง 5 ชุด: Beginner Full Body, Push Pull Legs, Upper Lower Split, Fat Loss Training, Strength Training
   - สร้าง แก้ไข ลบ คัดลอก รายการโปรด จัดลำดับท่าฝึก และกำหนด Sets / Reps / Weight / Rest Time
5. **บันทึกการฝึกจริง (Live Workout Session)**
   - เริ่มฝึกจากโปรแกรมหรือฝึกอิสระ แก้ไขน้ำหนัก/ครั้ง กด Complete Set นับถอยหลังเวลาพักอัตโนมัติ
   - รองรับ Pause / Resume / ข้ามท่า / ยกเลิก และกู้คืนเซสชันอัตโนมัติเมื่อรีเฟรชหน้า
6. **ติดตามผล (Progress Tracking)**
   - บันทึกน้ำหนัก ส่วนสูง รอบเอว อก แขน ต้นขา คำนวณ BMI อ้างอิง (ไม่ใช่ค่าทางการแพทย์)
   - กราฟเปรียบเทียบรายสัปดาห์/รายเดือน และคลังภาพพัฒนาการส่วนตัวพร้อมปุ่มตั้งค่าความเป็นส่วนตัว
7. **โภชนาการและแคลอรี (Nutrition Tracker)**
   - บันทึกอาหารแยกมื้อเช้า กลางวัน เย็น ของว่าง พร้อมกราฟสัดส่วนโปรตีน คาร์บ ไขมัน และตัวตั้งเป้าหมาย
8. **เครื่องมือและตัวจับเวลา (Timers & Tools)**
   - Stopwatch พร้อม Lap, Countdown / Rest Timer, ปฏิทินการฝึกประจำสัปดาห์, บันทึกการดื่มน้ำ และการแจ้งเตือนการฝึก
9. **รายงานและสถิติ (Reports & Analytics)**
   - สรุปวันฝึก เวลา น้ำหนักรวม เซต/ครั้ง กราฟแยกกลุ่มกล้ามเนื้อ เปรียบเทียบรายสัปดาห์กับรายเดือน และส่งออก **CSV (UTF-8 BOM)**
10. **แผงควบคุมผู้ดูแลระบบ (Admin Panel)**
    - จัดการสิทธิ์ผู้ใช้ (Member / Trainer / Admin), หมวดหมู่, รายงานการใช้งานภาพรวม และรีเซ็ตข้อมูลตัวอย่าง (ไม่แสดงข้อมูลสุขภาพส่วนตัวของสมาชิกคนอื่น)

## บัญชีทดลองใช้งาน (Demo Mode)

เมื่อยังไม่ได้ตั้งค่า Supabase แอปจะทำงานใน **Demo Mode (LocalStorage ในเบราว์เซอร์)** พร้อมข้อมูลตัวอย่างทันที:

| บทบาท | อีเมล | รหัสผ่าน |
| --- | --- | --- |
| **Member** | `member@fitnesspro.demo` | `demo1234` |
| **Trainer** | `trainer@fitnesspro.demo` | `trainer1234` |
| **Admin** | `admin@fitnesspro.demo` | `admin1234` |

## การเปิดใช้งานและติดตั้ง

```bash
npm install
npm run dev
```

สำหรับ Build Production:

```bash
npm run build
```

## การเชื่อมต่อ Supabase (Online Multi-Device)

1. สร้างโปรเจกต์ใหม่บน Supabase
2. เปิด **SQL Editor** แล้วนำเข้าไฟล์สคีมาและนโยบาย RLS ทั้งหมดจาก:
   `supabase/migrations/001_initial_schema.sql`
   (ครอบคลุมทั้ง 12 ตาราง: `profiles`, `exercises`, `workout_programs`, `workout_days`, `workout_exercises`, `workout_sessions`, `workout_sets`, `body_measurements`, `nutrition_logs`, `user_goals`, `water_logs`, `notifications` พร้อม Index และ Storage Buckets)
3. คัดลอก `.env.example` เป็น `.env` แล้วใส่ค่า **เฉพาะ Anon Key** (ห้ามนำ `SERVICE_ROLE_KEY` มาใส่ใน Frontend):

```env
VITE_SUPABASE_URL="https://your-project.supabase.co"
VITE_SUPABASE_ANON_KEY="your-anon-key"
```

4. รีสตาร์ตแอป ระบบจะตรวจจับและเปลี่ยนจาก Demo Mode เป็นการเชื่อมต่อ Supabase โดยอัตโนมัติ

## หมายเหตุด้านสุขภาพและความปลอดภัย

- ค่าแคลอรีและค่า BMI เป็นข้อมูลประมาณการเพื่อการติดตามส่วนตัวเท่านั้น ไม่ใช่คำแนะนำหรือการวินิจฉัยทางการแพทย์
- ใน Demo Mode รหัสผ่านถูกแฮชแบบมี Salt ด้วย Web Crypto API (SHA-256) ก่อนเก็บลง LocalStorage
- ในการส่งออก CSV มีการป้องกัน Formula Injection สำหรับเปิดใน Excel และ Google Sheets อย่างปลอดภัย
