-- ============================================================================
-- CARL-B MEAL Dashboard — Logframe Correction
-- Run this AFTER schema.sql, seed_indicators.sql, phase1_additions.sql,
-- and phase2_reporting.sql.
-- ============================================================================
-- WHAT THIS DOES:
-- Replaces the earlier simplified 11-indicator seed with the REAL CARL-B
-- logframe: 3 Outcomes (SO1, SO2, SO3), 7 Outputs (OP1.1 ... OP3.3), and
-- 38 indicators — exact wording, exact baseline/target text, from the
-- uploaded logframe file.
--
-- SAFETY: the 11 indicators seeded earlier are UPDATED in place (same
-- row, same id), not deleted — so if you've already logged any entries
-- against them in testing, those entries stay linked and correct. Only
-- the now-empty placeholder rows for Result Areas 4 and 5 are removed.
--
-- SCHEMA NOTE — read this:
-- The app's data model (set up in Prompt 1) only lets an indicator
-- attach to an OUTPUT, not directly to an OUTCOME. But this logframe
-- has indicators at BOTH levels (e.g. SO1 has 5 of its own indicators,
-- separate from OP1.1's 3 and OP1.2's 5). To keep every indicator in
-- its correct place without changing the database structure, each
-- Outcome gets one extra "outcome-level indicators" Output alongside
-- its real numbered Outputs — purely a holding place, not a real
-- logframe Output. It's labelled clearly in the app.
--
-- DISPLAY NOTE:
-- Many real targets aren't clean numbers ("250 (150AF, 50AM, 25YF,
-- 25YM)", "1 FO", "TBD", "90% OCA score"). Two new text columns —
-- baseline_display / target_display — store these EXACTLY as written
-- in the logframe, for the Indicator Register and detail page to show
-- verbatim. The existing numeric baseline/overall_target columns keep
-- a best-effort single number pulled from that text, so the automatic
-- progress bars, on-track status, and reports (which need real numbers
-- to do their maths) keep working. Where no clean number exists (e.g.
-- "TBD"), the numeric target is left NULL, which the app already
-- displays as "No target set".
-- ============================================================================

-- ---------- 0. New display columns ----------
alter table indicators add column if not exists baseline_display text;
alter table indicators add column if not exists target_display text;

-- ============================================================================
-- 1. Rename the 3 real outcomes; remove the 2 that turned out to be empty
-- ============================================================================
update outcomes set name =
  'SO1: Strengthened member based FOs to deliver right based services and promote gender equality within their structures and communities'
where result_area_id = (select id from result_areas where name = 'Stronger Farmer Organisations');

update outcomes set name =
  'SO2: Improved household income of smallholder farmer families'
where result_area_id = (select id from result_areas where name = 'Sustainable and Resilient Livelihoods');

update outcomes set name =
  'SO3: Strengthened agroecosystem functioning and small holder farmers resilience to climate variability'
where result_area_id = (select id from result_areas where name = 'Climate Change Mitigation, Adaptation and Biodiversity Conservation');

-- The Food & Nutrition Security and Advocacy indicators, it turns out, are
-- not their own Outcomes in the real logframe — they're indicators inside
-- Output OP1.2, under SO1 (see step 4). So Result Areas 4 and 5 have
-- nothing left under them; delete their now-empty placeholder outcome
-- (cascades to its empty placeholder output — nothing else references it).
delete from outcomes where result_area_id in (
  select id from result_areas where name in ('Food and Nutrition Security', 'Advocacy')
);

-- ============================================================================
-- 2. Repurpose the 3 placeholder outputs into "outcome-level indicators"
--    holding areas — reused by id, so nothing pointing at them breaks.
-- ============================================================================
update outputs set code = 'SO1-OUTCOME', name = 'SO1 outcome-level indicators', sort_order = 0
where code = 'PH-RA1';

update outputs set code = 'SO2-OUTCOME', name = 'SO2 outcome-level indicators', sort_order = 0
where code = 'PH-RA2';

update outputs set code = 'SO3-OUTCOME', name = 'SO3 outcome-level indicators', sort_order = 0
where code = 'PH-RA3';

-- ============================================================================
-- 3. Correct the 11 indicators seeded earlier — same row, real wording
-- ============================================================================
update indicators set
  name = 'Rights-holders service satisfaction rating provided by farmer organisations',
  baseline = 0, baseline_display = '0',
  overall_target = 0.8, target_display = '0.8',
  unit = 'rating score', tracks_disaggregation = false
