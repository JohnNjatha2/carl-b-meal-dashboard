-- ============================================================================
-- CARL-B MEAL Dashboard — Phase 1 additions
-- Run this AFTER schema.sql and seed_indicators.sql, in the Supabase SQL
-- Editor (New query -> paste -> Run).
-- ============================================================================

-- ---------- 1. Add last_entry_date to the achieved view ----------
-- Needed by the Home Dashboard's "needs attention" list (flags indicators
-- with no new entry in the last reporting period). Safe to re-run.
create or replace view indicator_achieved as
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
  end as pct_of_target,
  max(e.entry_date) as last_entry_date
from indicators i
left join entries e on e.indicator_id = i.id
group by i.id;

-- ---------- 1b. Let every signed-in user see who logged an entry ----------
-- The original schema only let people read their own profile row (plus
-- project_staff reading everyone's). That silently blanks out "logged by
-- <name>" on the Indicator Detail entry list for anyone who isn't
-- project_staff or the entry's own author. Names/roles aren't sensitive
-- here, so open read access to all signed-in users. (Postgres RLS
-- policies are OR'd together, so this adds to, not replaces, the
-- existing policies.)
create policy "profiles: all roles read" on profiles
  for select using (auth.role() = 'authenticated');

-- ---------- 2. Activity <-> Indicator links (many-to-many) ----------
-- Lets the Activity Tracker show "this activity feeds these indicators".
create table if not exists activity_indicators (
  activity_id uuid not null references activities(id) on delete cascade,
  indicator_id uuid not null references indicators(id) on delete cascade,
  primary key (activity_id, indicator_id)
);

alter table activity_indicators enable row level security;

create policy "activity_indicators: all roles read" on activity_indicators
  for select using (auth.role() = 'authenticated');
create policy "activity_indicators: project_staff writes" on activity_indicators
  for all using (public.current_role() = 'project_staff');

-- Placeholder linking: the 3 RA1 activities seeded earlier are linked to
-- all 3 RA1 indicators, since no real activity-to-indicator mapping has
-- been supplied yet.
--   >>> Replace this with the real mapping once you know which activity
--   >>> feeds which indicator — it will very likely not be "all of them".
insert into activity_indicators (activity_id, indicator_id)
select a.id, i.id
from activities a
join outputs o on o.id = a.output_id and o.code = 'PH-RA1'
join indicators i on i.output_id = o.id
on conflict do nothing;

-- ---------- 3. Issues / Risks ----------
create type issue_status as enum ('Open', 'Resolved');

create table if not exists issues (
  id uuid primary key default uuid_generate_v4(),
  description text not null,
  owner text,
  status issue_status not null default 'Open',
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

alter table issues enable row level security;

-- Everyone signed in can read the issues list; only project_staff can
-- add or update entries, matching "project staff can add a short flag".
create policy "issues: all roles read" on issues
  for select using (auth.role() = 'authenticated');
create policy "issues: project_staff writes" on issues
  for all using (public.current_role() = 'project_staff');

-- ============================================================================
-- Done.
-- ============================================================================
