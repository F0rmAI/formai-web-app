/**
 * Trainer usage table, without administrator accuracy metrics.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { Table, TableAction, TableCell, TableHeaderCell, TableRow } from '@/components/layout'
import { Badge, Text } from '@/components/ui'
import { formatCount } from '@/utils/format'
import type { MachineUsage } from '@/types/recognition'

/** Usage table props. */
export interface UsageTableProps {
  /** Report rows scoped to the trainer's clients. */
  rows: MachineUsage[]
  /** Marks a stable machine as unstable. */
  onFlag: (id: string) => void
  /** Blocks repeated flag submissions. */
  isFlagging: boolean
}

/** Renders counts and the authoritative stability badge. */
export function UsageTable({ rows, onFlag, isFlagging }: UsageTableProps) {
  return (
    <Table label="Uso de máquinas">
      <TableRow header>
        <TableHeaderCell label="Máquina" />
        <TableHeaderCell label="Estado" width="md" />
        <TableHeaderCell label="Reconocimientos" width="lg" />
        <TableHeaderCell label="Guías reproducidas" width="lg" />
      </TableRow>
      {rows.map((row) => (
        <TableRow key={row.machineId}>
          <TableCell>
            <Text variant="body-l-strong">{row.machineName}</Text>
            <Text variant="body-m" tone="muted">
              {row.muscleGroup}
            </Text>
          </TableCell>
          <TableCell label="Estado" width="md">
            <div className="flex items-center gap-xs">
              <Badge
                label={row.stability === 'UNSTABLE' ? 'Inestable' : 'Estable'}
                tone={row.stability === 'UNSTABLE' ? 'secondary' : 'neutral'}
              />
              {row.stability === 'STABLE' && (
                <TableAction
                  icon="flag"
                  label={`Reportar inestabilidad de ${row.machineName}`}
                  disabled={isFlagging}
                  onClick={() => onFlag(row.machineId)}
                />
              )}
            </div>
          </TableCell>
          <TableCell label="Reconocimientos" width="lg">
            <Text tone="secondary">{formatCount(row.recognitions, 'reconocimiento', 'reconocimientos')}</Text>
          </TableCell>
          <TableCell label="Guías reproducidas" width="lg">
            <Text tone="secondary">{formatCount(row.guideViews, 'reproducción', 'reproducciones')}</Text>
          </TableCell>
        </TableRow>
      ))}
    </Table>
  )
}
