/**
 * Global exercise picker for a published machine.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useState } from 'react'
import { Button, Callout, EmptyState, LoadingState, Modal, SelectField } from '@/components/ui'
import type { Exercise } from '@/types/exercise'
import type { Machine } from '@/types/machine'

/** Props accepted by the global exercise link picker. */
export interface LinkGlobalExerciseModalProps {
  /** Published machine that will receive the link. */
  machine: Machine
  /** Global exercises and their existing links. */
  exercises: Exercise[]
  /** Pending catalog request. */
  isLoading: boolean
  /** Spanish catalog failure. */
  loadError: string | null
  /** Retries the catalog request. */
  onRetry: () => void
  /** Pending link request. */
  isSubmitting: boolean
  /** Spanish link failure. */
  error: string | null
  /** Submits the selected global exercise identifier. */
  onSubmit: (exerciseId: string) => void
  /** Dismisses the picker. */
  onClose: () => void
}

/** Selects a global exercise and preserves selection after failed writes. Mount only while open. */
export function LinkGlobalExerciseModal({ machine, exercises, isLoading, loadError, onRetry, isSubmitting, error, onSubmit, onClose }: LinkGlobalExerciseModalProps) {
  const [selected, setSelected] = useState('')
  return (
    <Modal open icon="link" title="Vincular ejercicio global" description={machine.name}
      onClose={() => { if (!isSubmitting) onClose() }}
      actions={<>
        <Button label="Cancelar" variant="secondary" size="md" disabled={isSubmitting} onClick={onClose} />
        <Button label="Vincular" icon="link" size="md" loading={isSubmitting}
          disabled={isLoading || Boolean(loadError) || !exercises.some((exercise) => exercise.id === selected)}
          onClick={() => { if (!isSubmitting) onSubmit(selected) }} />
      </>}
    >
      {isLoading && <LoadingState label="Cargando ejercicios globales…" />}
      {loadError && <EmptyState title={loadError} action={{ label: 'Reintentar', onClick: onRetry }} />}
      {error && <Callout title={error} tone="warning" />}
      <SelectField label="Ejercicio global" value={selected} onChange={setSelected} disabled={isSubmitting || isLoading || Boolean(loadError)}
        placeholder="Elige un ejercicio" options={exercises.map((exercise) => ({ value: exercise.id, label: exercise.name }))} />
      {!isLoading && !loadError && !exercises.length && <EmptyState title="No hay ejercicios globales disponibles" />}
    </Modal>
  )
}
