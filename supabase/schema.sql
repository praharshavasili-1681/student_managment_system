-- Student Management System schema. Safe to re-run.
create extension if not exists "pgcrypto";

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  email text not null unique,
  phone text,
  date_of_birth date,
  grade_level text,
  status text not null default 'active' check (status in ('active','inactive','graduated')),
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  credits int not null default 3 check (credits > 0),
  instructor text,
  created_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  grade text,
  enrolled_at timestamptz not null default now(),
  unique (student_id, course_id)
);

create index if not exists enrollments_student_idx on public.enrollments(student_id);
create index if not exists enrollments_course_idx on public.enrollments(course_id);

-- Row Level Security: only signed-in users can touch data.
alter table public.students enable row level security;
alter table public.courses enable row level security;
alter table public.enrollments enable row level security;

do $$
declare t text;
begin
  foreach t in array array['students','courses','enrollments'] loop
    execute format('drop policy if exists "auth full access" on public.%I', t);
    execute format(
      'create policy "auth full access" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Sample data
insert into public.students (first_name,last_name,email,phone,grade_level,status) values
  ('Aarav','Sharma','aarav@example.com','9876543210','10','active'),
  ('Priya','Nair','priya@example.com','9876543211','11','active'),
  ('Karthik','Raja','karthik@example.com','9876543212','12','graduated')
on conflict (email) do nothing;

insert into public.courses (code,name,credits,instructor) values
  ('MTH101','Mathematics',4,'Dr. Meena'),
  ('SCI101','Science',3,'Mr. Arun'),
  ('ENG101','English',2,'Ms. Lakshmi')
on conflict (code) do nothing;
