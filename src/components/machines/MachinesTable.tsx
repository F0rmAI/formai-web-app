/**
 * Administrator machine catalog table.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { Table, TableAction, TableCell, TableHeaderCell, TableRow } from '@/components/layout'
import { Badge, Text } from '@/components/ui'
import type { Exercise } from '@/types/exercise'
import type { Machine } from '@/types/machine'
import { formatDate, formatCount } from '@/utils/format'

/** Catalog table props. */
export interface MachinesTableProps {
  /** Machines in all lifecycle states. */
  machines: Machine[]
  /** Global exercises, including their machine links. */
  exercises: Exercise[]
  /** Opens the global exercise picker for a published machine. */
  onLinkExercise: (machine: Machine) => void
  /** Opens the unpublished guide. */
  onReview: (machine: Machine) => void
  /** Requests retirement confirmation. */
  onRetire: (machine: Machine) => void
}

/** Shows reference counts, lifecycle, guide state and permitted actions. */
export function MachinesTable({ machines, exercises, onLinkExercise, onReview, onRetire }: MachinesTableProps) {
  return (
    <Table label="Catálogo de máquinas">
      <TableRow header>
        <TableHeaderCell label="Máquina" />
        <TableHeaderCell label="Estado" width="md" />
        <TableHeaderCell label="Grupo muscular" width="lg" />
        <TableHeaderCell label="Guía" width="lg" />
        <TableHeaderCell label="Acciones" width="sm" alignEnd />
      </TableRow>
      {machines.map((machine) => (
        <TableRow key={machine.id} className={machine.status === 'RETIRED' ? 'opacity-60' : undefined}>
          <TableCell>
            <Text variant="body-l-strong">{machine.name}</Text>
            <Text variant="body-m" tone="secondary">
              {exercises.filter((exercise) => exercise.machineId === machine.id).map((exercise) => exercise.name).join(', ') || 'Sin ejercicio global vinculado'}
            </Text>
            <Text variant="body-m" tone="muted">
              {formatCount(machine.referencePhotoUrls.length, 'foto de referencia', 'fotos de referencia')}
            </Text>
          </TableCell>
          <TableCell width="md" label="Estado">
            <Badge
              label={
                machine.status === 'PUBLISHED'
                  ? 'Publicada'
                  : machine.status === 'IN_REVIEW'
                    ? 'En revisión'
                    : 'Retirada'
              }
              tone={
                machine.status === 'PUBLISHED'
                  ? 'tertiary'
                  : machine.status === 'IN_REVIEW'
                    ? 'secondary'
                    : 'neutral'
              }
            />
          </TableCell>
          <TableCell width="lg" label="Grupo muscular">
            <Text tone="secondary">{machine.muscleGroup}</Text>
          </TableCell>
          <TableCell width="lg" label="Guía">
            <Text tone="secondary">
              {machine.status === 'RETIRED'
                ? machine.retiredAt
                  ? `Retirada el ${formatDate(machine.retiredAt)}`
                  : 'Retirada'
                : machine.status === 'PUBLISHED'
                  ? machine.usageGuide.reviewedAt
                    ? `Guía aprobada el ${formatDate(machine.usageGuide.reviewedAt)}`
                    : 'Guía aprobada'
                  : machine.guideDraft
                    ? 'Borrador generado con IA'
                    : 'Pendiente de revisión'}
            </Text>
          </TableCell>
          <TableCell width="sm" actions>
            {machine.status === 'PUBLISHED' ? (
              <>
                <TableAction icon="link" label={`Vincular ejercicio global a ${machine.name}`} onClick={() => onLinkExercise(machine)} />
                <TableAction icon="block" label={`Retirar ${machine.name}`} onClick={() => onRetire(machine)} />
              </>
            ) : (
              machine.status === 'IN_REVIEW' && (
                <TableAction
                  icon="rate_review"
                  label={`Revisar guía de ${machine.name}`}
                  onClick={() => onReview(machine)}
                />
              )
            )}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  )
}
