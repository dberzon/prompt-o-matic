import { describe, expect, it } from 'vitest'
import {
  collectUnfinishedAuditionJobs,
  keepAuditionImages,
  keepAuditionItemActions,
  keepInFlightAuditionResults,
  mergeAuditionStatuses,
  mergeRestoredAuditJobs,
} from './castingAuditionJobs.js'

const firstRun = [
  {
    ok: true,
    pairId: 'pair-a',
    characterId: 'char-a',
    views: [
      { ok: true, view: 'front_portrait', comfyPromptId: 'p-a1', promptPackId: 'pack-a1', auditionId: 'aud-a1' },
      { ok: true, view: 'profile_portrait', comfyPromptId: 'p-a2', promptPackId: 'pack-a2', auditionId: 'aud-a2' },
    ],
  },
]

describe('collectUnfinishedAuditionJobs', () => {
  it('keeps pending jobs from the previous audition run', () => {
    const jobs = collectUnfinishedAuditionJobs(firstRun, { 'p-a1': 'pending', 'p-a2': 'running' }, new Set())
    expect(jobs.map((job) => job.promptId)).toEqual(['p-a1', 'p-a2'])
    expect(jobs[0]).toMatchObject({ characterId: 'char-a', jobType: 'audition', promptPackId: 'pack-a1' })
  })

  it('drops ingested or failed jobs and keeps a success that has not been ingested yet', () => {
    const ingested = new Set(['p-a1'])
    const jobs = collectUnfinishedAuditionJobs(
      firstRun,
      { 'p-a1': 'success', 'p-a2': 'success' },
      ingested,
    )
    expect(jobs.map((job) => job.promptId)).toEqual(['p-a2'])
  })

  it('does not keep failed jobs', () => {
    const jobs = collectUnfinishedAuditionJobs(firstRun, { 'p-a1': 'failed', 'p-a2': 'failed' }, new Set())
    expect(jobs).toEqual([])
  })
})

describe('keepInFlightAuditionResults', () => {
  it('keeps a previous candidate while any view is still unfinished', () => {
    const kept = keepInFlightAuditionResults(firstRun, { 'p-a1': 'success', 'p-a2': 'running' }, new Set(['p-a1']))
    expect(kept).toHaveLength(1)
    expect(kept[0].characterId).toBe('char-a')
  })

  it('drops a previous candidate after every view is ingested', () => {
    const kept = keepInFlightAuditionResults(
      firstRun,
      { 'p-a1': 'success', 'p-a2': 'success' },
      new Set(['p-a1', 'p-a2']),
    )
    expect(kept).toEqual([])
  })
})

describe('merge helpers', () => {
  it('appends unfinished jobs onto restored audit jobs without duplicating prompt ids', () => {
    const merged = mergeRestoredAuditJobs(
      [{ promptId: 'p-a1', characterId: 'char-a' }],
      [{ promptId: 'p-a1', characterId: 'char-a' }, { promptId: 'p-a2', characterId: 'char-a' }],
    )
    expect(merged.map((job) => job.promptId)).toEqual(['p-a1', 'p-a2'])
  })

  it('preserves statuses, images, and item actions for kept candidates', () => {
    const kept = keepInFlightAuditionResults(firstRun, { 'p-a1': 'running' }, new Set())
    expect(mergeAuditionStatuses({ 'p-a1': 'running', 'p-a2': 'pending' }, kept, { 'p-b1': 'pending' })).toEqual({
      'p-b1': 'pending',
      'p-a1': 'running',
      'p-a2': 'pending',
    })
    expect(keepAuditionImages({ 'char-a': [{ id: 'img-a' }], 'char-old': [{ id: 'img-old' }] }, kept)).toEqual({
      'char-a': [{ id: 'img-a' }],
    })
    expect(keepAuditionItemActions({ 'aud-a1': { status: 'approved' }, 'aud-old': { status: 'rejected' } }, kept)).toEqual({
      'aud-a1': { status: 'approved' },
    })
  })
})