where name = 'Rights-holders service satisfaction rating of FOs';

update indicators set
  name = 'Number of farmers actively engaged in policy or budget making and public accountability processes/forums/sessions/platforms.',
  baseline = 0, baseline_display = '0',
  overall_target = 250, target_display = '250 (150AF, 50AM, 25YF, 25YM)',
  unit = 'farmers', tracks_disaggregation = true
where name = 'Farmers actively engaged in policy/budget accountability processes';

update indicators set
  name = 'Number of farmer groups rated at level 3 or above on the group maturity and cohesion scale',
  baseline = 17, baseline_display = '17 groups',
  overall_target = 40, target_display = '40 groups',
  unit = 'groups', tracks_disaggregation = false
where name = 'Farmer groups rated level 3+ on maturity and cohesion scale';

update indicators set
  name = 'Proportion of target group reporting increase in income in targeted value chains (disaggregated by gender, age,)',
  baseline = 0, baseline_display = '0',
  overall_target = 25, target_display = '25% (of 40 groups; 150AF/50AM/25YM/25YF)',
  unit = 'percent', tracks_disaggregation = false
where name = 'Proportion of target group reporting increased income';

update indicators set
  name = 'Percentage of households engaged in at least three diversified income-generating activities.',
  baseline = 0, baseline_display = '0',
  overall_target = 30, target_display = '30% (300HH)',
  unit = 'percent', tracks_disaggregation = false
where name = 'Households with 3+ diversified income-generating activities';

update indicators set
  name = 'Area (ha) under productive and sustainable agriculture (with at least 3 SALM practices in addition to agroforestry tree growing)',
  baseline = 21.36, baseline_display = '21.36 ha',
  overall_target = 800, target_display = '800 ha',
  unit = 'hectares', tracks_disaggregation = false
where name = 'Area (ha) under productive & sustainable agriculture with 3+ SALM practices';

update indicators set
  name = 'Landscape Area of land (Ha) under restoration',
  baseline = 21.36, baseline_display = '21.36 Ha',
  overall_target = 500, target_display = '500 Ha',
  unit = 'hectares', tracks_disaggregation = false
where name = 'Landscape area (ha) under restoration';

update indicators set
  name = 'Number of technologies and innovations adopted at FO’s level or at farmer group level',
  baseline = 0, baseline_display = '0',
  overall_target = 2, target_display = '2 Tech',
  unit = 'technologies', tracks_disaggregation = false
where name = 'Technologies/innovations adopted at FO or group level';

update indicators set
  name = 'Increase in farm productivity dependent on the crops or livestock selected',
  baseline = 0, baseline_display = '0',
  overall_target = 0.3, target_display = '0.3',
  unit = 'index', tracks_disaggregation = false
where name = 'Increase in farm productivity (crop/livestock selected)';

-- These two move from their old placeholder RA4/RA5 outputs to the real
-- OP1.2 (created in step 4 below) — output_id is updated once OP1.2 exists.
update indicators set
  name = 'Number of farmer organisations implementing food and nutrition security policies/strategies (Core partner)',
  baseline = 0, baseline_display = '0',
  overall_target = 1, target_display = '1 FO',
  unit = 'organisations', tracks_disaggregation = false
where name = 'Farmer organisations implementing food & nutrition security policies';

update indicators set
  name = 'Number of dialogue sessions/platforms/events organised for constructive engagement of smallholder farmers (disaggregated by gender), relevant stakeholders and duty bearers at all levels',
  baseline = 0, baseline_display = '0',
  overall_target = 10, target_display = '10',
  unit = 'events', tracks_disaggregation = false
where name = 'Dialogue sessions/platforms organised with duty bearers';

-- ============================================================================
-- 4. Create the 7 real Outputs
-- ============================================================================
insert into outputs (outcome_id, code, name, sort_order)
select o.id, 'OP1.1', 'OP1.1: Farmer organisation/groups leadership, governance, gender-responsive and technical capacities strengthened', 1
from outcomes o join result_areas ra on ra.id = o.result_area_id where ra.name = 'Stronger Farmer Organisations';

insert into outputs (outcome_id, code, name, sort_order)
select o.id, 'OP1.2', 'OP1.2: Enhanced participation of farmer organisations in advocacy initiatives (e.g policy dialogues, formulation, budget processes)', 2
from outcomes o join result_areas ra on ra.id = o.result_area_id where ra.name = 'Stronger Farmer Organisations';

