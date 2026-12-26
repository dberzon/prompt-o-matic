/**
 * Keep in-flight more-takes jobs when a later queue or restore arrives.
 * The audit poll only watches `moreTakesState`, so replacing that list drops
 * successful Comfy renders before they are ingested.
 */

export function mergeMoreTakesJobs(prevJobs, nextJobs) {
  const prev = Array.isArray(prevJobs) ? prevJobs : []
  const next = Array.isArray(nextJobs) ? nextJobs : []
  const seen = new Set()
  const merged = []
  for (const job of [...prev, ...next]) {
    const id = job?.promptId
    if (!id || seen.has(id)) continue
    seen.add(id)
    merged.push(job)
  }
  return merged
}

export function moreTakesStateFromJobs(jobs) {
  const state = {}
  for (const job of Array.isArray(jobs) ? jobs : []) {
    if (job?.jobType && job.jobType !== 'moreTakes') continue
    const characterId = job?.characterId
    if (!characterId || !job?.promptId) continue
    const current = state[characterId] || { busy: false, error: null, jobs: [], jobStatuses: {} }
    current.jobs = mergeMoreTakesJobs(current.jobs, [job])
    state[characterId] = current
  }
  return state
}

export function mergeRestoredMoreTakesState(prevState, restoredJobs) {
  const prev = prevState && typeof prevState === 'object' ? prevState : {}
  const restored = moreTakesStateFromJobs(restoredJobs)
  const next = { ...prev }
  for (const [characterId, restoredState] of Object.entries(restored)) {
    const current = next[characterId] || { busy: false, error: null, jobs: [], jobStatuses: {} }
    next[characterId] = {
      ...current,
      jobs: mergeMoreTakesJobs(current.jobs, restoredState.jobs),
      jobStatuses: { ...(restoredState.jobStatuses || {}), ...(current.jobStatuses || {}) },
    }
  }
  return next
}
