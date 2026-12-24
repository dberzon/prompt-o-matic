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

export { PROMPT_STUDIO_RENDER_JOB_KEY }
