/**
 * Administrator machine catalog page.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader, ToastViewport } from '@/components/layout'
import { LinkGlobalExerciseModal, MachinesTable } from '@/components/machines'
import { Button, Dialog, EmptyState, LoadingState } from '@/components/ui'
import { useGlobalExercises } from '@/hooks/useGlobalExercises'
import { useExerciseMachineLink } from '@/hooks/useExerciseMachineLink'
import { useMachines } from '@/hooks/useMachines'
import { useToast } from '@/hooks/useToast'
import { ROUTES } from '@/navigation/routes'
import type { Machine } from '@/types/machine'

/** Lists lifecycle states and confirms retirement while preserving server history. */
export function MachinesPage() {
  const navigate = useNavigate()
  const catalog = useMachines()
  const globals = useGlobalExercises()
  const linking = useExerciseMachineLink()
  const [linkingMachine, setLinkingMachine] = useState<Machine | null>(null)
  const { toast, showToast } = useToast()
  const [retiring, setRetiring] = useState<Machine | null>(null)
  return (
    <>
      <PageHeader
        breadcrumb="Inicio / Máquinas"
        title="Catálogo de máquinas"
        subtitle="Registra máquinas y publica sus guías después de revisarlas."
        actions={
          <Button
            label="Registrar máquina"
            icon="add"
            size="md"
            onClick={() => navigate(ROUTES.machineNew)}
          />
        }
      />
      <div className="mt-2xl flex flex-col gap-2xl">
        {globals.error && <EmptyState title={globals.error} action={{ label: 'Reintentar ejercicios globales', onClick: globals.refetch }} />}
        {catalog.isLoading && <LoadingState label="Cargando máquinas…" />}
        {catalog.error && (
          <EmptyState
            title={catalog.error}
            icon="error"
            action={{ label: 'Reintentar', onClick: catalog.refetch }}
          />
        )}
        {catalog.machines.length > 0 && (
          <MachinesTable
            machines={catalog.machines}
            exercises={globals.exercises}
            onLinkExercise={(machine) => { linking.reset(); setLinkingMachine(machine) }}
            onReview={(machine) => navigate(ROUTES.machineReview(machine.id))}
            onRetire={setRetiring}
          />
        )}
        {!catalog.isLoading && !catalog.error && !catalog.machines.length && (
          <EmptyState
            title="Todavía no hay máquinas"
            description="Registra una máquina para revisar y publicar su guía."
            icon="precision_manufacturing"
          />
        )}
      </div>
      {linkingMachine && <LinkGlobalExerciseModal
        key={linkingMachine.id} machine={linkingMachine} exercises={globals.exercises}
        isLoading={globals.isLoading} loadError={globals.error} onRetry={globals.refetch}
        isSubmitting={linking.isRunning} error={linking.error?.message ?? null}
        onClose={() => setLinkingMachine(null)}
        onSubmit={async (exerciseId) => {
          if (linking.isRunning || linkingMachine.status !== 'PUBLISHED') return
          const result = await linking.run(exerciseId, linkingMachine.id)
          if (!result.ok) return
          globals.refetch()
          showToast('Ejercicio global vinculado')
          setLinkingMachine(null)
        }}
      />}
      <Dialog
        open={Boolean(retiring)}
        tone="danger"
        icon="block"
        title="¿Retirar esta máquina del catálogo?"
        description="Dejará de ofrecerse en el reconocimiento y en la selección manual. Los registros y las guías ya vistas se conservan."
        confirmLabel={catalog.isRetiring ? 'Retirando…' : 'Retirar'}
        onCancel={() => {
          if (!catalog.isRetiring) setRetiring(null)
        }}
        onConfirm={async () => {
          if (!retiring || catalog.isRetiring) return
          const result = await catalog.retire(retiring.id)
          if (result.ok) {
            showToast(`${retiring.name} retirada del catálogo`)
            setRetiring(null)
            globals.refetch()
          } else showToast(result.error.message, 'error')
        }}
      />
      <ToastViewport message={toast?.message} tone={toast?.tone} />
    </>
  )
}
