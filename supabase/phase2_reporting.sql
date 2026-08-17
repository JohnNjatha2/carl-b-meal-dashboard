-- ============================================================================
-- CARL-B MEAL Dashboard — Phase 2 additions (reporting)
-- Run this AFTER schema.sql, seed_indicators.sql, and phase1_additions.sql.
-- ============================================================================

-- ---------- Edit history / audit trail ----------
-- When an entry is corrected, the ORIGINAL values and the NEW values are
-- both stored here — the entries row itself is updated (so live totals
-- stay correct), but nothing is silently overwritten: this table keeps
-- the full before/after record, who made the change, and when.
create table if not exists entry_edit_history (
  id uuid primary key default uuid_generate_v4(),
  entry_id uuid not null references entries(id) on delete cascade,
  edited_by uuid references profiles(id),
  edited_at timestamptz not null default now(),
  previous_values jsonb not null,
  new_values jsonb not null,
  reason text
);

alter table entry_edit_history enable row level security;

-- Anyone signed in can see the audit trail (transparency); only
-- project_staff can create a correction record, matching who is allowed
-- to correct entries in this phase.
create policy "entry_edit_history: all roles read" on entry_edit_history
  for select using (auth.role() = 'authenticated');
create policy "entry_edit_history: project_staff insert" on entry_edit_history
  for insert with check (public.current_role() = 'project_staff');

-- Helpful index for pulling an indicator's entry history quickly.
create index if not exists idx_entry_edit_history_entry_id on entry_edit_history(entry_id);
create index if not exists idx_entries_entry_date on entries(entry_date);

-- ============================================================================
-- Done.
-- ============================================================================
