/**
 * Profile tab of a client.
 *
 * @author Melina
 * @packageDocumentation
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ClientAssignmentHistory,
  ClientProfileCard,
  ClientRoutineCard,
  EditBodyProfileModal,
  EditLoadsModal,
} from '@/components/clients'
import { useClientOutlet } from '@/hooks/useClientOutlet'
import { ROUTES } from '@/navigation/routes'
import type { EditLoadsInput, UpdateBodyProfileInput } from '@/types/client'

/**
 * Shows the body profile and the current routine of a client, with the modal that edits the
 * profile, using {@link useClientOutlet} for data and actions.
 *
 * @remarks
 * Rendered inside `ClientLayoutPage`, which loads the client.
 */
export function ClientProfilePage() {
  const navigate = useNavigate()
  const {
    client,
    refetch,
    saveBodyProfile,
    isSavingProfile,
    profileError,
    profileErrorField,
    resetProfileError,
    editLoads,
    isEditingLoads,
    loadsError,
    resetLoadsError,
    showToast,
  } = useClientOutlet()
  const [isEditing, setIsEditing] = useState(false)
  const [isEditingLoadsOpen, setIsEditingLoadsOpen] = useState(false)

  const handleEditLoads = async (input: EditLoadsInput) => {
    if (!(await editLoads(input))) return
    setIsEditingLoadsOpen(false)
    showToast('Cargas guardadas · el cliente las verá al sincronizar su app')
  }

  const handleSave = async (input: UpdateBodyProfileInput) => {
    if (!(await saveBodyProfile(input))) return
    setIsEditing(false)
    showToast('Ficha actualizada')
  }

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-2xl lg:grid-cols-2">
        <ClientProfileCard
          profile={client.bodyProfile}
          onEdit={() => {
            resetProfileError()
            setIsEditing(true)
          }}
        />
        <ClientRoutineCard
          routine={client.routine}
          onRetry={refetch}
          onEdit={() => client.routine && navigate(ROUTES.routineEdit(client.routine.id))}
          onViewVersions={() => client.routine && navigate(ROUTES.routineVersions(client.routine.id))}
          onEditLoads={() => {
            resetLoadsError()
            setIsEditingLoadsOpen(true)
          }}
        />
      </div>
      <div className="mt-2xl"><ClientAssignmentHistory assignments={client.assignments} /></div>

      {isEditingLoadsOpen && client.routine && (
        <EditLoadsModal
          sessions={client.routine.sessions}
          note={client.routine.note}
          loads={client.routine.loads}
          isSubmitting={isEditingLoads}
          error={loadsError}
          onSubmit={(input) => void handleEditLoads(input)}
          onClose={() => setIsEditingLoadsOpen(false)}
        />
      )}

      {isEditing && (
        <EditBodyProfileModal
          profile={client.bodyProfile}
          isSubmitting={isSavingProfile}
          error={profileError}
          errorField={profileErrorField}
          onSubmit={(input) => void handleSave(input)}
          onClose={() => setIsEditing(false)}
        />
      )}
    </>
  )
}
