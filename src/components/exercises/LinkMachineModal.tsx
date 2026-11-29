/**
 * Published-machine picker for an owned exercise.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useState } from 'react'
import { Badge, Button, Callout, EmptyState, LoadingState, Modal, Text, TextField } from '@/components/ui'
import type { Exercise } from '@/types/exercise'
import type { RecognizableMachine } from '@/types/machine'

/** Props of the machine-link picker. */
export interface LinkMachineModalProps {
  /** Owned exercise being linked. */
  exercise: Exercise
  /** Published machines only. */
  machines: RecognizableMachine[]
  /** Whether the catalog is loading. */
  isLoading: boolean
  /** Catalog failure, if any. */
  loadError: string | null
  /** Retries loading the catalog. */
  onRetry: () => void
  /** Pending write state. */
  isSubmitting: boolean
  /** Spanish write failure. */
  error: string | null
  /** Sends the selected machine identifier. */
  onSubmit: (id: string) => void
  /** Dismisses the picker. */
  onClose: () => void
}

/** Offers a searchable radio list; failed submissions preserve the selection. */
export function LinkMachineModal({
  exercise,
  machines,
  isLoading,
  loadError,
  onRetry,
  isSubmitting,
  error,
  onSubmit,
  onClose,
}: LinkMachineModalProps) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(exercise.machineId ?? '')
  const visible = machines.filter((machine) =>
    `${machine.name} ${machine.muscleGroup}`
      .toLocaleLowerCase('es')
      .includes(query.trim().toLocaleLowerCase('es')),
  )
  return (
    <Modal
      open
      icon="link"
      title="Vincular máquina"
      description={`${exercise.name}. Solo puedes elegir máquinas publicadas en el catálogo.`}
      onClose={() => {
        if (!isSubmitting) onClose()
      }}
      actions={
        <>
          <Button label="Cancelar" variant="secondary" size="md" disabled={isSubmitting} onClick={onClose} />
          <Button
            label="Vincular"
            icon="link"
            size="md"
            loading={isSubmitting}
            disabled={
              isLoading || Boolean(loadError) || !machines.some((machine) => machine.machineId === selected)
            }
            onClick={() => onSubmit(selected)}
          />
        </>
      }
    >
      <TextField
        label="Buscar máquina"
        leadingIcon="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {isLoading && <LoadingState label="Cargando máquinas…" />}
      {loadError && <EmptyState title={loadError} action={{ label: 'Reintentar', onClick: onRetry }} />}
      {error && <Callout title={error} tone="warning" />}
      <div role="radiogroup" aria-label="Máquina publicada" className="flex flex-col gap-md">
        {visible.map((machine) => (
          <label
            key={machine.machineId}
            className="flex cursor-pointer items-center gap-md rounded-lg border border-line-subtle bg-surface-card p-xl"
          >
            <input
              type="radio"
              name="machine-link"
              value={machine.machineId}
              checked={selected === machine.machineId}
              disabled={isSubmitting}
              onChange={() => setSelected(machine.machineId)}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-xs">
              <Text variant="body-l-strong">{machine.name}</Text>
              <Text variant="body-m" tone="muted">
                {machine.muscleGroup}
              </Text>
            </div>
            <Badge label="Publicada" tone="tertiary" />
          </label>
        ))}
      </div>
      {!isLoading && !loadError && visible.length === 0 && (
        <EmptyState title="No hay máquinas publicadas con esta búsqueda" icon="search" />
      )}
    </Modal>
  )
}
