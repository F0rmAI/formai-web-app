/**
 * Editor of the target loads of one client, grouped by session.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { Button, Text, TextField } from '@/components/ui'
import type { RoutineSession } from '@/types/routine'
import { assignmentLoadKey, parseAssignmentLoad } from '@/utils/assignment-loads'

/**
 * Props accepted by {@link LoadsEditor}.
 */
export interface LoadsEditorProps {
  /** Sessions of the routine, in order. */
  sessions: RoutineSession[]
  /** Typed load per exercise, keyed by {@link assignmentLoadKey}; a missing or empty value is free load. */
  drafts: Record<string, string>
  /** Called with the key of an exercise and its new typed load. */
  onChange: (key: string, value: string) => void
  /**
   * Whether the fields are read-only while saving.
   *
   * @defaultValue `false`
   */
  disabled?: boolean
}

/**
 * Lists every prescribed exercise with its sets, repetitions and rest, and one kg field per
 * exercise.
 *
 * @remarks
 * Each field accepts a decimal comma, shows an error for negative or non-numeric values, and offers
 * a "Restaurar" action that clears it back to free load. The accessible name of each field carries
 * the session and the exercise, so several exercises stay distinguishable.
 *
 * @example
 * ```tsx
 * <LoadsEditor sessions={routine.sessions} drafts={drafts} onChange={(key, value) => setDraft(key, value)} />
 * ```
 */
export function LoadsEditor({ sessions, drafts, onChange, disabled = false }: LoadsEditorProps) {
  return (
    <div className="flex flex-col gap-2xl">
      {sessions.map((session) => (
        <section key={session.order} aria-label={session.label} className="flex flex-col gap-md">
          <Text as="h3" variant="label-l">{session.label}</Text>
          <ul className="flex flex-col divide-y divide-line-subtle rounded-md border border-line-subtle">
            {session.exercises.map((exercise) => {
              const key = assignmentLoadKey(session.order, exercise.exerciseId)
              const value = drafts[key] ?? ''
              const invalid = Number.isNaN(parseAssignmentLoad(value))
              return (
                <li key={key} className="flex flex-col gap-md p-xl md:flex-row md:items-start md:justify-between">
                  <div className="flex min-w-0 flex-col gap-xs">
                    <Text variant="body-l-strong">{exercise.exerciseName}</Text>
                    <Text variant="body-m" tone="secondary">
                      {exercise.sets} × {exercise.reps} · {exercise.restSeconds} s de descanso
                    </Text>
                  </div>
                  <div className="flex items-start gap-md">
                    <TextField
                      label={`${session.label} · ${exercise.exerciseName} (kg)`}
                      className="md:w-page-bottom [&>label]:sr-only"
                      value={value}
                      inputMode="decimal"
                      placeholder="Libre"
                      disabled={disabled}
                      onChange={(event) => onChange(key, event.target.value)}
                      error={invalid ? 'Debe ser un número de 0 o más' : undefined}
                    />
                    <Button
                      label="Restaurar"
                      aria-label={`Restaurar carga libre de ${exercise.exerciseName}`}
                      variant="ghost"
                      size="sm"
                      disabled={disabled || !value}
                      onClick={() => onChange(key, '')}
                      className="mt-xs"
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
