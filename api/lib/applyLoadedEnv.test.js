import { describe, expect, it } from 'vitest'
import { applyLoadedEnv } from './applyLoadedEnv.js'

describe('applyLoadedEnv', () => {
  it('copies unset .env.local keys into the target env', () => {
    const target = {}
    applyLoadedEnv({
      LLM_PROVIDER: 'lmstudio',
      SQLITE_DB_PATH: './data/custom.sqlite',
    }, target)
    expect(target).toEqual({
      LLM_PROVIDER: 'lmstudio',
      SQLITE_DB_PATH: './data/custom.sqlite',
    })
  })

  it('does not override values already present on the target env', () => {
    const target = { LLM_PROVIDER: 'ollama' }
    applyLoadedEnv({ LLM_PROVIDER: 'lmstudio', LMSTUDIO_MODEL: 'qwen-local' }, target)
    expect(target.LLM_PROVIDER).toBe('ollama')
    expect(target.LMSTUDIO_MODEL).toBe('qwen-local')
  })

  it('ignores missing loaded env objects', () => {
    const target = { KEEP: '1' }
    expect(applyLoadedEnv(null, target)).toBe(target)
    expect(target).toEqual({ KEEP: '1' })
  })
})
