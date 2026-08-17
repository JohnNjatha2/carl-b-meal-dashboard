-- ============================================================================
-- CARL-B MEAL Dashboard — Seed: Real Indicators (placeholder structure)
-- Run this AFTER schema.sql, in Supabase SQL Editor -> New query -> Run.
-- ============================================================================
-- IMPORTANT — READ THIS FIRST:
-- Indicators must sit under an Output, which sits under an Outcome. Only
-- Result Areas and indicator/activity content were provided so far — no
-- real Outcomes or Outputs yet. This script creates ONE placeholder
-- Outcome and ONE placeholder Output per Result Area purely so the real
-- indicators below have somewhere to attach and can render in the app.
--
--   >>> These placeholder Outcomes/Outputs are NOT part of the real
--   >>> logframe. Replace them with the actual Outcome/Output wording
--   >>> (and re-point the indicators/activities to the right ones) as
--   >>> soon as that detail is available. Everything else below —
--   >>> the 11 indicators and 3 activities — is real CARL-B data.
--
-- 'achieved' is never set here or anywhere: it is always the live sum of
-- the entries table (see the indicator_achieved view in schema.sql).
-- ============================================================================

-- ---------- Step 1: one placeholder Outcome per Result Area ----------
insert into outcomes (result_area_id, name, sort_order)
select id, '[PLACEHOLDER OUTCOME — replace with real outcome wording]', 1
from result_areas
where name in (
  'Stronger Farmer Organisations',
  'Sustainable and Resilient Livelihoods',
  'Climate Change Mitigation, Adaptation and Biodiversity Conservation',
  'Food and Nutrition Security',
  'Advocacy'
);

-- ---------- Step 2: one placeholder Output per Outcome ----------
-- Codes PH-RA1..PH-RA5 are just unique anchors for this seed script to
-- find the right output below — replace with real output codes later
-- (e.g. 'OP1.1') once they're defined.
insert into outputs (outcome_id, code, name, sort_order)
select o.id, 'PH-RA1', '[PLACEHOLDER OUTPUT — replace with real output]', 1
from outcomes o join result_areas ra on ra.id = o.result_area_id
where ra.name = 'Stronger Farmer Organisations';

insert into outputs (outcome_id, code, name, sort_order)
select o.id, 'PH-RA2', '[PLACEHOLDER OUTPUT — replace with real output]', 1
from outcomes o join result_areas ra on ra.id = o.result_area_id
where ra.name = 'Sustainable and Resilient Livelihoods';

insert into outputs (outcome_id, code, name, sort_order)
select o.id, 'PH-RA3', '[PLACEHOLDER OUTPUT — replace with real output]', 1
from outcomes o join result_areas ra on ra.id = o.result_area_id
where ra.name = 'Climate Change Mitigation, Adaptation and Biodiversity Conservation';

insert into outputs (outcome_id, code, name, sort_order)
select o.id, 'PH-RA4', '[PLACEHOLDER OUTPUT — replace with real output]', 1
from outcomes o join result_areas ra on ra.id = o.result_area_id
where ra.name = 'Food and Nutrition Security';

insert into outputs (outcome_id, code, name, sort_order)
select o.id, 'PH-RA5', '[PLACEHOLDER OUTPUT — replace with real output]', 1
from outcomes o join result_areas ra on ra.id = o.result_area_id
where ra.name = 'Advocacy';

-- ============================================================================
-- Step 3: Real indicators, linked to their Result Area via the placeholder
-- output above. baseline/overall_target come straight from the logframe.
-- tracks_disaggregation is set true only where a real Adult/Youth x
-- Male/Female breakdown was given; otherwise false (the indicator counts
-- groups, hectares, organisations, events, or a score — not headcounts).
-- ============================================================================

-- Result Area 1 — Stronger Farmer Organisations
insert into indicators (output_id, name, definition, baseline, overall_target, unit, tracks_disaggregation)
select id, 'Rights-holders service satisfaction rating of FOs',
       null, 0, 0.8, 'rating score', false
