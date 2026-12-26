/**
 * Keep in-flight portfolio jobs for other characters when a new queue starts.
 * Re-queueing the same character replaces that character's previous jobs.
 *
 * @param {Array<{ promptId?: string, characterId?: string }>} prev
 * @param {Array<{ promptId?: string, characterId?: string }>} next
 */
export function mergePortfolioJobs(prev, next) {
  const incoming = Array.isArray(next) ? next : []
  const nextCharIds = new Set(
    incoming.map((job) => job?.characterId).filter(Boolean),
  )
  const kept = (Array.isArray(prev) ? prev : []).filter(
    (job) => job?.characterId && !nextCharIds.has(job.characterId),
  )
  const seen = new Set(kept.map((job) => job.promptId).filter(Boolean))
  const merged = [...kept]
  for (const job of incoming) {
    if (!job?.promptId || seen.has(job.promptId)) continue
    seen.add(job.promptId)
    merged.push(job)
  }
  return merged
}
