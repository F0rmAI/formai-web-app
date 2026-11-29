/**
 * Detail page of one routine.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { DuplicateRoutineModal, RoutineSessionCard, RoutineStatusBadge } from '@/components/routines'
import { PageHeader, ToastViewport } from '@/components/layout'
import { Badge, Button, Card, EmptyState, LoadingState } from '@/components/ui'
import { useRoutine } from '@/hooks/useRoutine'
import { useToast, type ToastLocationState } from '@/hooks/useToast'
import { ROUTES } from '@/navigation/routes'
import { formatCount } from '@/utils/format'

/** Renders the detail of one routine; it is keyed by routine so its state never leaks to another. */
function RoutineDetail({ routineId }: { routineId: string }) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const {
    routine,
    isLoading,
    error,
    refetch,
    duplicate,
    isDuplicating,
    duplicateError,
    resetDuplicateError,
  } = useRoutine(routineId)
  const [isDuplicateOpen, setIsDuplicateOpen] = useState(false)

  if (!routine) {
    if (isLoading) return <LoadingState label="Cargando rutina…" />
    return (
      <Card>
        <EmptyState
          title="No pudimos abrir esta rutina"
          description={error ?? 'La rutina solicitada no está disponible.'}
          icon="error"
          action={{ label: 'Reintentar', icon: 'refresh', onClick: refetch }}
        />
      </Card>
    )
  }

  const handleDuplicate = async (name: string) => {
    const result = await duplicate(name)
    if (!result.ok) return
    const state: ToastLocationState = { toast: 'Rutina duplicada · edítala antes de asignarla' }
    navigate(ROUTES.routine(result.value.id), { state })
  }

  const assigned = routine.assignedClients
  const sessions = formatCount(routine.sessions.length, 'sesión por semana', 'sesiones por semana')

  return (
    <>
      <PageHeader
        breadcrumb={`Rutinas / ${routine.name}`}
        title={routine.name}
        subtitle={
          assigned.length > 0
            ? `${sessions} · asignada a ${formatCount(assigned.length, 'cliente', 'clientes')}`
            : `${sessions} · creada el ${routine.createdAtLabel}`
        }
        actions={
          <>
            <Button
              label="Duplicar"
              icon="content_copy"
              variant="secondary"
              size="md"
              onClick={() => {
                resetDuplicateError()
                setIsDuplicateOpen(true)
              }}
            />
              <Button
                label="Asignar a clientes"
                icon="group_add"
                size="md"
                onClick={() => navigate(ROUTES.routineAssign(routine.id))}
              />
          </>
        }
      />

      <div className="mt-xl flex flex-wrap gap-md">
        <RoutineStatusBadge status={routine.status} />
        <Badge
          label={assigned.length > 0 ? assigned.join(', ') : 'Sin clientes asignados'}
          tone="neutral"
          icon="group"
        />
      </div>

      <div className="mt-2xl grid grid-cols-1 items-start gap-xl md:grid-cols-2 xl:grid-cols-3">
        {routine.sessions.map((session) => (
          <RoutineSessionCard key={session.order} session={session} />
        ))}
      </div>

      {isDuplicateOpen && (
        <DuplicateRoutineModal
          routineName={routine.name}
          isSubmitting={isDuplicating}
          error={duplicateError}
          onSubmit={(name) => void handleDuplicate(name)}
          onClose={() => setIsDuplicateOpen(false)}
        />
      )}

      <ToastViewport message={toast?.message} tone={toast?.tone} />
    </>
  )
}

/**
 * Shows one routine with its sessions, its status and its clients, the modal that duplicates
 * it and the entry to assign it, using {@link useRoutine} for data and actions.
 *
 * @remarks
 * Requires an authenticated session; the route guard redirects otherwise. Assigning opens the
 * step-by-step assignment page.
 */
export function RoutineDetailPage() {
  const { routineId = '' } = useParams()
  return <RoutineDetail key={routineId} routineId={routineId} />
}
