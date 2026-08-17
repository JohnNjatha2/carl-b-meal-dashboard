-- ============================================================================
-- CARL-B MEAL Dashboard — Database Schema
-- Run this whole file once in Supabase: Dashboard -> SQL Editor -> New query
-- ============================================================================
-- Data model (5 linked levels, matches the project logframe):
--   RESULT AREA -> OUTCOME -> OUTPUT -> ACTIVITY
--                                    -> INDICATOR -> ENTRY
--
-- Golden rule: an indicator's "achieved" number is ALWAYS the sum of its
-- entries. It is never stored or typed directly — see the
-- indicator_achieved view near the bottom.
-- ============================================================================

-- ---------- Extensions ----------
create extension if not exists "uuid-ossp";

-- ---------- Enums ----------
create type user_role as enum ('field_staff', 'project_staff', 'board');
create type activity_status as enum ('Not started', 'In Progress', 'Completed');

-- ---------- Profiles (extends Supabase auth.users with a role) ----------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role user_role not null default 'field_staff',
  created_at timestamptz not null default now()
);

-- Automatically create a profile row whenever someone signs up.
-- Role defaults to field_staff; a project_staff user (or you, via the
-- Supabase Table Editor) can change it afterwards.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'field_staff')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Helper used inside RLS policies below so policies never have to query
-- "profiles" directly from within a "profiles" policy (that causes
-- infinite recursion). security definer lets it bypass RLS safely.
create or replace function public.current_role()
returns user_role
language sql
security definer set search_path = public
stable
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- ---------- Result Areas (5 fixed top-level themes) ----------
create table result_areas (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  sort_order int not null
);

-- ---------- Outcomes (1-3 per result area) ----------
create table outcomes (
  id uuid primary key default uuid_generate_v4(),
  result_area_id uuid not null references result_areas(id) on delete cascade,
  name text not null,
  sort_order int not null default 0
);

-- ---------- Outputs (1+ per outcome, e.g. code 'OP1.1') ----------
create table outputs (
  id uuid primary key default uuid_generate_v4(),
  outcome_id uuid not null references outcomes(id) on delete cascade,
  code text not null,
  name text not null,
  sort_order int not null default 0
);

-- ---------- Activities (1+ per output) ----------
create table activities (
  id uuid primary key default uuid_generate_v4(),
  output_id uuid not null references outputs(id) on delete cascade,
  name text not null,
  status activity_status not null default 'Not started',
  planned_quarter int check (planned_quarter between 1 and 4),
  planned_year int,
  created_at timestamptz not null default now()
);

-- ---------- Indicators (1+ per output) ----------
create table indicators (
  id uuid primary key default uuid_generate_v4(),
  output_id uuid not null references outputs(id) on delete cascade,
  name text not null,                    -- plain-language name, e.g.
                                          -- "Farmers using water conservation technologies"
  definition text,
  baseline numeric,
  overall_target numeric not null default 0,
  year1_target numeric,
  year2_target numeric,
  year3_target numeric,
  unit text not null default 'people',
  tracks_disaggregation boolean not null default true, -- adult/youth x male/female split
  means_of_verification text,
  responsible_role text,                 -- free text, e.g. "MEAL Officer"
  created_at timestamptz not null default now()
);

