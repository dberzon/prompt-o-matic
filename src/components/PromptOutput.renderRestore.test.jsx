/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import PromptOutput from './PromptOutput.jsx'
import * as comfyApi from '../lib/api/comfy.js'
import * as generatedImagesApi from '../lib/api/generatedImages.js'
import * as promptStorage from '../api/promptStorage.js'
import {
  PROMPT_STUDIO_RENDER_JOB_KEY,
  writePromptStudioRenderJob,
} from '../lib/promptStudioRenderJob.js'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  localStorage.removeItem(PROMPT_STUDIO_RENDER_JOB_KEY)
})

function stubPromptOutputNetwork() {
  vi.spyOn(promptStorage, 'fetchSavedPrompts').mockResolvedValue([])
  vi.spyOn(generatedImagesApi, 'listGeneratedImages').mockResolvedValue({ items: [] })
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    if (String(url).includes('/api/polish-health')) {
      return {
        ok: true,
        json: async () => ({ ok: true, provider: 'mock' }),
      }
    }
    return {
      ok: true,
      json: async () => ({ items: [] }),
    }
  }))
}

describe('PromptOutput render restore', () => {
  it('resumes a persisted in-flight render after remount and ingests the result', async () => {
    stubPromptOutputNetwork()
    writePromptStudioRenderJob({
      compareSlot: 'main',
      positivePrompt: 'a rain-soaked alley',
      promptId: 'prompt_restore',
      promptPackId: 'pack_restore',
      characterId: 'char_preview',
      workflowVersion: 'wf_1',
    })

    const status = vi.spyOn(comfyApi, 'getComfyJobsStatus').mockResolvedValue({
      items: [{ promptId: 'prompt_restore', ok: true, status: 'success' }],
    })
    const ingest = vi.spyOn(comfyApi, 'ingestComfyOutputs').mockResolvedValue({
      items: [{ id: 'img_restore' }],
    })

    render(
      <PromptOutput
        prompt={['a rain-soaked alley']}
        scene="alley"
        comfyStatus={{ available: true, baseUrl: 'http://localhost:8188' }}
      />,
    )

    expect(screen.getByText('Rendering…')).toBeTruthy()

    await waitFor(() => {
      expect(status).toHaveBeenCalled()
      expect(ingest).toHaveBeenCalledWith({
        promptId: 'prompt_restore',
        promptPackId: 'pack_restore',
        characterId: 'char_preview',
        viewType: 'cinematic_scene',
        workflowVersion: 'wf_1',
      })
    })

    await waitFor(() => {
      expect(localStorage.getItem(PROMPT_STUDIO_RENDER_JOB_KEY)).toBeNull()
    })
  })

  it('does not poll when no render job was persisted', async () => {
    stubPromptOutputNetwork()
    const status = vi.spyOn(comfyApi, 'getComfyJobsStatus').mockResolvedValue({ items: [] })

    render(
      <PromptOutput
        prompt={['a rain-soaked alley']}
        scene="alley"
        comfyStatus={{ available: true, baseUrl: 'http://localhost:8188' }}
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Render in ComfyUI' })).toBeTruthy()
    })
    expect(status).not.toHaveBeenCalled()
  })

  it('restores a Prompt Studio job persisted before the queue response and ingests it', async () => {
    stubPromptOutputNetwork()
    vi.spyOn(comfyApi, 'listActiveComfyJobs').mockResolvedValue({
      jobs: [{
        jobType: 'promptStudio',
        promptId: 'prompt_reload',
        promptPackId: 'pack_reload',
        characterId: 'char_preview',
        viewType: 'cinematic_scene',
        workflowVersion: 'wf_1',
        createdAt: '2026-12-26T00:00:00.000Z',
      }],
    })
    vi.spyOn(comfyApi, 'markComfyJobsDone').mockResolvedValue({ ok: true })
    const status = vi.spyOn(comfyApi, 'getComfyJobsStatus').mockResolvedValue({
      items: [{ promptId: 'prompt_reload', ok: true, status: 'success' }],
    })
    const ingest = vi.spyOn(comfyApi, 'ingestComfyOutputs').mockResolvedValue({
      items: [{ id: 'img_reload' }],
    })

    render(
      <PromptOutput
        prompt={['a rain-soaked alley']}
        scene="alley"
        comfyStatus={{ available: true, baseUrl: 'http://localhost:8188' }}
      />,
    )

    await waitFor(() => {
      expect(status).toHaveBeenCalled()
      expect(ingest).toHaveBeenCalledWith({
        promptId: 'prompt_reload',
        promptPackId: 'pack_reload',
        characterId: 'char_preview',
        viewType: 'cinematic_scene',
        workflowVersion: 'wf_1',
      })
    })
  })
})
