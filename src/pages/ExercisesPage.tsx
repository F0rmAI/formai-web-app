/**
 * Exercises page.
 *
 * @author Christian Matos
 * @packageDocumentation
 */

import { useState } from 'react'
import { CreateExerciseModal, ExercisesTable, LinkMachineModal } from '@/components/exercises'
import { FilterBar, FilterField, PageHeader, ToastViewport } from '@/components/layout'
import {
  Button,
  Callout,
  Card,
  Dialog,
  EmptyState,
  LoadingState,
  SelectField,
  type SelectOption,
} from '@/components/ui'
import { useExercises } from '@/hooks/useExercises'
import { useRecognizableMachines } from '@/hooks/useRecognizableMachines'
import { useExerciseMachineLink } from '@/hooks/useExerciseMachineLink'
import { useToast } from '@/hooks/useToast'
import type { CreateExerciseInput, Exercise, ExerciseOrigin, ExerciseStatus } from '@/types/exercise'

/** Options of the status filter. */
const statusOptions: SelectOption<ExerciseStatus>[] = [
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'ARCHIVED', label: 'Archivados' },
]

/** Options of the origin filter; the empty value keeps both. */
const originOptions: SelectOption<ExerciseOrigin | ''>[] = [
  { value: '', label: 'Todos' },
  { value: 'GLOBAL', label: 'Catálogo global' },
  { value: 'OWN', label: 'Mis ejercicios' },
]

/**
 * Shows the exercise catalog of the trainer by status, with the modal that adds an exercise and
 * the dialogs that archive or remove one, using {@link useExercises} for data and actions.
 *
 * @remarks
 * Requires an authenticated session; the route guard redirects otherwise.
 */
