/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import CastingPipelinePanel from './CastingPipelinePanel.jsx'

const BATCH_ID = 'batch_save_1'
const CANDIDATE_ID = 'cand_save_1'
const SAVED_ID = 'char_saved_1'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function jsonResponse(body, ok = true) {
  return {
    ok,
    status: ok ? 200 : 500,
    json: async () => body,
  }
}

function stubCastingFetch() {
  const fetchMock = vi.fn(async (url, options = {}) => {
    const u = String(url)
    const method = String(options.method || 'GET').toUpperCase()

    if (u.startsWith('/api/character-batches')) {
      return jsonResponse({
        ok: true,
        items: [{ id: BATCH_ID, status: 'complete', createdAt: '2026-12-01T00:00:00.000Z', request: { count: 1 } }],
      })
    }
    if (u.startsWith('/api/comfy-workflows')) {
      return jsonResponse({ ok: true, workflows: [{ workflowId: 'wf_valid', valid: true }] })
    }
    if (u.startsWith('/api/characters')) {
      return jsonResponse({ ok: true, items: [], total: 0 })
    }
    if (u.startsWith('/api/character-bank')) {
      return jsonResponse({ ok: true, items: [] })
    }
    if (u.startsWith('/api/chroma-health')) {
      return jsonResponse({ available: false })
    }
    if (u.startsWith('/api/comfy-jobs')) {
      return jsonResponse({ ok: true, jobs: [] })
    }
    if (u.startsWith('/api/character-batch-candidates')) {
      return jsonResponse({
        ok: true,
        items: [{
          id: CANDIDATE_ID,
          reviewStatus: 'approved',
          classification: 'keep',
          candidate: { name: 'Saved Actor', age: 32 },
        }],
      })
    }
    if (u.startsWith('/api/character-batch?') || u === '/api/character-batch') {
      return jsonResponse({
        ok: true,
        item: { id: BATCH_ID, status: 'complete', summary: { totalCandidates: 1 } },
      })
    }
    if (u.startsWith('/api/character-batch-candidate-save') && method === 'POST') {
      return jsonResponse({
        ok: true,
        item: {
          savedCharacterId: SAVED_ID,
          candidate: { name: 'Saved Actor', age: 32 },
        },
      })
    }
    if (u.startsWith('/api/prompt-pack-compile-character') || u.startsWith('/api/prompt-packs')) {
      return jsonResponse({ ok: true, items: [] })
    }
    if (u.startsWith('/api/generated-images')) {
      return jsonResponse({ ok: true, items: [] })
    }
    return jsonResponse({ ok: true, items: [], jobs: [], workflows: [] })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('CastingPipelinePanel active character selection', () => {
  it('notifies the workflow when Save → Active Character succeeds', async () => {
    stubCastingFetch()
    const onActiveCharacterChange = vi.fn()
    render(
      <CastingPipelinePanel
        jumpToCharacterId={null}
        onJumpConsumed={() => {}}
        onActiveCharacterChange={onActiveCharacterChange}
      />,
    )

    const batchSelect = await screen.findByDisplayValue('Select a batch…')
    fireEvent.change(batchSelect, { target: { value: BATCH_ID } })

    const saveButton = await screen.findByRole('button', { name: /Save → Active Character/i })
    fireEvent.click(saveButton)

    await waitFor(() => {
      expect(onActiveCharacterChange).toHaveBeenCalledWith(SAVED_ID)
    })
    expect(screen.getByDisplayValue(/Saved Actor/i)).toBeTruthy()
  })
})
