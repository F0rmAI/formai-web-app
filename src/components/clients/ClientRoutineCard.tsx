/**
 * Card with the routine a client follows today.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { Badge, Button, Callout, Card, EmptyState, Text } from '@/components/ui'
import type { CurrentRoutine } from '@/types/client'
import { formatKg } from '@/utils/format'
import { formatTrainingDays } from '@/utils/training-days'

/**
 * Props accepted by {@link ClientRoutineCard}.
 */
export interface ClientRoutineCardProps {
  /** Routine followed today, or `null` when the client has none. */
  routine: CurrentRoutine | null
  /** Called when the user asks to edit the routine. */
  onEdit: () => void
  /** Called when the user asks for the version history of the routine. */
  onViewVersions: () => void
  /** Called when the user asks to set this client's own loads and note. */
  onEditLoads: () => void
  /** Reloads the routine after a failed read. */
  onRetry: () => void
}

/**
 * Shows every exercise with its assigned kg or free load, and the trainer's note.
 */
export function ClientRoutineCard({ routine, onEdit, onViewVersions, onEditLoads, onRetry }: ClientRoutineCardProps) {
  return (
    <Card className="flex flex-col gap-xl p-2xl">
      <div className="flex items-center justify-between gap-xl">
        <Text as="h2" variant="title">
          Rutina vigente
        </Text>
        {routine && <Badge label="Vigente" tone="tertiary" />}
      </div>

      {routine ? (
        <>
          <Text variant="headline">{routine.name}</Text>
          <Text variant="body-m" tone="secondary">
            Asignada desde el {routine.assignedSince}
            {routine.version !== null && ` · versión ${routine.version}`}
          </Text>
          <Text variant="body-m" tone="secondary">Días de entrenamiento: {formatTrainingDays(routine.trainingDays)}</Text>
          {routine.sessions.map((session) => (
            <div key={session.order} className="flex flex-col gap-sm">
              <Text variant="label-m">{session.label}</Text>
              <ul className="flex flex-col gap-sm">
                {session.exercises.map((exercise) => {
                  const load = routine.loads.find((item) => item.sessionOrder === session.order && item.exerciseId === exercise.exerciseId)
                  return (
                    <li key={exercise.exerciseId}>
                      <Text variant="body-m" tone="secondary">
                        {exercise.exerciseName} · {exercise.sets} × {exercise.reps} · {load ? formatKg(load.targetLoadKg) : 'Carga libre'} · {exercise.restSeconds} s
                      </Text>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
          {routine.note && <Callout title="Nota para el cliente" description={routine.note} tone="info" />}
          {routine.version === null && (
            <>
              <Callout title="No pudimos cargar los ejercicios de la rutina" description="Reintenta antes de editar las cargas; tus cargas guardadas se conservan." tone="warning" />
              <Button label="Reintentar rutina" variant="secondary" size="sm" onClick={onRetry} />
            </>
          )}
          <div className="flex flex-wrap gap-md">
            <Button label="Editar cargas" icon="tune" size="sm" disabled={routine.version === null} onClick={onEditLoads} />
            <Button label="Editar rutina" icon="edit_note" variant="secondary" size="sm" onClick={onEdit} />
            <Button label="Ver versiones" icon="history" variant="secondary" size="sm" onClick={onViewVersions} />
          </div>
        </>
      ) : (
        <EmptyState
          title="Sin rutina vigente"
          description="Asígnale una rutina para que la vea en su app."
          icon="event_busy"
        />
      )}
    </Card>
  )
}