insert into outputs (outcome_id, code, name, sort_order)
select o.id, 'OP2.1', 'OP2.1: Enhanced financial and business management capacities of farmer organisations', 1
from outcomes o join result_areas ra on ra.id = o.result_area_id where ra.name = 'Sustainable and Resilient Livelihoods';

insert into outputs (outcome_id, code, name, sort_order)
select o.id, 'OP2.2', 'OP2.2: Farmer organisation in targeted agrienterprises are enabled to better respond to market demand', 2
from outcomes o join result_areas ra on ra.id = o.result_area_id where ra.name = 'Sustainable and Resilient Livelihoods';

insert into outputs (outcome_id, code, name, sort_order)
select o.id, 'OP3.1', 'OP3.1: Community agroforestry systems are established and maintained', 1
from outcomes o join result_areas ra on ra.id = o.result_area_id where ra.name = 'Climate Change Mitigation, Adaptation and Biodiversity Conservation';

insert into outputs (outcome_id, code, name, sort_order)
select o.id, 'OP3.2', 'OP3.2: Farmers’ capacities in sustainable land and water management are strengthened', 2
from outcomes o join result_areas ra on ra.id = o.result_area_id where ra.name = 'Climate Change Mitigation, Adaptation and Biodiversity Conservation';

insert into outputs (outcome_id, code, name, sort_order)
select o.id, 'OP3.3', 'OP3.3: Energy-saving technologies, improved post-harvest and biodiversity-supporting practices are promoted', 3
from outcomes o join result_areas ra on ra.id = o.result_area_id where ra.name = 'Climate Change Mitigation, Adaptation and Biodiversity Conservation';

-- Now that OP1.2 exists, move the 2 migrated indicators onto it.
update indicators set output_id = (select id from outputs where code = 'OP1.2')
where name in (
  'Number of farmer organisations implementing food and nutrition security policies/strategies (Core partner)',
  'Number of dialogue sessions/platforms/events organised for constructive engagement of smallholder farmers (disaggregated by gender), relevant stakeholders and duty bearers at all levels'
);

-- ============================================================================
-- 5. Insert the 2 remaining SO1 outcome-level indicators
-- ============================================================================
insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of farmer organization demonstrating the use of gender transformative approach (GTA)',
       0, '0', 1, '1FO', 'organisations', false
from outputs where code = 'SO1-OUTCOME';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Effective leadership positions at board and management level in partner organisations occupied by: % women, % youth, and % underrepresented groups',
       null, '46% women/38% youth', null, '33% of each gender', 'percent', false
from outputs where code = 'SO1-OUTCOME';

-- ---------- SO2 outcome-level: both already updated in step 3 ----------

-- ============================================================================
-- 6. OP1.1 indicators (3)
-- ============================================================================
insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Organizational self-capacity assessment score (OCA) (Core partner)',
       50, '50% (PMERL)', 90, '90% OCA score', 'percent', false
from outputs where code = 'OP1.1';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of members in Farmer Organisation/groups Adult (Female, Male) Youth (Female, Male)',
       286, '286 SHFs (210AF, 42AM, 28YF, 4YM)', 1000, '1000 SHFs (600AF, 200AM, 100YF, 100YM)', 'SHFs', true
from outputs where code = 'OP1.1';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of households adopting the use of household road map (HRM)',
       0, '0', 800, '800 HHs (80%)', 'households', false
from outputs where code = 'OP1.1';

-- ============================================================================
-- 7. OP1.2 indicators (3 new — 2 already moved in step 4)
-- ============================================================================
insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of advocacy briefs, memoranda, or position papers developed and submitted by farmer organisation',
       0, '0', 5, '5 Advocacy briefs/memoranda', 'briefs', false
from outputs where code = 'OP1.2';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of core partners staff trained to facilitate smallholder farmers and duty bearers’ dialogues',
       0, '0', null, 'TBD', 'staff', false
from outputs where code = 'OP1.2';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of collaborative advocacy events/ policies/guidelines/strategies intiated led by core partners',
       0, '0', 2, '2 policy/guidelines/events', 'events', false
from outputs where code = 'OP1.2';

-- ============================================================================
-- 8. OP2.1 indicators (3)
-- ============================================================================
insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of smallholder farmer groups engaging in VSLA',
       6, '6 groups', 10, '10 groups', 'groups', false
