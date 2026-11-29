/**
 * Assignment load parsing checks.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { describe, expect, it } from 'vitest'
import { assignmentLoadKey, draftsToLoads, loadsToDrafts, parseAssignmentLoad } from './assignment-loads'

describe('assignment loads', () => {
  it.each([['', null], ['  ', null], ['0', 0], ['40.5', 40.5], [' 12,5 ', 12.5]])('parses %s', (text, expected) => {
    expect(parseAssignmentLoad(text as string)).toBe(expected)
  })
  it.each(['-1', 'abc', 'Infinity', 'NaN', '12,3,4'])('rejects %s', (text) => {
    expect(parseAssignmentLoad(text)).toBeNaN()
  })
  it('distinguishes the same exercise in different sessions', () => {
    expect(assignmentLoadKey(1, 'e1')).not.toBe(assignmentLoadKey(2, 'e1'))
  })
})

describe('loadsToDrafts and draftsToLoads', () => {
  const sessions = [{ order: 1, exercises: [{ exerciseId: 'e1' }, { exerciseId: 'e2' }] }]
  it('prefers the exact session, falls back to the same exercise and writes decimal comma', () => {
    expect(loadsToDrafts(sessions, [
      { sessionOrder: 3, exerciseId: 'e1', targetLoadKg: 10 },
      { sessionOrder: 1, exerciseId: 'e1', targetLoadKg: 12.5 },
      { sessionOrder: 2, exerciseId: 'e2', targetLoadKg: 30 },
    ])).toEqual({ '1/e1': '12,5', '1/e2': '30' })
  })
  it('omits free loads and rejects invalid drafts', () => {
    expect(draftsToLoads(sessions, { '1/e1': '0', '1/e2': '' })).toEqual([{ sessionOrder: 1, exerciseId: 'e1', targetLoadKg: 0 }])
    expect(draftsToLoads(sessions, { '1/e1': '-2' })).toBeNull()
  })
})
