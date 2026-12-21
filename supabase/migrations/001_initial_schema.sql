-- =====================================================================
-- FITNESS PRO — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Migration: 001_initial_schema.sql
-- Tables: profiles, exercises, workout_programs, workout_days,
--         workout_exercises, workout_sessions, workout_sets,
--         body_measurements, nutrition_logs, user_goals,
--         water_logs, notifications
-- =====================================================================

-- Enable UUID extension
create extension if not exists "pgcrypto";

-- =====================================================================
-- 1. ENUM / CHECK HELPERS
-- =====================================================================
create type public.user_role as enum ('member', 'trainer', 'admin');
create type public.difficulty_level as enum ('beginner', 'intermediate', 'advanced');
create type public.muscle_category as enum (
  'Chest', 'Back', 'Shoulder', 'Arms', 'Legs', 'Abs', 'Cardio', 'Full Body'
);
create type public.meal_type as enum ('breakfast', 'lunch', 'dinner', 'snack');

-- =====================================================================
-- 2. TABLES
-- =====================================================================

-- 2.1 profiles (linked to auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  avatar_url text,
  age integer check (age is null or (age >= 10 and age <= 120)),
  height_cm numeric(5,2) check (height_cm is null or (height_cm >= 80 and height_cm <= 260)),
  weight_kg numeric(5,2) check (weight_kg is null or (weight_kg >= 20 and weight_kg <= 400)),
  fitness_goal text not null default 'build_muscle',
  role public.user_role not null default 'member',
  language text not null default 'th' check (language in ('th', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.2 exercises (global library + custom exercises)
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_th text not null,
  category public.muscle_category not null,
  primary_muscle text not null,
  secondary_muscles text[] not null default '{}',
  equipment text not null,
  difficulty public.difficulty_level not null default 'beginner',
  instructions_th text not null,
  instructions_en text not null,
  precautions_th text not null default '',
  precautions_en text not null default '',
  recommended_sets integer not null default 3 check (recommended_sets > 0 and recommended_sets <= 20),
  recommended_reps text not null default '8-12',
  image_url text,
  video_url text,
  is_custom boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.3 workout_programs
create table public.workout_programs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  name text not null,
  description text not null default '',
  goal text not null default 'build_muscle',
  difficulty public.difficulty_level not null default 'beginner',
  is_template boolean not null default false,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.4 workout_days (0=Mon .. 6=Sun)
create table public.workout_days (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.workout_programs(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  title text not null,
  is_rest_day boolean not null default false,
  unique (program_id, day_of_week)
);

-- 2.5 workout_exercises
create table public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.workout_days(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete restrict,
  sort_order integer not null default 0,
  target_sets integer not null default 3 check (target_sets > 0 and target_sets <= 30),
  target_reps text not null default '10',
  target_weight_kg numeric(6,2) not null default 0 check (target_weight_kg >= 0),
  rest_seconds integer not null default 60 check (rest_seconds >= 0 and rest_seconds <= 600),
  notes text not null default ''
);

-- 2.6 workout_sessions
create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  program_id uuid references public.workout_programs(id) on delete set null,
  program_name text not null,
  day_title text not null default '',
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  estimated_calories integer not null default 0 check (estimated_calories >= 0),
  total_volume_kg numeric(10,2) not null default 0 check (total_volume_kg >= 0),
  status text not null default 'completed' check (status in ('active', 'paused', 'completed', 'cancelled')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 2.7 workout_sets
create table public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workout_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  exercise_id uuid references public.exercises(id) on delete set null,
  exercise_name text not null,
  set_number integer not null check (set_number > 0),
  reps integer not null default 0 check (reps >= 0 and reps <= 500),
  weight_kg numeric(6,2) not null default 0 check (weight_kg >= 0),
  completed boolean not null default false,
  skipped boolean not null default false,
  completed_at timestamptz
);

-- 2.8 body_measurements
create table public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  recorded_date date not null default current_date,
  weight_kg numeric(5,2) not null check (weight_kg >= 20 and weight_kg <= 400),
  height_cm numeric(5,2) check (height_cm is null or (height_cm >= 80 and height_cm <= 260)),
  waist_cm numeric(5,2) check (waist_cm is null or (waist_cm >= 30 and waist_cm <= 250)),
  chest_cm numeric(5,2) check (chest_cm is null or (chest_cm >= 40 and chest_cm <= 250)),
  arm_cm numeric(5,2) check (arm_cm is null or (arm_cm >= 10 and arm_cm <= 100)),
  thigh_cm numeric(5,2) check (thigh_cm is null or (thigh_cm >= 20 and thigh_cm <= 150)),
  photo_url text,
  photo_private boolean not null default true,
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 2.9 nutrition_logs
create table public.nutrition_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  log_date date not null default current_date,
  meal_type public.meal_type not null,
  food_name text not null,
  quantity text not null default '1 serving',
  calories integer not null check (calories >= 0 and calories <= 10000),
  protein_g numeric(6,2) not null default 0 check (protein_g >= 0),
  carbs_g numeric(6,2) not null default 0 check (carbs_g >= 0),
  fat_g numeric(6,2) not null default 0 check (fat_g >= 0),
  created_at timestamptz not null default now()
);

-- 2.10 user_goals
create table public.user_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  target_weight_kg numeric(5,2) not null default 70,
  weekly_workouts_target integer not null default 4 check (weekly_workouts_target between 1 and 14),
  weekly_minutes_target integer not null default 240 check (weekly_minutes_target between 30 and 2000),
  daily_calories_target integer not null default 2200 check (daily_calories_target between 800 and 10000),
  daily_protein_g integer not null default 150 check (daily_protein_g >= 0),
  daily_carbs_g integer not null default 240 check (daily_carbs_g >= 0),
  daily_fat_g integer not null default 65 check (daily_fat_g >= 0),
  daily_water_ml integer not null default 2500 check (daily_water_ml between 500 and 10000),
  updated_at timestamptz not null default now()
);

-- 2.11 water_logs
create table public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  log_date date not null default current_date,
  amount_ml integer not null check (amount_ml > 0 and amount_ml <= 5000),
  created_at timestamptz not null default now()
);

-- 2.12 notifications (reminders & alerts)
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  reminder_time text,
  enabled boolean not null default true,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- 3. INDEXES
-- =====================================================================
create index idx_exercises_category on public.exercises(category);
create index idx_exercises_difficulty on public.exercises(difficulty);
create index idx_workout_programs_user on public.workout_programs(user_id);
create index idx_workout_days_program on public.workout_days(program_id);
create index idx_workout_exercises_day on public.workout_exercises(day_id, sort_order);
create index idx_workout_sessions_user_date on public.workout_sessions(user_id, started_at desc);
create index idx_workout_sets_session on public.workout_sets(session_id);
create index idx_body_measurements_user_date on public.body_measurements(user_id, recorded_date desc);
create index idx_nutrition_logs_user_date on public.nutrition_logs(user_id, log_date desc);
create index idx_water_logs_user_date on public.water_logs(user_id, log_date desc);
create index idx_notifications_user on public.notifications(user_id, created_at desc);

-- =====================================================================
-- 4. HELPER FUNCTIONS FOR RLS
-- =====================================================================
create or replace function public.get_my_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_trainer_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role in ('trainer', 'admin')
  );
