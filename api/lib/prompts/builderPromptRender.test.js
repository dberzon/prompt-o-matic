import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseQwenImagePromptPack } from '../characters/schemas.js'
import { listActiveComfyJobs } from '../db/repositories.js'
import { createSqliteDatabase, initializeDatabase } from '../db/sqlite.js'
import { buildPromptBuilderPromptPack, queuePromptBuilderRender } from './builderPromptRender.js'

const tempDirs = []
const openDbs = []

function createTempDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qpb-builder-render-'))
  tempDirs.push(dir)
  const db = createSqliteDatabase({ env: { APP_MODE: 'local-studio' }, dbPath: path.join(dir, 'test.sqlite') })
  initializeDatabase(db)
  openDbs.push(db)
  return db
}

afterEach(() => {
  while (openDbs.length > 0) {
    try { openDbs.pop().close() } catch { /* ignore */ }
  }
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop(), { recursive: true, force: true })
  }
})

describe('buildPromptBuilderPromptPack', () => {
  it('creates a schema-valid prompt pack for builder renders', () => {
    const pack = buildPromptBuilderPromptPack({
      characterId: 'char_builder_1',
      positivePrompt: 'rain-soaked alley, single figure under neon',
      negativePrompt: 'cgi, illustration',
      aspectRatio: '16:9',
      workflowId: 'qwen-image-2512-default',
    })
    const parsed = parseQwenImagePromptPack(pack)
    expect(parsed.positivePrompt).toContain('rain-soaked alley')
    expect(parsed.negativePrompt).toBe('cgi, illustration')
    expect(parsed.aspectRatio).toBe('16:9')
    expect(parsed.consistencyTags).toContain('prompt_builder')
  })
})

describe('queuePromptBuilderRender', () => {
  it('persists a Prompt Studio Comfy job so a reload can restore ingest', async () => {
    const db = createTempDb()
    const comfyService = {
      queuePromptPack: vi.fn(async () => ({
        promptId: 'prompt_builder_1',
        workflowId: 'wf_builder',
        resolvedWorkflowId: 'wf_builder',
      })),
    }

    const result = await queuePromptBuilderRender({
      db,
      comfyService,
      positivePrompt: 'rain-soaked alley, single figure under neon',
      negativePrompt: 'cgi, illustration',
      compareSlot: 'A',
    })

    expect(result.promptId).toBe('prompt_builder_1')
    expect(result.viewType).toBe('compare_A')
    const jobs = listActiveComfyJobs(db, 'promptStudio')
    expect(jobs).toHaveLength(1)
    expect(jobs[0]).toMatchObject({
      promptId: 'prompt_builder_1',
      promptPackId: result.promptPackId,
      characterId: result.characterId,
      jobType: 'promptStudio',
      viewType: 'compare_A',
      workflowVersion: 'wf_builder',
      status: 'queued',
    })
  })

  it('does not persist a dry-run queue', async () => {
    const db = createTempDb()
    const comfyService = {
      queuePromptPack: vi.fn(async () => ({
        promptId: null,
        workflowId: 'wf_builder',
      })),
    }

    await queuePromptBuilderRender({
      db,
      comfyService,
      positivePrompt: 'rain-soaked alley',
      negativePrompt: 'cgi',
      dryRun: true,
    })

    expect(listActiveComfyJobs(db, 'promptStudio')).toHaveLength(0)
  })
})