-- ---------- Entries (many per indicator — the raw logged data) ----------
create table entries (
  id uuid primary key default uuid_generate_v4(),
  indicator_id uuid not null references indicators(id) on delete cascade,
  entry_date date not null default current_date,
  location text,                         -- e.g. ward or farmer group location
  farmer_group text,
  adult_female int not null default 0 check (adult_female >= 0),
  adult_male int not null default 0 check (adult_male >= 0),
  youth_female int not null default 0 check (youth_female >= 0),
  youth_male int not null default 0 check (youth_male >= 0),
  notes text,
  submitted_by uuid references profiles(id),
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

-- Convenience total per entry
alter table entries add column total int
  generated always as (adult_female + adult_male + youth_female + youth_male) stored;

-- ---------- THE GOLDEN VIEW ----------
-- "Achieved so far" per indicator = sum of its entries. Never typed by hand.
-- Later screens (Home Dashboard, Indicators) read from this view, not from
-- a stored number on the indicators table.
create view indicator_achieved as
select
  i.id as indicator_id,
  i.output_id,
  i.name,
  i.unit,
  i.overall_target,
  i.year1_target,
  i.year2_target,
  i.year3_target,
  coalesce(sum(e.total), 0) as achieved_total,
  coalesce(sum(e.adult_female), 0) as achieved_adult_female,
  coalesce(sum(e.adult_male), 0) as achieved_adult_male,
  coalesce(sum(e.youth_female), 0) as achieved_youth_female,
  coalesce(sum(e.youth_male), 0) as achieved_youth_male,
  count(e.id) as entry_count,
  count(e.id) filter (where e.verified) as verified_entry_count,
  case
    when i.overall_target > 0
      then round(coalesce(sum(e.total), 0)::numeric / i.overall_target * 100, 1)
    else null
  end as pct_of_target
from indicators i
left join entries e on e.indicator_id = i.id
group by i.id;

-- ============================================================================
-- Seed the 5 fixed Result Areas
-- ============================================================================
insert into result_areas (name, sort_order) values
  ('Stronger Farmer Organisations', 1),
  ('Sustainable and Resilient Livelihoods', 2),
  ('Climate Change Mitigation, Adaptation and Biodiversity Conservation', 3),
  ('Food and Nutrition Security', 4),
  ('Advocacy', 5);

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table profiles enable row level security;
alter table result_areas enable row level security;
alter table outcomes enable row level security;
alter table outputs enable row level security;
alter table activities enable row level security;
alter table indicators enable row level security;
alter table entries enable row level security;

-- Profiles: everyone can see their own profile; project_staff can see everyone
-- (needed to show "submitted by" names and manage roles).
create policy "profiles: read own" on profiles
  for select using (auth.uid() = id);
create policy "profiles: project_staff read all" on profiles
  for select using (public.current_role() = 'project_staff');
create policy "profiles: project_staff update roles" on profiles
  for update using (public.current_role() = 'project_staff');

-- Logframe structure (result_areas / outcomes / outputs / indicators):
-- all three signed-in roles can READ (everyone needs to see targets and
-- structure). Only project_staff can WRITE — they own the logframe setup.
create policy "structure: all roles read result_areas" on result_areas
  for select using (auth.role() = 'authenticated');
create policy "structure: project_staff writes result_areas" on result_areas
  for all using (public.current_role() = 'project_staff');

create policy "structure: all roles read outcomes" on outcomes
  for select using (auth.role() = 'authenticated');
create policy "structure: project_staff writes outcomes" on outcomes
  for all using (public.current_role() = 'project_staff');

create policy "structure: all roles read outputs" on outputs
  for select using (auth.role() = 'authenticated');
create policy "structure: project_staff writes outputs" on outputs
  for all using (public.current_role() = 'project_staff');

create policy "structure: all roles read indicators" on indicators
  for select using (auth.role() = 'authenticated');
create policy "structure: project_staff writes indicators" on indicators
  for all using (public.current_role() = 'project_staff');

-- Activities: everyone reads; field_staff and project_staff can update
-- status (they're the ones doing/tracking the work); only project_staff
-- can create or delete activities.
create policy "activities: all roles read" on activities
  for select using (auth.role() = 'authenticated');
create policy "activities: project_staff full write" on activities
  for all using (public.current_role() = 'project_staff');
create policy "activities: field_staff can update status" on activities
  for update using (public.current_role() = 'field_staff');

-- Entries: field_staff can insert their own entries and read all entries
-- (so they can see group progress); project_staff can do everything
-- including verifying; board is read-only, enforced simply by giving
-- board no insert/update/delete policy at all.
create policy "entries: all roles read" on entries
  for select using (auth.role() = 'authenticated');
create policy "entries: field_staff insert own" on entries
  for insert with check (
    public.current_role() = 'field_staff' and submitted_by = auth.uid()
  );
create policy "entries: project_staff full write" on entries
  for all using (public.current_role() = 'project_staff');
create policy "entries: field_staff update own unverified" on entries
  for update using (
    public.current_role() = 'field_staff'
    and submitted_by = auth.uid()
    and verified = false
  );

-- ============================================================================
-- Done. Next: create your 3 test users in Supabase Auth, then set each
-- one's role in the profiles table (see SETUP.md, step 5).
-- ============================================================================
