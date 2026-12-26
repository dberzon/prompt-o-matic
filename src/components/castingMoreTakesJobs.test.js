import { describe, expect, it } from 'vitest'
import {
  mergeMoreTakesJobs,
  mergeRestoredMoreTakesState,
  moreTakesStateFromJobs,
} from './castingMoreTakesJobs.js'

describe('mergeMoreTakesJobs', () => {
  it('keeps in-flight jobs when a later queue returns new prompt ids', () => {
    const first = [
      { promptId: 'p1', characterId: 'char-a', view: 'front_portrait' },
      { promptId: 'p2', characterId: 'char-a', view: 'profile_portrait' },
    ]
    const second = [
      { promptId: 'p3', characterId: 'char-a', view: 'full_body' },
    ]
    expect(mergeMoreTakesJobs(first, second).map((job) => job.promptId)).toEqual(['p1', 'p2', 'p3'])
  })

  it('dedupes by promptId and ignores jobs without an id', () => {
    const merged = mergeMoreTakesJobs(
      [{ promptId: 'p1', characterId: 'char-a' }],
      [{ promptId: 'p1', characterId: 'char-a' }, { characterId: 'char-a' }, { promptId: 'p2', characterId: 'char-a' }],
    )
    expect(merged.map((job) => job.promptId)).toEqual(['p1', 'p2'])
  })
})

describe('moreTakesStateFromJobs', () => {
  it('groups restored more-takes jobs by character and skips other job types', () => {
    const state = moreTakesStateFromJobs([
      { promptId: 'mt1', characterId: 'char-a', jobType: 'moreTakes' },
      { promptId: 'port1', characterId: 'char-a', jobType: 'portfolio' },
      { promptId: 'mt2', characterId: 'char-b', jobType: 'moreTakes' },
    ])
    expect(Object.keys(state).sort()).toEqual(['char-a', 'char-b'])
    expect(state['char-a'].jobs.map((job) => job.promptId)).toEqual(['mt1'])
    expect(state['char-b'].jobs.map((job) => job.promptId)).toEqual(['mt2'])
  })
})

describe('mergeRestoredMoreTakesState', () => {
  it('does not drop a queue that finished before mount restore', () => {
    const prev = {
      'char-a': {
        busy: false,
        error: null,
        jobs: [{ promptId: 'live-1', characterId: 'char-a' }],
        jobStatuses: {},
      },
    }
    const next = mergeRestoredMoreTakesState(prev, [
      { promptId: 'restored-1', characterId: 'char-a', jobType: 'moreTakes' },
    ])
    expect(next['char-a'].jobs.map((job) => job.promptId)).toEqual(['live-1', 'restored-1'])
  })
})
