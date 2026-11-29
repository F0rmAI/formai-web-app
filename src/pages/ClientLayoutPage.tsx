/**
 * Frame shared by the pages of one client.
 *
 * @author Melina
 * @packageDocumentation
 */

import { useState } from 'react'
import { Outlet, useMatch, useNavigate, useParams } from 'react-router-dom'
import { ChooseRoutineModal, EditClientNameModal } from '@/components/clients'
import { PageHeader, TabBar, ToastViewport } from '@/components/layout'
import { Button, Card, Dialog, EmptyState, LoadingState, TabItem } from '@/components/ui'
import { useClientDetail } from '@/hooks/useClientDetail'
import { useRoutines } from '@/hooks/useRoutines'
import type { ClientOutletContext } from '@/hooks/useClientOutlet'
import { useToast, type ToastLocationState } from '@/hooks/useToast'
import { ROUTES } from '@/navigation/routes'
import type { ClientDetail } from '@/types/client'

/** Builds the line under the name: email and how long the client has been active. */
function toSubtitle(client: ClientDetail): string {
  const email = client.email ?? 'Aún sin correo'
  if (client.status === 'ACTIVE') return `${email} · Activo desde el ${client.activeSince}`
  if (client.status === 'INACTIVE') return `${email} · Inactivo`
  return `${email} · Aún no activa su cuenta`
}

/** Loads the routines only while the trainer is choosing one for the client. */
function ChooseRoutine({ clientId, clientName, onClose }: { clientId: string; clientName: string; onClose: () => void }) {
  const navigate = useNavigate()
  const { routines, isLoading, error } = useRoutines()
  return (
    <ChooseRoutineModal
      clientName={clientName}
      routines={routines}
      isLoading={isLoading}
      error={error}
      onSubmit={(routineId) => navigate(ROUTES.routineAssign(routineId, clientId))}
      onClose={onClose}
    />
  )
}

/** Renders the frame of one client; it is keyed by client so its state never leaks to another. */
function ClientLayout({ clientId }: { clientId: string }) {
  const navigate = useNavigate()
  const { toast, showToast } = useToast()
  const {
    client,
    isLoading,
    error,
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
    rename,
    isRenaming,
    renameError,
    resetRenameError,
    deactivate,
    isDeactivating,
  } = useClientDetail(clientId)
  const [isConfirmingDeactivation, setIsConfirmingDeactivation] = useState(false)
  const [isRenamingOpen, setIsRenamingOpen] = useState(false)
  const [isChoosingRoutine, setIsChoosingRoutine] = useState(false)
  const isWorkouts = Boolean(useMatch(ROUTES.clientWorkouts(':clientId')))
  const isProgress = Boolean(useMatch(ROUTES.clientProgress(':clientId')))

  if (!client) {
    if (isLoading) return <LoadingState label="Cargando ficha…" />
    return (
      <Card>
        <EmptyState
          title="No pudimos abrir esta ficha"
          description={error ?? 'El cliente solicitado no está disponible.'}
          icon="error"
          action={{ label: 'Reintentar', icon: 'refresh', onClick: refetch }}
        />
      </Card>
    )
  }

  const handleDeactivate = async () => {
    const result = await deactivate()
    setIsConfirmingDeactivation(false)
    if (!result.ok) {
      showToast(result.error.message, 'error')
      return
    }
    const state: ToastLocationState = { toast: `${client.fullName} fue desactivado` }
    navigate(ROUTES.clients, { state })
  }

  const handleRename = async (fullName: string) => {
    const result = await rename(fullName)
    if (!result.ok) return
    setIsRenamingOpen(false)
    showToast('Nombre actualizado')
  }

  const context: ClientOutletContext = {
    client,
    refetch,
    saveBodyProfile: async (input) => (await saveBodyProfile(input)).ok,
    isSavingProfile,
    profileError,
    profileErrorField,
    resetProfileError,
    editLoads: async (input) => (await editLoads(input)).ok,
    isEditingLoads,
    loadsError,
    resetLoadsError,
    showToast,
  }

  return (
    <>
      <PageHeader
        breadcrumb={`Clientes / ${client.fullName}`}
        title={client.fullName}
        subtitle={toSubtitle(client)}
        actions={
          <>
            <Button
              label="Editar nombre"
              icon="edit"
              variant="secondary"
              size="md"
              onClick={() => {
                resetRenameError()
                setIsRenamingOpen(true)
              }}
            />
            {client.status !== 'INACTIVE' && (
              <Button
                label="Desactivar"
                icon="person_off"
                variant="secondary"
                size="md"
                onClick={() => setIsConfirmingDeactivation(true)}
              />
            )}
            {client.status === 'ACTIVE' && (
              <Button
                label="Asignar rutina"
                icon="event_available"
                size="md"
                onClick={() => setIsChoosingRoutine(true)}
              />
            )}
          </>
        }
      />

      <TabBar label="Secciones del cliente" className="mt-xl">
        <TabItem
          label="Ficha"
          active={!isWorkouts && !isProgress}
          onClick={() => navigate(ROUTES.client(clientId))}
        />
        <TabItem label="Entrenamientos" active={isWorkouts} onClick={() => navigate(ROUTES.clientWorkouts(clientId))} />
        <TabItem label="Progreso" active={isProgress} onClick={() => navigate(ROUTES.clientProgress(clientId))} />
      </TabBar>

      <div className="mt-2xl">
        <Outlet context={context} />
        {isChoosingRoutine && (
          <ChooseRoutine clientId={client.id} clientName={client.fullName} onClose={() => setIsChoosingRoutine(false)} />
        )}
      </div>

      <Dialog
        open={isConfirmingDeactivation}
        tone="danger"
        icon="person_off"
        title={`¿Desactivar a ${client.fullName}?`}
        description="Ya no podrá iniciar sesión en la app. Su historial de entrenamientos se conserva para que lo consultes."
        confirmLabel={isDeactivating ? 'Desactivando…' : 'Desactivar'}
        onCancel={() => setIsConfirmingDeactivation(false)}
        onConfirm={() => {
          if (!isDeactivating) void handleDeactivate()
        }}
      />
      {isRenamingOpen && (
        <EditClientNameModal
          fullName={client.fullName}
          isSubmitting={isRenaming}
          error={renameError}
          onSubmit={(name) => void handleRename(name)}
          onClose={() => setIsRenamingOpen(false)}
        />
      )}
      <ToastViewport message={toast?.message} tone={toast?.tone} />
    </>
  )
}

/**
 * Shows the header, tabs, rename modal, routine chooser and deactivation dialog shared by one client, using
 * {@link useClientDetail} for data and actions; the selected tab renders inside it.
 *
 * @remarks
 * Requires an authenticated session; the route guard redirects otherwise. Child pages read the
 * client with `useClientOutlet`.
 */
export function ClientLayoutPage() {
  const { clientId = '' } = useParams()
  return <ClientLayout key={clientId} clientId={clientId} />
}
