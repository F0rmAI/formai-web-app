/**
 * Administrator-only accuracy board.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { Table, TableCell, TableHeaderCell, TableRow } from '@/components/layout'
import { Badge, Callout, Text } from '@/components/ui'
import { formatCount, formatNumber } from '@/utils/format'
import type { MachineAccuracy } from '@/types/recognition'

/** Accuracy table props. */
export interface AccuracyTableProps {
  /** Server accuracy measurements and improvement flags. */
  rows: MachineAccuracy[]
}

/** Highlights improvement candidates without manufacturing metrics. */
export function AccuracyTable({ rows }: AccuracyTableProps) {
  return (
    <Table label="Precisión por máquina">
      <TableRow header>
        <TableHeaderCell label="Máquina" />
        <TableHeaderCell label="Acierto" width="md" />
        <TableHeaderCell label="Correcciones" width="lg" />
        <TableHeaderCell label="Reconocimientos" width="lg" />
      </TableRow>
      {rows.map((row) => (
        <TableRow
          key={row.machineId}
          className={row.improvementCandidate ? 'bg-secondary-container' : undefined}
        >
          <TableCell>
            <Text variant="body-l-strong">{row.machineName}</Text>
            <Text variant="body-m" tone="muted">
              {row.muscleGroup}
            </Text>
            {row.improvementCandidate && (
              <Callout
                tone="warning"
                title="Candidata a mejora"
                description={
                  row.suggestedAction || 'Añade fotos de referencia y vuelve a entrenar el modelo.'
                }
              />
            )}
          </TableCell>
          <TableCell label="Acierto" width="md">
            <Badge
              label={`${formatNumber(row.hitRate, 'auto')} %`}
              tone={row.improvementCandidate ? 'secondary' : 'tertiary'}
            />
          </TableCell>
          <TableCell label="Correcciones" width="lg">
            <Text tone="secondary">{formatCount(row.corrections, 'corrección', 'correcciones')}</Text>
          </TableCell>
          <TableCell label="Reconocimientos" width="lg">
            <Text tone="secondary">{formatCount(row.recognitions, 'reconocimiento', 'reconocimientos')}</Text>
          </TableCell>
        </TableRow>
      ))}
    </Table>
  )
}
