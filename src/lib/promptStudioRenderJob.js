const PROMPT_STUDIO_RENDER_JOB_KEY = 'qpb_prompt_studio_render_job_v1'
const PROMPT_STUDIO_RENDER_JOB_EVENT = 'qpb-prompt-studio-render-job'

let promptStudioRenderQueue = null

function asNonEmptyString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : ''
}

function notifyPromptStudioRenderJob() {
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(PROMPT_STUDIO_RENDER_JOB_EVENT))
    }
  } catch {
    /* window may be unavailable */
  }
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
      notifyPromptStudioRenderJob()
      return
    }
    localStorage.setItem(PROMPT_STUDIO_RENDER_JOB_KEY, JSON.stringify(parsed))
  } catch {
    /* quota or private mode */
  }
  notifyPromptStudioRenderJob()
}

export function clearPromptStudioRenderJob() {
  writePromptStudioRenderJob(null)
}

export function readPromptStudioRenderQueue() {
  return promptStudioRenderQueue
}

export function beginPromptStudioRenderQueue(compareSlot = 'main') {
  promptStudioRenderQueue = {
    compareSlot: compareSlot === 'A' || compareSlot === 'B' ? compareSlot : 'main',
  }
  notifyPromptStudioRenderJob()
}

export function finishPromptStudioRenderQueue() {
  promptStudioRenderQueue = null
  notifyPromptStudioRenderJob()
}

export function subscribePromptStudioRenderJob(listener) {
  if (typeof window === 'undefined' || typeof listener !== 'function') {
    return () => {}
  }
  window.addEventListener(PROMPT_STUDIO_RENDER_JOB_EVENT, listener)
  return () => window.removeEventListener(PROMPT_STUDIO_RENDER_JOB_EVENT, listener)
}

export { PROMPT_STUDIO_RENDER_JOB_KEY, PROMPT_STUDIO_RENDER_JOB_EVENT }