$$;

-- Trigger to auto-create profile + default goals on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'member'
  );
  insert into public.user_goals (user_id) values (new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =====================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.exercises enable row level security;
alter table public.workout_programs enable row level security;
alter table public.workout_days enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.workout_sets enable row level security;
alter table public.body_measurements enable row level security;
alter table public.nutrition_logs enable row level security;
alter table public.user_goals enable row level security;
alter table public.water_logs enable row level security;
alter table public.notifications enable row level security;

-- profiles: Users read/update own profile (cannot self-promote role); Admins read/update all
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id and role = 'member');

create policy "profiles_update_own_non_role" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = public.get_my_role());

create policy "profiles_admin_all" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- exercises: Readable by all authenticated users; writable by Admin (and Trainer for adding)
create policy "exercises_select_all" on public.exercises
  for select using (auth.role() = 'authenticated');

create policy "exercises_admin_manage" on public.exercises
  for all using (public.is_admin()) with check (public.is_admin());

create policy "exercises_trainer_insert" on public.exercises
  for insert with check (public.is_trainer_or_admin());

-- workout_programs: Own programs + public templates readable; own writable; admin all
create policy "programs_select" on public.workout_programs
  for select using (user_id = auth.uid() or is_template = true or public.is_admin());

create policy "programs_insert" on public.workout_programs
  for insert with check (user_id = auth.uid() or (is_template = true and public.is_admin()));

create policy "programs_update" on public.workout_programs
  for update using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy "programs_delete" on public.workout_programs
  for delete using (user_id = auth.uid() or public.is_admin());

-- workout_days: Inherit access from parent workout_programs
create policy "days_select" on public.workout_days
  for select using (
    exists (
      select 1 from public.workout_programs p
      where p.id = program_id and (p.user_id = auth.uid() or p.is_template = true or public.is_admin())
    )
  );

create policy "days_write" on public.workout_days
  for all using (
    exists (
      select 1 from public.workout_programs p
      where p.id = program_id and (p.user_id = auth.uid() or public.is_admin())
    )
  )
  with check (
    exists (
      select 1 from public.workout_programs p
      where p.id = program_id and (p.user_id = auth.uid() or public.is_admin())
    )
  );

-- workout_exercises: Inherit access from parent workout_days -> workout_programs
create policy "we_select" on public.workout_exercises
  for select using (
    exists (
      select 1 from public.workout_days d
      join public.workout_programs p on p.id = d.program_id
      where d.id = day_id and (p.user_id = auth.uid() or p.is_template = true or public.is_admin())
    )
  );

create policy "we_write" on public.workout_exercises
  for all using (
    exists (
      select 1 from public.workout_days d
      join public.workout_programs p on p.id = d.program_id
      where d.id = day_id and (p.user_id = auth.uid() or public.is_admin())
    )
  )
  with check (
    exists (
      select 1 from public.workout_days d
      join public.workout_programs p on p.id = d.program_id
      where d.id = day_id and (p.user_id = auth.uid() or public.is_admin())
    )
  );

-- Strict per-user health & workout isolation policies
create policy "sessions_own" on public.workout_sessions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "sets_own" on public.workout_sets
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "measurements_own" on public.body_measurements
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "nutrition_own" on public.nutrition_logs
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "goals_own" on public.user_goals
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "water_own" on public.water_logs
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "notifications_own" on public.notifications
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- =====================================================================
-- 6. STORAGE BUCKETS (avatars & private progress photos)
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true), ('progress-photos', 'progress-photos', false)
on conflict (id) do nothing;

create policy "avatars_public_read" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "avatars_own_write" on storage.objects
  for insert with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "progress_photos_own_only" on storage.objects
  for all using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text);
