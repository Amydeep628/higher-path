-- Higher Path database schema.
-- Run this once in the Supabase SQL editor (Dashboard > SQL Editor > New query > paste > Run).
-- It is safe to run again: every statement only creates what is missing.
--
-- Row level security is switched on for every table with no policies, so the public
-- Supabase API (anon key) can read or write nothing. Only the Netlify functions, which
-- connect with the database connection string, can use these tables.

create table if not exists schools (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (length(name) between 2 and 150),
  logo_url text check (logo_url is null or logo_url ~ '^https://'),
  access_hash text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  school_slug text not null references schools(slug),
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  name text not null,
  grade int not null check (grade between 8 and 12),
  city text not null,
  email text,
  intent text not null check (intent in ('High', 'Medium', 'Low')),
  score int not null,
  destinations text[] not null default '{}',
  profile jsonb not null,
  consent text not null,
  consented_at timestamptz not null default now(),
  source text not null default 'school',
  status text not null default 'new' check (status in ('new', 'contacted', 'counselling', 'applied', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_slug, mobile)
);
create index if not exists leads_school_idx on leads (school_slug);
create index if not exists leads_intent_idx on leads (intent, created_at desc);

create table if not exists handoffs (
  lead_id uuid primary key references leads(id) on delete cascade,
  kind text not null check (kind in ('callback', 'booking')),
  slot timestamptz unique,
  created_at timestamptz not null default now()
);

-- Results from the free tools (cost estimator, eligibility checker, explorer, and so on).
-- Soft interest signals that help counsellors prepare and that feed the intent score.
create table if not exists lead_signals (
  id bigint generated always as identity primary key,
  lead_id uuid not null references leads(id) on delete cascade,
  tool text not null,
  summary jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists lead_signals_lead_idx on lead_signals (lead_id, created_at desc);

create table if not exists student_plans (
  lead_id uuid primary key references leads(id) on delete cascade,
  data jsonb not null default '{}'
);

-- Sample marksheets are small (5 MB cap) and rare, so they live in the database
-- rather than in a separate storage bucket. This keeps setup to one service.
create table if not exists marksheets (
  lead_id uuid primary key references leads(id) on delete cascade,
  filename text not null,
  content_type text not null,
  data bytea not null,
  created_at timestamptz not null default now()
);

create table if not exists reminders (
  endpoint text primary key,
  auth text not null,
  subscription jsonb not null,
  school_slug text not null,
  locale text not null default 'en',
  due timestamptz not null,
  expires timestamptz not null
);
create index if not exists reminders_due_idx on reminders (due);

-- Recent sign-in failures and OTP sends, used for rate limits (protects SMS spend and access codes).
create table if not exists rate_events (
  id bigint generated always as identity primary key,
  scope text not null,
  created_at timestamptz not null default now()
);
create index if not exists rate_events_scope_idx on rate_events (scope, created_at);

alter table schools enable row level security;
alter table leads enable row level security;
alter table handoffs enable row level security;
alter table student_plans enable row level security;
alter table lead_signals enable row level security;
alter table marksheets enable row level security;
alter table reminders enable row level security;
alter table rate_events enable row level security;

-- A view for the internal team: open it in Supabase Table Editor and use Export to CSV.
create or replace view lead_queue as
  select l.created_at, l.intent, l.score, l.status, s.name as school, l.name, l.mobile, l.email,
         l.grade, l.city, array_to_string(l.destinations, ', ') as destinations,
         l.profile->>'course' as course, l.profile->>'timeline' as timeline,
         l.profile->>'budget' as budget, l.profile->>'funding' as funding,
         l.profile->>'passport' as passport, h.kind as handoff, h.slot as booked_slot, l.source,
         (select string_agg(distinct g.tool, ', ') from lead_signals g where g.lead_id = l.id) as tools_used
  from leads l
  join schools s on s.slug = l.school_slug
  left join handoffs h on h.lead_id = l.id
  order by case l.intent when 'High' then 0 when 'Medium' then 1 else 2 end, l.created_at desc;
alter view lead_queue set (security_invoker = true);

-- ===== Higher Path for Schools: Career Discovery Programme =====

-- Staff accounts. The principal signs in with the school's access code; teachers and counsellors get their own code.
create table if not exists staff (
  id uuid primary key default gen_random_uuid(),
  school_slug text not null references schools(slug),
  name text not null check (length(name) between 2 and 100),
  role text not null check (role in ('teacher', 'counsellor', 'principal')),
  login text not null check (login ~ '^[a-z0-9-]{3,40}$'),
  access_hash text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (school_slug, login)
);

-- A class section such as 10B. Students join with its code.
create table if not exists sections (
  id uuid primary key default gen_random_uuid(),
  school_slug text not null references schools(slug),
  grade int not null check (grade between 8 and 12),
  name text not null check (name ~ '^[A-Za-z0-9 -]{1,12}$'),
  stream text check (stream is null or stream in ('pcm', 'pcb', 'com', 'hum')),
  join_code text not null unique check (join_code ~ '^[A-Z0-9]{6}$'),
  teacher_id uuid references staff(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (school_slug, grade, name)
);

create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  school_slug text not null references schools(slug),
  section_id uuid references sections(id) on delete set null,
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  name text not null check (length(name) between 2 and 100),
  grade int not null check (grade between 8 and 12),
  board text not null default 'cbse',
  parent_mobile text check (parent_mobile is null or parent_mobile ~ '^[6-9][0-9]{9}$'),
  parent_name text,
  city text,
  consent text not null,
  last_active timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (school_slug, mobile)
);
create index if not exists students_section_idx on students (section_id);
create index if not exists students_parent_idx on students (parent_mobile);

create table if not exists future_cards (
  id bigint generated always as identity primary key,
  student_id uuid not null references students(id) on delete cascade,
  code text not null,
  title text not null,
  careers text[] not null default '{}',
  scores jsonb not null default '{}',
  created_at timestamptz not null default now()
);
alter table future_cards add column if not exists hobbies text[] not null default '{}';
create index if not exists future_cards_student_idx on future_cards (student_id, created_at desc);

create table if not exists quest_progress (
  student_id uuid not null references students(id) on delete cascade,
  quest_key text not null,
  answers jsonb not null default '[]',
  xp int not null default 0,
  completed_at timestamptz not null default now(),
  primary key (student_id, quest_key)
);

create table if not exists saved_careers (
  student_id uuid not null references students(id) on delete cascade,
  career text not null,
  created_at timestamptz not null default now(),
  primary key (student_id, career)
);

create table if not exists marks (
  id bigint generated always as identity primary key,
  student_id uuid not null references students(id) on delete cascade,
  exam text not null,
  board text not null,
  subjects jsonb not null,
  percent numeric(5, 2) not null,
  created_at timestamptz not null default now()
);
create index if not exists marks_student_idx on marks (student_id, created_at desc);

create table if not exists milestones (
  student_id uuid not null references students(id) on delete cascade,
  milestone text not null,
  choice text,
  counsellor_id uuid references staff(id) on delete set null,
  counsellor_at timestamptz,
  parent_at timestamptz,
  primary key (student_id, milestone)
);

create table if not exists counsellor_notes (
  id bigint generated always as identity primary key,
  student_id uuid not null references students(id) on delete cascade,
  staff_id uuid references staff(id) on delete set null,
  note text not null check (length(note) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- Students and parents asking for a session with a Higher Path career counsellor (the B2C lead).
create table if not exists counselling_requests (
  id bigint generated always as identity primary key,
  student_id uuid not null references students(id) on delete cascade,
  requested_by text not null check (requested_by in ('student', 'parent')),
  topic text not null,
  preferred text,
  status text not null default 'new' check (status in ('new', 'contacted', 'booked', 'paid', 'closed')),
  created_at timestamptz not null default now()
);
create index if not exists counselling_requests_student_idx on counselling_requests (student_id);

-- Students who come straight to Higher Path (not through a school link) belong to this school.
-- Its access code cannot be used to sign in.
insert into schools (slug, name, access_hash) values ('direct', 'Higher Path', 'disabled') on conflict (slug) do nothing;

alter table counselling_requests enable row level security;
alter table staff enable row level security;
alter table sections enable row level security;
alter table students enable row level security;
alter table future_cards enable row level security;
alter table quest_progress enable row level security;
alter table saved_careers enable row level security;
alter table marks enable row level security;
alter table milestones enable row level security;
alter table counsellor_notes enable row level security;
