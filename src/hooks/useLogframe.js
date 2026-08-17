import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { computeIndicatorStatus, computeResultAreaStatus } from '../lib/status'

export function useLogframe() {
  const [state, setState] = useState({
    loading: true,
    error: null,
    resultAreas: [],
    indicators: [],
    outputs: [],
    outcomes: [],
    activities: [],
    activityIndicators: [],
  })

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }))

    const [
      { data: resultAreas, error: raErr },
      { data: outcomes, error: ocErr },
      { data: outputs, error: opErr },
      { data: indicators, error: inErr },
      { data: achieved, error: acErr },
      { data: activities, error: avErr },
      { data: activityIndicators, error: aiErr },
    ] = await Promise.all([
      supabase.from('result_areas').select('*').order('sort_order'),
      supabase.from('outcomes').select('*').order('sort_order'),
      supabase.from('outputs').select('*').order('sort_order'),
      supabase.from('indicators').select('*').order('name'),
      supabase.from('indicator_achieved').select('*'),
      supabase.from('activities').select('*').order('created_at'),
      supabase.from('activity_indicators').select('*'),
    ])

    const err = raErr || ocErr || opErr || inErr || acErr || avErr || aiErr
    if (err) {
      setState({ loading: false, error: err.message, resultAreas: [], indicators: [] })
      return
    }

    const achievedByIndicator = Object.fromEntries((achieved || []).map((a) => [a.indicator_id, a]))
    const outputById = Object.fromEntries((outputs || []).map((o) => [o.id, o]))
    const outcomeById = Object.fromEntries((outcomes || []).map((o) => [o.id, o]))

    // Flat indicator list, each carrying its Result Area + status, for the
    // Indicator Register screen.
    const flatIndicators = (indicators || []).map((ind) => {
      const output = outputById[ind.output_id]
      const outcome = output ? outcomeById[output.outcome_id] : null
      const resultAreaId = outcome ? outcome.result_area_id : null
      const ach = achievedByIndicator[ind.id] || { achieved_total: 0, entry_count: 0 }
      const status = computeIndicatorStatus(ind, ach.achieved_total, ach.entry_count)
      return {
        ...ind,
        output,
        outcome,
        resultAreaId,
        achievedTotal: ach.achieved_total || 0,
        achievedAdultFemale: ach.achieved_adult_female || 0,
        achievedAdultMale: ach.achieved_adult_male || 0,
        achievedYouthFemale: ach.achieved_youth_female || 0,
        achievedYouthMale: ach.achieved_youth_male || 0,
        entryCount: ach.entry_count || 0,
        verifiedEntryCount: ach.verified_entry_count || 0,
        lastEntryDate: ach.last_entry_date || null,
        status,
      }
    })

    // Result areas, each with its indicators and a rolled-up status.
    const resultAreasWithData = (resultAreas || []).map((ra) => {
      const raIndicators = flatIndicators.filter((i) => i.resultAreaId === ra.id)
      const raStatus = computeResultAreaStatus(raIndicators.map((i) => i.status))
      // Outputs (and their activities) belonging to this result area.
      const raOutcomeIds = new Set((outcomes || []).filter((o) => o.result_area_id === ra.id).map((o) => o.id))
      const raOutputs = (outputs || []).filter((o) => raOutcomeIds.has(o.outcome_id))
      const raOutputIdSet = new Set(raOutputs.map((o) => o.id))
      const raActivities = (activities || []).filter((a) => raOutputIdSet.has(a.output_id))

      return {
        ...ra,
        indicators: raIndicators,
        activities: raActivities,
        status: raStatus,
      }
    })

    setState({
      loading: false,
      error: null,
      resultAreas: resultAreasWithData,
      indicators: flatIndicators,
      outputs: outputs || [],
      outcomes: outcomes || [],
      activities: activities || [],
      activityIndicators: activityIndicators || [],
    })
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return { ...state, refetch: load }
}