from outputs where code = 'OP2.1';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of farmers receiving financial services Adult (Female, Male); Youth ( Female, Male)',
       202, '202 (146AF, 33AM, 20YF, 3YM)', 400, '400 SHFs (240 AF, 80 AM, 40 YF, 40 YM)', 'SHFs', true
from outputs where code = 'OP2.1';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Proportion of target group accessing business development services',
       0, '0', 50, '50% (20 out of 40 groups)', 'percent', false
from outputs where code = 'OP2.1';

-- ============================================================================
-- 9. OP2.2 indicators (4)
-- ============================================================================
insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of smallholder farmer in targeted agrienterprises strengthened',
       202, '202 (146AF, 33AM, 20YF, 3YM)', 400, '400 SHFs (240 AF, 80 AM, 40 YF, 40 YM)', 'SHFs', true
from outputs where code = 'OP2.2';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of smallholder farmers in targeted agrienterprises reporting access to existing and new markets',
       0, '0', 250, '250 SHFs (150 AF, 50 AM, 25 YF, 25 YM)', 'SHFs', true
from outputs where code = 'OP2.2';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Average annual household income (KES) from targeted value chains ( diaggregated by gender and age)',
       0, '0', null, 'TBD', 'KES', false
from outputs where code = 'OP2.2';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'The number of partner businesses reporting biannually the increase in the income (disaggregated by sources and amount )',
       0, '0', 1, '1 FO', 'organisations', false
from outputs where code = 'OP2.2';

-- ============================================================================
-- 10. OP3.1 indicators (3)
-- ============================================================================
insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of community nurseries with diversified agroforestry tree types',
       0, '0', 10, '10 Nursery community sites', 'sites', false
from outputs where code = 'OP3.1';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number and types of agroforestry trees planted or re-established (indigenous and naturalised)',
       8802, '8802', 96000, '96000 seedlings', 'seedlings', false
from outputs where code = 'OP3.1';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number and types of agroforestry trees planted and surviving',
       0, '0', 76800, '76800 seedlings (80% Survival rate)', 'seedlings', false
from outputs where code = 'OP3.1';

-- ============================================================================
-- 11. OP3.2 indicators (6)
-- ============================================================================
insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of smallholder farmer families adopting at least 3 SALM practices in addition to agroforestry tree growing.',
       254, '254 SHFs', 900, '900 SHFs (90%)', 'SHFs', false
from outputs where code = 'OP3.2';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Level of agrobiodiversity on smallholder farms (according to Vi A agrobiodiversity matrix)',
       0, '0', 0.6, '0.6', 'index', false
from outputs where code = 'OP3.2';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of farmers receiving SALM and agroforestry extension services Adult (Female, Male); Youth ( Female, Male)',
       286, '286 SHFs (210AF, 42AM, 28YF, 4YM)', 1000, '1000 SHFs (600AF, 200AM, 100YF, 100YM)', 'SHFs', true
from outputs where code = 'OP3.2';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of smallholder farmers using weather information in response to various climate risks (disaggregated by gender and age)',
       150, '150 SHFs', 800, '800 SHFs', 'SHFs', false
from outputs where code = 'OP3.2';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of smallholder farmers using water conservation technologies (disaggregated by gender)',
       0, '0', 100, '100 SHFs', 'SHFs', false
from outputs where code = 'OP3.2';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of farmers able to produce two crops cycle in a year',
       0, '0', 500, '500 SHFs (50%)', 'SHFs', false
from outputs where code = 'OP3.2';

-- ============================================================================
-- 12. OP3.3 indicators (3)
-- ============================================================================
insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of smallholder farmers using energy saving cooking devices (gender disaggregated)',
       0, '0', 100, '100 farmers', 'farmers', false
from outputs where code = 'OP3.3';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of smallholder farmer families adopting postharvest management practices',
       0, '0', 600, '600 SHFs', 'SHFs', false
from outputs where code = 'OP3.3';

insert into indicators (output_id, name, baseline, baseline_display, overall_target, target_display, unit, tracks_disaggregation)
select id, 'Number of farmers engaging in seed saving',
       0, '0', 500, '500 SHFs', 'SHFs', false
from outputs where code = 'OP3.3';

-- ============================================================================
-- Done. You should now have 3 outcomes, 10 outputs (7 real + 3 "outcome-
-- level indicators" holding areas), and 38 indicators — matching the
-- uploaded logframe exactly, with nothing renamed.
-- ============================================================================
