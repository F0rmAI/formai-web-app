/**
 * Modal that chooses which routine to assign to one client.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { useId, useState, type FormEvent } from 'react'
import { Button, Callout, Modal, SelectField, Text } from '@/components/ui'

/** Routine offered in the list. */
export interface RoutineChoice {
  /** Identifier of the routine. */
  id: string
  /** Name shown in the list. */
  name: string
}

/**
 * Props accepted by {@link ChooseRoutineModal}.
 */
export interface ChooseRoutineModalProps {
  /** Name of the client that receives the routine. */
  clientName: string
  /** Routines the trainer can assign. */
  routines: RoutineChoice[]
  /** Whether the routines are still loading. */
  isLoading: boolean
  /** Message of the failed routines read. */
  error: string | null
  /** Called with the routine chosen. */
  onSubmit: (routineId: string) => void
  /** Called when the user cancels or dismisses the modal. */
  onClose: () => void
}

/**
 * Lets the trainer pick one of their routines before opening the assignment steps for a client.
 *
 * @remarks
 * Mount it only while it is open.
 */
export function ChooseRoutineModal({ clientName, routines, isLoading, error, onSubmit, onClose }: ChooseRoutineModalProps) {
  const formId = useId()
  const [routineId, setRoutineId] = useState('')

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (routineId) onSubmit(routineId)
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Asignar rutina"
      description={`Elige la rutina para ${clientName}. Luego defines días y cargas.`}
      icon="event_available"
      actions={
        <>
          <Button label="Cancelar" variant="secondary" size="md" onClick={onClose} />
          <Button label="Continuar" icon="arrow_forward" size="md" type="submit" form={formId} disabled={!routineId} />
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-xl">
        {error && <Callout tone="warning" title={error} />}
        {!isLoading && !error && routines.length === 0 ? (
          <Text tone="secondary">Aún no tienes rutinas. Crea una para asignarla.</Text>
        ) : (
          <SelectField
            label="Rutina"
            icon="fitness_center"
            placeholder={isLoading ? 'Cargando rutinas…' : 'Elige una rutina'}
            value={routineId}
            options={routines.map((routine) => ({ value: routine.id, label: routine.name }))}
            onChange={setRoutineId}
            disabled={isLoading}
          />
        )}
      </form>
    </Modal>
  )
}
