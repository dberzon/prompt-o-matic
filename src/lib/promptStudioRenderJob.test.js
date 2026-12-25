/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it } from 'vitest'
import {
  PROMPT_STUDIO_RENDER_JOB_KEY,
  beginPromptStudioRenderQueue,
  clearPromptStudioRenderJob,
  finishPromptStudioRenderQueue,
  parsePromptStudioRenderJob,
  readPromptStudioRenderJob,
  readPromptStudioRenderQueue,
  writePromptStudioRenderJob,
} from './promptStudioRenderJob.js'

afterEach(() => {
  localStorage.removeItem(PROMPT_STUDIO_RENDER_JOB_KEY)
  finishPromptStudioRenderQueue()
})

describe('promptStudioRenderJob', () => {
  it('round-trips a queued Prompt Studio render job', () => {
    writePromptStudioRenderJob({
      compareSlot: 'main',
      positivePrompt: 'a rain-soaked alley',
      promptId: 'prompt_1',
      promptPackId: 'pack_1',
      characterId: 'char_preview',
      workflowVersion: 'qwen-image-2512-comfyui-00010',
    })

    expect(readPromptStudioRenderJob()).toEqual({
      compareSlot: 'main',
      positivePrompt: 'a rain-soaked alley',
      promptId: 'prompt_1',
      promptPackId: 'pack_1',
      characterId: 'char_preview',
      workflowVersion: 'qwen-image-2512-comfyui-00010',
    })
  })

  it('rejects jobs that cannot be polled or ingested', () => {
    expect(parsePromptStudioRenderJob({ promptId: 'prompt_1' })).toBeNull()
    expect(parsePromptStudioRenderJob({ promptPackId: 'pack_1' })).toBeNull()
    writePromptStudioRenderJob({ promptId: 'prompt_1' })
    expect(readPromptStudioRenderJob()).toBeNull()
  })

  it('clears the persisted job after the render finishes', () => {
    writePromptStudioRenderJob({
      promptId: 'prompt_1',
      promptPackId: 'pack_1',
    })
    clearPromptStudioRenderJob()
    expect(readPromptStudioRenderJob()).toBeNull()
    expect(localStorage.getItem(PROMPT_STUDIO_RENDER_JOB_KEY)).toBeNull()
  })

  it('tracks an in-flight queue so a remount can stay busy until the job is stored', () => {
    beginPromptStudioRenderQueue('A')
    expect(readPromptStudioRenderQueue()).toEqual({ compareSlot: 'A' })
    finishPromptStudioRenderQueue()
    expect(readPromptStudioRenderQueue()).toBeNull()
  })
})
