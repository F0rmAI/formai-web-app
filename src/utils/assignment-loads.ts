/**
 * Parsing and identity helpers for per-client assignment loads.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

/** Identifies one prescribed exercise within a session. */
export function assignmentLoadKey(sessionOrder: number, exerciseId: string): string {
  return `${sessionOrder}/${exerciseId}`
}

/** Reads empty as free load, accepts decimal comma, and rejects negative or nonfinite loads. */
export function parseAssignmentLoad(text: string): number | null {
  const trimmed = text.trim().replace(',', '.')
  if (!trimmed) return null
  const value = Number(trimmed)
  return Number.isFinite(value) && value >= 0 ? value : Number.NaN
}

/** Load assigned to one exercise of one session, as stored by the backend. */
interface StoredLoad {
  sessionOrder: number
  exerciseId: string
  targetLoadKg: number
}

/** Session shape needed to map loads onto a routine. */
interface LoadSession {
  order: number
  exercises: { exerciseId: string }[]
}

/**
 * Turns previous loads into typed drafts for the sessions of a routine.
 *
 * @remarks
 * A load matches its exact session and exercise first. When the exercise moved to another session,
 * or the previous routine was a different one, the first saved load of the same exercise is used.
 * Exercises without a previous load stay out of the result, which means free load.
 */
export function loadsToDrafts(sessions: LoadSession[], loads: StoredLoad[]): Record<string, string> {
  const drafts: Record<string, string> = {}
  for (const session of sessions) {
    for (const { exerciseId } of session.exercises) {
      const load = loads.find((item) => item.sessionOrder === session.order && item.exerciseId === exerciseId)
        ?? loads.find((item) => item.exerciseId === exerciseId)
      if (load) drafts[assignmentLoadKey(session.order, exerciseId)] = String(load.targetLoadKg).replace('.', ',')
    }
  }
  return drafts
}

/**
 * Turns typed drafts into the loads sent to the backend, omitting free loads.
 *
 * @returns The loads, or `null` when a draft is not a valid load.
 */
export function draftsToLoads(sessions: LoadSession[], drafts: Record<string, string>): StoredLoad[] | null {
  const loads: StoredLoad[] = []
  for (const session of sessions) {
    for (const { exerciseId } of session.exercises) {
      const targetLoadKg = parseAssignmentLoad(drafts[assignmentLoadKey(session.order, exerciseId)] ?? '')
      if (Number.isNaN(targetLoadKg)) return null
      if (targetLoadKg !== null) loads.push({ sessionOrder: session.order, exerciseId, targetLoadKg })
    }
  }
  return loads
}