from outputs where code = 'PH-RA1';

insert into indicators (output_id, name, definition, baseline, overall_target, unit, tracks_disaggregation)
select id, 'Farmers actively engaged in policy/budget accountability processes',
       'Target breakdown: 150 Adult Female, 50 Adult Male, 25 Youth Female, 25 Youth Male (total 250).',
       0, 250, 'farmers', true
from outputs where code = 'PH-RA1';

insert into indicators (output_id, name, definition, baseline, overall_target, unit, tracks_disaggregation)
select id, 'Farmer groups rated level 3+ on maturity and cohesion scale',
       null, 17, 40, 'groups', false
from outputs where code = 'PH-RA1';

-- Result Area 2 — Sustainable and Resilient Livelihoods
insert into indicators (output_id, name, definition, baseline, overall_target, unit, tracks_disaggregation)
select id, 'Proportion of target group reporting increased income',
       'Target is 25% of the 40 farmer groups.', 0, 25, 'percent', false
from outputs where code = 'PH-RA2';

insert into indicators (output_id, name, definition, baseline, overall_target, unit, tracks_disaggregation)
select id, 'Households with 3+ diversified income-generating activities',
       'Target is 30% of households (300 households).', 0, 30, 'percent', false
from outputs where code = 'PH-RA2';

-- Result Area 3 — Climate Change Mitigation, Adaptation & Biodiversity Conservation
insert into indicators (output_id, name, definition, baseline, overall_target, unit, tracks_disaggregation)
select id, 'Area (ha) under productive & sustainable agriculture with 3+ SALM practices',
       null, 21.36, 800, 'hectares', false
from outputs where code = 'PH-RA3';

insert into indicators (output_id, name, definition, baseline, overall_target, unit, tracks_disaggregation)
select id, 'Landscape area (ha) under restoration',
       null, 21.36, 500, 'hectares', false
from outputs where code = 'PH-RA3';

insert into indicators (output_id, name, definition, baseline, overall_target, unit, tracks_disaggregation)
select id, 'Technologies/innovations adopted at FO or group level',
       null, 0, 2, 'technologies', false
from outputs where code = 'PH-RA3';

insert into indicators (output_id, name, definition, baseline, overall_target, unit, tracks_disaggregation)
select id, 'Increase in farm productivity (crop/livestock selected)',
       null, 0, 0.3, 'index', false
from outputs where code = 'PH-RA3';

-- Result Area 4 — Food and Nutrition Security
insert into indicators (output_id, name, definition, baseline, overall_target, unit, tracks_disaggregation)
select id, 'Farmer organisations implementing food & nutrition security policies',
       null, 0, 1, 'organisations', false
from outputs where code = 'PH-RA4';

-- Result Area 5 — Advocacy
insert into indicators (output_id, name, definition, baseline, overall_target, unit, tracks_disaggregation)
select id, 'Dialogue sessions/platforms organised with duty bearers',
       null, 0, 10, 'events', false
from outputs where code = 'PH-RA5';

-- ============================================================================
-- Step 4: 3 sample activities under Result Area 1 (placeholder data —
-- replace with the full activity list later)
-- ============================================================================
insert into activities (output_id, name, status)
select id, '1-day group development training', 'Not started'
from outputs where code = 'PH-RA1';

insert into activities (output_id, name, status)
select id, 'Gender session cascade to farmer groups', 'Not started'
from outputs where code = 'PH-RA1';

insert into activities (output_id, name, status)
select id, 'Staff capacity building on GTA', 'In Progress'
from outputs where code = 'PH-RA1';

-- ============================================================================
-- Done. All 11 real indicators now exist with baseline/target set and
-- achieved = 0 (calculated live from entries, once logging starts).
-- The 3 activities above are placeholders for RA1 only — the full
-- activity list for all 5 result areas still needs to be supplied.
-- ============================================================================