export function ExercisesPage() {
  const { toast, showToast } = useToast()
  const {
    exercises,
    status,
    setStatus,
    filters,
    setFilters,
    muscleGroups,
    isLoadingMuscleGroups,
    muscleGroupsError,
    retryMuscleGroups,
    isLoading,
    error,
    refetch,
    createExercise,
    isCreating,
    createError,
    resetCreateError,
    archiveExercise,
    restoreExercise,
    removeExercise,
    isRemoving,
    isChangingStatus,
  } = useExercises()
  const machines = useRecognizableMachines()
  const linking = useExerciseMachineLink()
  const [exerciseToLink, setExerciseToLink] = useState<Exercise | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [exerciseToArchive, setExerciseToArchive] = useState<Exercise | null>(null)
  const [exerciseToRemove, setExerciseToRemove] = useState<Exercise | null>(null)
  const isArchivedView = status === 'ARCHIVED'

  const openCreate = () => {
    resetCreateError()
    setIsCreateOpen(true)
  }

  const handleCreate = async (input: CreateExerciseInput) => {
    const result = await createExercise(input)
    if (!result.ok) return
    setIsCreateOpen(false)
    setStatus('ACTIVE')
    showToast('Ejercicio creado y visible en el catálogo')
  }

  const handleArchive = async (exercise: Exercise) => {
    const result = await archiveExercise(exercise.id)
    setExerciseToArchive(null)
    if (result.ok) showToast('Ejercicio archivado · las rutinas no cambian')
    else showToast(result.error.message, 'error')
  }

  const handleRestore = async (exercise: Exercise) => {
    const result = await restoreExercise(exercise.id)
    if (result.ok) showToast('Ejercicio restaurado · vuelve a estar disponible')
    else showToast(result.error.message, 'error')
  }

  const handleRemove = async (exercise: Exercise) => {
    const result = await removeExercise(exercise.id)
    setExerciseToRemove(null)
    if (result.ok) showToast('Ejercicio eliminado del catálogo')
    else showToast(result.error.message, 'error')
  }

  return (
    <>
      <PageHeader
        breadcrumb="Inicio / Ejercicios"
        title="Ejercicios"
        subtitle={
          isArchivedView
            ? 'Ejercicios archivados: no aparecen al armar rutinas, pero conservan su historial.'
            : 'El catálogo global de ejercicios y los tuyos, para armar rutinas.'
        }
        actions={<Button label="Nuevo ejercicio" icon="add" size="md" onClick={openCreate} />}
      />

      <div className="mt-2xl flex flex-col gap-2xl">
        <Callout
          icon="link"
          title="Vincula cada ejercicio con su máquina"
          description="Cuando tu cliente escanee esa máquina, verá su guía junto a la prescripción del ejercicio."
        />
        {machines.error && (
          <EmptyState
            title={machines.error}
            action={{ label: 'Reintentar máquinas', onClick: machines.refetch }}
          />
        )}
        <FilterBar>
          <FilterField>
            <SelectField label="Estado" value={status} options={statusOptions} onChange={setStatus} />
          </FilterField>
          <FilterField>
            <SelectField
              label="Origen"
              value={filters.origin ?? ''}
              options={originOptions}
              onChange={(origin) => setFilters((current) => ({ ...current, origin: origin || undefined }))}
            />
          </FilterField>
          <FilterField>
            <SelectField
              label="Grupo muscular"
              value={filters.muscleGroup ?? ''}
              options={[
                { value: '', label: 'Todos' },
                ...muscleGroups.map((group) => ({ value: group, label: group })),
              ]}
              onChange={(muscleGroup) =>
                setFilters((current) => ({ ...current, muscleGroup: muscleGroup || undefined }))
              }
            />
          </FilterField>
        </FilterBar>

        {muscleGroupsError && (
          <EmptyState
            title={muscleGroupsError}
            icon="error"
            action={{ label: 'Reintentar grupos musculares', onClick: retryMuscleGroups }}
          />
        )}
        {isLoadingMuscleGroups && <LoadingState label="Cargando grupos musculares…" />}
        {isLoading && exercises.length === 0 && <LoadingState label="Cargando ejercicios…" />}

        {error && (
          <Card>
            <EmptyState
              title="No pudimos cargar tus ejercicios"
              description={error}
              icon="error"
              action={{ label: 'Reintentar', icon: 'refresh', onClick: refetch }}
            />
          </Card>
        )}

        {!error && exercises.length > 0 && (
          <ExercisesTable
            exercises={exercises}
            machines={machines.machines}
            onLink={(exercise) => {
              if (exercise.origin === 'OWN') {
                linking.reset()
                setExerciseToLink(exercise)
              }
            }}
            onArchive={setExerciseToArchive}
            onRemove={setExerciseToRemove}
            onRestore={(exercise) => {
              if (!isChangingStatus) void handleRestore(exercise)
            }}
          />
        )}

        {!isLoading && !error && exercises.length === 0 && (
          <Card>
            {isArchivedView ? (
              <EmptyState
                title="No hay ejercicios archivados"
                description="Cuando archives un ejercicio, aparecerá aquí para que puedas restaurarlo."
                icon="inventory_2"
              />
            ) : (
              <EmptyState
                title="No hay ejercicios con estos filtros"
                description="Cambia los filtros o crea un ejercicio propio que no esté en el catálogo global."
                icon="exercise"
                action={{ label: 'Nuevo ejercicio', icon: 'add', onClick: openCreate }}
              />
            )}
          </Card>
        )}
      </div>

      {isCreateOpen && (
        <CreateExerciseModal
          muscleGroups={muscleGroups}
          isSubmitting={isCreating}
          error={createError}
          onSubmit={(input) => void handleCreate(input)}
          onClose={() => setIsCreateOpen(false)}
        />
      )}

      {exerciseToLink && (
        <LinkMachineModal
          exercise={exerciseToLink}
          machines={machines.machines}
          isLoading={machines.isLoading}
          loadError={machines.error}
          onRetry={machines.refetch}
          isSubmitting={linking.isRunning}
          error={linking.error?.message ?? null}
          onClose={() => setExerciseToLink(null)}
          onSubmit={async (machineId) => {
            if (linking.isRunning || exerciseToLink.origin !== 'OWN') return
            const result = await linking.run(exerciseToLink.id, machineId)
            if (result.ok) {
              setExerciseToLink(null)
              refetch()
              showToast('Ejercicio vinculado · la guía aparecerá en las rutinas que lo usan')
            } else machines.refetch()
          }}
        />
      )}
      <Dialog
        open={Boolean(exerciseToArchive)}
        icon="inventory_2"
        title="¿Archivar este ejercicio?"
        description="Si el ejercicio se usa en alguna rutina no puede eliminarse, pero sí archivarse: dejará de aparecer al crear rutinas y las rutinas actuales no cambian. Lo verás en el filtro «Archivados»."
        cancelLabel="Cerrar"
        confirmLabel={isChangingStatus ? 'Archivando…' : 'Archivar ejercicio'}
        onCancel={() => setExerciseToArchive(null)}
        onConfirm={() => {
          if (exerciseToArchive && !isChangingStatus) void handleArchive(exerciseToArchive)
        }}
      />
      <Dialog
        open={Boolean(exerciseToRemove)}
        tone="danger"
        icon="delete"
        title={`¿Eliminar ${exerciseToRemove?.name ?? 'este ejercicio'}?`}
        description="Se eliminará del catálogo. Esta acción no se puede deshacer."
        confirmLabel={isRemoving ? 'Eliminando…' : 'Eliminar ejercicio'}
        onCancel={() => setExerciseToRemove(null)}
        onConfirm={() => {
          if (exerciseToRemove && !isRemoving) void handleRemove(exerciseToRemove)
        }}
      />
      <ToastViewport message={toast?.message} tone={toast?.tone} />
    </>
  )
}
