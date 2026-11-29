/**
 * Table of the exercise catalog.
 *
 * @author Christian Matos
 * @packageDocumentation
 */

import { Table, TableAction, TableCell, TableHeaderCell, TableRow } from '@/components/layout'
import { Badge, Text } from '@/components/ui'
import type { RecognizableMachine } from '@/types/machine'
import type { Exercise } from '@/types/exercise'
import { formatCount } from '@/utils/format'
import { ExerciseStatusBadge } from './ExerciseStatusBadge'

/** Says in how many routines an exercise is prescribed. */
function toUsage(exercise: Exercise): string {
  if (exercise.routineCount === 0) return 'Sin uso'
  const usage = `En ${formatCount(exercise.routineCount, 'rutina', 'rutinas')}`
  return exercise.status === 'ARCHIVED' ? `${usage} · histórico` : usage
}

/**
 * Props accepted by {@link ExercisesTable}.
 */
export interface ExercisesTableProps {
  /** Exercises to list, already filtered. */
  exercises: Exercise[]
  /** Published names used to resolve linked machine identifiers. */
  machines: RecognizableMachine[]
  /** Opens the link picker for an owned exercise. */
  onLink: (exercise: Exercise) => void
  /** Called with the exercise the user wants to archive. */
  onArchive: (exercise: Exercise) => void
  /** Called with an unused active exercise the user wants to delete. */
  onRemove: (exercise: Exercise) => void
  /** Called with the exercise the user wants to restore. */
  onRestore: (exercise: Exercise) => void
}

/**
 * Lists exercises and reports which one the user archives, removes or restores.
 *
 * @remarks
 * Exercises of the global catalog are read-only: they show no actions.
 */
export function ExercisesTable({
  exercises,
  machines,
  onLink,
  onArchive,
  onRemove,
  onRestore,
}: ExercisesTableProps) {
  return (
    <Table label="Ejercicios">
      <TableRow header>
        <TableHeaderCell label="Ejercicio" />
        <TableHeaderCell label="Estado" width="md" />
        <TableHeaderCell label="Máquina vinculada" />
        <TableHeaderCell label="Uso en rutinas" width="md" />
        <TableHeaderCell label="Acciones" width="md" alignEnd />
      </TableRow>

      {exercises.map((exercise) => (
        <TableRow key={exercise.id}>
          <TableCell>
            <Text variant="body-l-strong">{exercise.name}</Text>
            <Text variant="body-m" tone="muted">
              {[exercise.muscleGroup, exercise.equipment].filter(Boolean).join(' · ')}
            </Text>
            {exercise.origin === 'GLOBAL' ? (
              <Badge label="Global" tone="secondary" />
            ) : (
              <Badge label="Propio" tone="primary" />
            )}
          </TableCell>
          <TableCell width="md" label="Estado">
            <ExerciseStatusBadge status={exercise.status} />
          </TableCell>
          <TableCell label="Máquina vinculada">
            <Text tone="secondary">
              {exercise.machineId
                ? (machines.find((machine) => machine.machineId === exercise.machineId)?.name ??
                  'Máquina no disponible')
                : 'Sin máquina vinculada'}
            </Text>
          </TableCell>
          <TableCell width="md" label="Uso en rutinas">
            <Text tone="secondary">{toUsage(exercise)}</Text>
          </TableCell>
          <TableCell width="md" actions>
            {exercise.origin === 'OWN' && (
              <TableAction
                icon="link"
                label={`Vincular máquina a ${exercise.name}`}
                onClick={() => onLink(exercise)}
              />
            )}
            {exercise.origin === 'GLOBAL' ? null : exercise.status === 'ACTIVE' ? (
              <>
                <TableAction
                  icon="archive"
                  label={`Archivar ${exercise.name}`}
                  onClick={() => onArchive(exercise)}
                />
                {exercise.routineCount === 0 && (
                  <TableAction
                    icon="delete"
                    label={`Eliminar ${exercise.name}`}
                    onClick={() => onRemove(exercise)}
                  />
                )}
              </>
            ) : (
              <TableAction
                icon="unarchive"
                label={`Restaurar ${exercise.name}`}
                onClick={() => onRestore(exercise)}
              />
            )}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  )
}
