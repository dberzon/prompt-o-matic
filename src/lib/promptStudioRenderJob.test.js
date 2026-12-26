/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it } from 'vitest'
import {
  PROMPT_STUDIO_RENDER_JOB_KEY,
  clearPromptStudioRenderJob,
  parsePromptStudioRenderJob,
  pickLatestPromptStudioComfyJob,
  readPromptStudioRenderJob,
  writePromptStudioRenderJob,
} from './promptStudioRenderJob.js'

afterEach(() => {
  localStorage.removeItem(PROMPT_STUDIO_RENDER_JOB_KEY)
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

  it('rebuilds a restore job from a persisted Prompt Studio Comfy row', () => {
    expect(pickLatestPromptStudioComfyJob([
      {
        jobType: 'portfolio',
        promptId: 'prompt_portfolio',
        promptPackId: 'pack_portfolio',
        createdAt: '2026-12-26T00:00:02.000Z',
      },
      {
        jobType: 'promptStudio',
        promptId: 'prompt_old',
        promptPackId: 'pack_old',
        characterId: 'char_old',
        viewType: 'cinematic_scene',
        createdAt: '2026-12-26T00:00:00.000Z',
      },
      {
        jobType: 'promptStudio',
        promptId: 'prompt_new',
        promptPackId: 'pack_new',
        characterId: 'char_new',
        viewType: 'compare_B',
        workflowVersion: 'wf_1',
        createdAt: '2026-12-26T00:00:01.000Z',
      },
    ])).toEqual({
      compareSlot: 'B',
      positivePrompt: '',
      promptId: 'prompt_new',
      promptPackId: 'pack_new',
      characterId: 'char_new',
      workflowVersion: 'wf_1',
    })
  })
})
