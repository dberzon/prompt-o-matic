const PROMPT_STUDIO_RENDER_JOB_KEY = 'qpb_prompt_studio_render_job_v1'

function asNonEmptyString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : ''
}

export function parsePromptStudioRenderJob(raw) {
  if (!raw || typeof raw !== 'object') return null
  const promptId = asNonEmptyString(raw.promptId)
  const promptPackId = asNonEmptyString(raw.promptPackId)
  if (!promptId || !promptPackId) return null
  const compareSlot = raw.compareSlot === 'A' || raw.compareSlot === 'B' ? raw.compareSlot : 'main'
  return {
    compareSlot,
    positivePrompt: typeof raw.positivePrompt === 'string' ? raw.positivePrompt : '',
    promptId,
    promptPackId,
    characterId: asNonEmptyString(raw.characterId) || null,
    workflowVersion: asNonEmptyString(raw.workflowVersion) || null,
  }
}

export function readPromptStudioRenderJob() {
  try {
    const raw = localStorage.getItem(PROMPT_STUDIO_RENDER_JOB_KEY)
    if (!raw) return null
    return parsePromptStudioRenderJob(JSON.parse(raw))
  } catch {
    return null
  }
}

export function writePromptStudioRenderJob(job) {
  const parsed = parsePromptStudioRenderJob(job)
  try {
    if (!parsed) {
      localStorage.removeItem(PROMPT_STUDIO_RENDER_JOB_KEY)
      return
    }
    localStorage.setItem(PROMPT_STUDIO_RENDER_JOB_KEY, JSON.stringify(parsed))
  } catch {
    /* quota or private mode */
  }
}

export function clearPromptStudioRenderJob() {
  writePromptStudioRenderJob(null)
}

export function promptStudioJobFromComfyJob(job) {
  if (!job || typeof job !== 'object') return null
  const viewType = asNonEmptyString(job.viewType || job.view)
  const compareSlot = viewType === 'compare_A' ? 'A' : viewType === 'compare_B' ? 'B' : 'main'
  return parsePromptStudioRenderJob({
    compareSlot,
    positivePrompt: typeof job.positivePrompt === 'string' ? job.positivePrompt : '',
    promptId: job.promptId,
    promptPackId: job.promptPackId,
    characterId: job.characterId,
    workflowVersion: job.workflowVersion,
  })
}

export function pickLatestPromptStudioComfyJob(jobs) {
  const matches = (Array.isArray(jobs) ? jobs : [])
    .filter((job) => job?.jobType === 'promptStudio')
    .map((job) => ({ job, parsed: promptStudioJobFromComfyJob(job) }))
    .filter((entry) => entry.parsed)
  if (!matches.length) return null
  matches.sort((a, b) => String(a.job.createdAt || '').localeCompare(String(b.job.createdAt || '')))
  return matches[matches.length - 1].parsed
}

export { PROMPT_STUDIO_RENDER_JOB_KEY }
