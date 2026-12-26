/**
 * Keep in-flight Casting Pipeline audition jobs alive across a new generate.
 * The audit poll reads `auditionResults`; replacing that list drops unfinished
 * Comfy jobs so successful renders are never ingested.
 */

export function collectUnfinishedAuditionJobs(results, statuses, ingested) {
  const jobs = []
  const seen = new Set()
  for (const result of Array.isArray(results) ? results : []) {
    if (!result?.ok || !Array.isArray(result.views)) continue
    for (const view of result.views) {
      const promptId = view?.comfyPromptId
      if (!view?.ok || !promptId || seen.has(promptId)) continue
      if (ingested?.has?.(promptId)) continue
      if (statuses?.[promptId] === 'failed') continue
      seen.add(promptId)
      jobs.push({
        promptId,
        promptPackId: view.promptPackId,
        view: view.view,
        viewType: view.view,
        characterId: result.characterId,
        jobType: 'audition',
      })
    }
  }
  return jobs
}

export function keepInFlightAuditionResults(results, statuses, ingested) {
  return (Array.isArray(results) ? results : []).filter((result) => {
    if (!result?.ok || !Array.isArray(result.views)) return false
    return result.views.some((view) => {
      const promptId = view?.comfyPromptId
      if (!view?.ok || !promptId) return false
      if (ingested?.has?.(promptId)) return false
      return statuses?.[promptId] !== 'failed'
    })
  })
}

export function mergeRestoredAuditJobs(existing, incoming) {
  const merged = []
  const seen = new Set()
  for (const job of [...(existing || []), ...(incoming || [])]) {
    const promptId = job?.promptId
    if (!promptId || seen.has(promptId)) continue
    seen.add(promptId)
    merged.push(job)
  }
  return merged
}

export function mergeAuditionStatuses(previous, keptResults, nextStatuses) {
  const merged = { ...(nextStatuses || {}) }
  for (const result of keptResults || []) {
    for (const view of result.views || []) {
      const promptId = view?.comfyPromptId
      if (promptId && previous?.[promptId] && merged[promptId] == null) {
        merged[promptId] = previous[promptId]
      }
    }
  }
  return merged
}

export function keepAuditionImages(previousImages, keptResults) {
  const keepIds = new Set((keptResults || []).map((result) => result?.characterId).filter(Boolean))
  const next = {}
  for (const [characterId, images] of Object.entries(previousImages || {})) {
    if (keepIds.has(characterId)) next[characterId] = images
  }
  return next
}

export function keepAuditionItemActions(previousActions, keptResults) {
  const keepIds = new Set()
  for (const result of keptResults || []) {
    for (const view of result.views || []) {
      if (view?.auditionId) keepIds.add(view.auditionId)
    }
  }
  const next = {}
  for (const [auditionId, action] of Object.entries(previousActions || {})) {
    if (keepIds.has(auditionId)) next[auditionId] = action
  }
  return next
}
