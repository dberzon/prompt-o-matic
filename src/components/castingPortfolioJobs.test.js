import { describe, expect, it } from 'vitest'
import { mergePortfolioJobs } from './castingPortfolioJobs.js'

describe('mergePortfolioJobs', () => {
  it('keeps another character\'s in-flight jobs when a second portfolio is queued', () => {
    const prev = [
      { promptId: 'a1', characterId: 'char_a', view: 'front_portrait' },
      { promptId: 'a2', characterId: 'char_a', view: 'profile_portrait' },
    ]
    const next = [
      { promptId: 'b1', characterId: 'char_b', view: 'front_portrait' },
    ]

    expect(mergePortfolioJobs(prev, next)).toEqual([
      { promptId: 'a1', characterId: 'char_a', view: 'front_portrait' },
      { promptId: 'a2', characterId: 'char_a', view: 'profile_portrait' },
      { promptId: 'b1', characterId: 'char_b', view: 'front_portrait' },
    ])
  })

  it('replaces the same character\'s previous jobs on re-queue', () => {
    const prev = [
      { promptId: 'a1', characterId: 'char_a' },
      { promptId: 'b1', characterId: 'char_b' },
    ]
    const next = [
      { promptId: 'a2', characterId: 'char_a' },
    ]

    expect(mergePortfolioJobs(prev, next)).toEqual([
      { promptId: 'b1', characterId: 'char_b' },
      { promptId: 'a2', characterId: 'char_a' },
    ])
  })

  it('dedupes by promptId and ignores empty input', () => {
    expect(mergePortfolioJobs(null, null)).toEqual([])
    expect(mergePortfolioJobs(
      [{ promptId: 'a1', characterId: 'char_a' }],
      [{ promptId: 'a1', characterId: 'char_a' }],
    )).toEqual([{ promptId: 'a1', characterId: 'char_a' }])
  })
})
