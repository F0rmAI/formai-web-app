/**
 * Modal that edits loads and note for a client's current assignment.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { useId, useState, type FormEvent } from 'react'
import { Button, Callout, Modal, TextField } from '@/components/ui'
import type { EditLoadsInput } from '@/types/client'
import type { AssignmentLoad, RoutineSession } from '@/types/routine'
import { assignmentLoadKey, parseAssignmentLoad } from '@/utils/assignment-loads'
import { LoadsEditor } from './LoadsEditor'

/** Props accepted by {@link EditLoadsModal}. */
export interface EditLoadsModalProps {
  /** Sessions of the routine's current version. */
  sessions: RoutineSession[]
  /** Saved note, or null. */
  note: string | null
  /** Assigned loads; omitted exercises use free load. */
  loads: AssignmentLoad[]
  /** Whether the changes are being saved. */
  isSubmitting: boolean
  /** Spanish save failure. */
  error: string | null
  /** Replaces the note and complete list of loads. */
  onSubmit: (input: EditLoadsInput) => void
  /** Dismisses the modal. */
  onClose: () => void
}

/** Edits kg and note, omitting cleared exercises from the replacement list. Mount only while open. */
export function EditLoadsModal({ sessions, note: savedNote, loads, isSubmitting, error, onSubmit, onClose }: EditLoadsModalProps) {
  const formId = useId()
  const [note, setNote] = useState(savedNote ?? '')
  const [drafts, setDrafts] = useState<Record<string, string>>(() => Object.fromEntries(
    loads.map((load) => [assignmentLoadKey(load.sessionOrder, load.exerciseId), String(load.targetLoadKg)]),
  ))
  const entries = sessions.flatMap((session) => session.exercises.map((exercise) => ({
    session, exercise, key: assignmentLoadKey(session.order, exercise.exerciseId),
  })))
  const isValid = entries.length > 0 && note.length <= 500 && entries.every(({ key }) => !Number.isNaN(parseAssignmentLoad(drafts[key] ?? '')))
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!isValid || isSubmitting) return
    const changed = entries.flatMap(({ session, exercise, key }) => {
      const targetLoadKg = parseAssignmentLoad(drafts[key] ?? '')
      return targetLoadKg === null ? [] : [{ sessionOrder: session.order, exerciseId: exercise.exerciseId, targetLoadKg }]
    })
    onSubmit({ note: note.trim(), loads: changed })
  }
  return (
    <Modal
      open
      onClose={() => { if (!isSubmitting) onClose() }}
      title="Editar cargas"
      description="Define la carga en kg para este cliente. Deja vacío para carga libre."
      icon="tune"
      actions={<>
        <Button label="Cancelar" variant="secondary" size="md" disabled={isSubmitting} onClick={onClose} />
        <Button label="Guardar cargas" icon="save" size="md" type="submit" form={formId} loading={isSubmitting} disabled={!isValid} />
      </>}
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-xl">
        {error && <Callout title={error} tone="warning" />}
        <TextField multiline label="Nota para el cliente (opcional)" value={note} disabled={isSubmitting}
          onChange={(event) => setNote(event.target.value)} leadingIcon="sticky_note_2"
          helper="La verá en su app junto a la rutina." maxLength={500} />
        <LoadsEditor sessions={sessions} drafts={drafts} disabled={isSubmitting}
          onChange={(key, value) => setDrafts((current) => ({ ...current, [key]: value }))} />
      </form>
    </Modal>
  )
}
