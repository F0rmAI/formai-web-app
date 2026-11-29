/**
 * Step-by-step page that assigns a routine to clients with their own loads.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { LoadsEditor } from '@/components/clients'
import { PageHeader } from '@/components/layout'
import {
  Button,
  Callout,
  Card,
  Chip,
  Combobox,
  Dialog,
  EmptyState,
  LoadingState,
  SelectField,
  Stepper,
  Text,
  TextField,
} from '@/components/ui'
import { useClientLoadDefaults } from '@/hooks/useClientLoadDefaults'
import { useRoutine } from '@/hooks/useRoutine'
import type { ToastLocationState } from '@/hooks/useToast'
import { ROUTES } from '@/navigation/routes'
import type { ClientSummary } from '@/types/client'
import type { ClientAssignmentLoads, Routine, TrainingDay } from '@/types/routine'
import { draftsToLoads, loadsToDrafts } from '@/utils/assignment-loads'
import { firstName, formatCount, formatDate, formatKg, parseDate, toIsoDate } from '@/utils/format'
import { TRAINING_DAYS } from '@/utils/training-days'

const STEPS = ['Clientes', 'Calendario', 'Cargas', 'Revisar']

/** Says why a client stands out in the list: its current routine or why it cannot be chosen. */
function toNote(client: ClientSummary): string {
  if (client.status === 'INACTIVE') return 'inactivo'
  if (client.status !== 'ACTIVE') return 'invitada, aún no activa su cuenta'
  return client.currentRoutine ? `tiene vigente ${client.currentRoutine}` : 'sin rutina vigente'
}

/** Says why a selected client cannot receive the routine. */
function toBlockedMessage(client: ClientSummary): string {
  const reason = client.status === 'INACTIVE' ? 'está inactivo' : 'aún no activa su cuenta'
  return `${client.fullName} ${reason} y no puede recibir rutinas. Quítalo de la selección.`
}

/** Explains how many training days the routine needs: one per session. */
function toDaysHint(sessionCount: number): string {
  return sessionCount === 1
    ? 'Esta rutina tiene 1 sesión: elige 1 día.'
    : `Esta rutina tiene ${sessionCount} sesiones: elige ${sessionCount} días.`
}

/** Formats the day before the start date, when the replaced routines are closed. */
function toClosingDate(startDate: string): string {
  const date = parseDate(startDate) ?? new Date()
  date.setDate(date.getDate() - 1)
  return formatDate(toIsoDate(date), 'long')
}

/** Lists the names of the clients of an assignment. */
function toNames(clients: ClientSummary[]): string {
  return clients.length === 1 ? clients[0].fullName : formatCount(clients.length, 'cliente', 'clientes')
}

/** Clients whose current routine is replaced by the assignment. */
type Replaced = { client: ClientSummary; routineName: string }[]

/** Renders the wizard for one loaded routine. */
function AssignWizard({ routine, preselectedId, actions }: {
  routine: Routine
  preselectedId: string | null
  actions: ReturnType<typeof useRoutine>
}) {
  const navigate = useNavigate()
  const { clients, assign, inspectAssignments, isAssigning, assignError, resetAssignError } = actions
  const [step, setStep] = useState(0)
  const [selectedIds, setSelectedIds] = useState<string[]>(preselectedId ? [preselectedId] : [])
  const [startDate, setStartDate] = useState(toIsoDate())
  const [trainingDays, setTrainingDays] = useState<TrainingDay[]>([])
  const [daysTouched, setDaysTouched] = useState(false)
  const [note, setNote] = useState('')
  const [drafts, setDrafts] = useState<Record<string, Record<string, string>>>({})
  const [activeId, setActiveId] = useState<string | null>(null)
  const [replaced, setReplaced] = useState<Replaced>([])
  const { defaults, isLoading: isLoadingDefaults } = useClientLoadDefaults(selectedIds)

  const sessions = routine.sessions
  const selected = clients.filter((client) => selectedIds.includes(client.id))
  const blocked = selected.find((client) => client.status !== 'ACTIVE')
  const daysMatch = trainingDays.length === sessions.length
  const active = selected.find((client) => client.id === activeId) ?? selected[0]

  /** Typed loads of a client: its own edits, or the loads of its latest assignment. */
  const draftsOf = (clientId: string) => drafts[clientId] ?? loadsToDrafts(sessions, defaults[clientId]?.loads ?? [])
  const loadsOf = (clientId: string) => draftsToLoads(sessions, draftsOf(clientId))
  const loadsValid = selected.every((client) => loadsOf(client.id) !== null)

  const canContinue = [
    selected.length > 0 && !blocked,
    Boolean(startDate) && daysMatch && note.length <= 500,
    loadsValid,
    true,
  ][step]

  const backTo = preselectedId ? ROUTES.client(preselectedId) : ROUTES.routine(routine.id)

  const toggleDay = (day: TrainingDay) => {
    setDaysTouched(true)
    setTrainingDays((current) => current.includes(day) ? current.filter((item) => item !== day) : [...current, day])
  }

  const setDraft = (clientId: string, key: string, value: string) =>
    setDrafts((current) => ({ ...current, [clientId]: { ...draftsOf(clientId), [key]: value } }))

  const copyTo = (targetIds: string[], sourceId: string) => {
    const source = draftsOf(sourceId)
    setDrafts((current) => ({ ...current, ...Object.fromEntries(targetIds.map((id) => [id, { ...source }])) }))
  }

  const submit = async () => {
    const loads: ClientAssignmentLoads[] = selected.flatMap((client) => {
      const clientLoads = loadsOf(client.id) ?? []
      return clientLoads.length ? [{ clientId: client.id, loads: clientLoads }] : []
    })
    const days = TRAINING_DAYS.map(({ day }) => day).filter((day) => trainingDays.includes(day))
    const result = await assign(selected.map((client) => client.id), startDate, days, note.trim() || undefined, loads)
    setReplaced([])
    if (!result.ok) return
    const state: ToastLocationState = {
      toast: `Rutina asignada a ${toNames(selected)} desde el ${formatDate(startDate, 'day')}`,
    }
    navigate(backTo, { state })
  }

  const handleAssign = async () => {
    resetAssignError()
    const result = await inspectAssignments(selected.map((client) => client.id))
    if (!result.ok) return
    const found = result.value.flatMap(({ clientId, current }) => {
      const client = selected.find((item) => item.id === clientId)
      return client && current && current.routineId !== routine.id ? [{ client, routineName: current.routineName }] : []
    })
    if (found.length === 0) void submit()
    else setReplaced(found)
  }

  return (
    <>
      <PageHeader
        breadcrumb={`Rutinas / ${routine.name} / Asignar`}
        title="Asignar rutina"
        subtitle={`${routine.name} · ${formatCount(sessions.length, 'sesión por semana', 'sesiones por semana')}`}
      />

      <Stepper steps={STEPS} current={step} label="Pasos de la asignación" className="mt-2xl" />

      <Card className="mt-2xl flex flex-col gap-xl p-2xl">
        <Text as="h2" variant="title">{STEPS[step]}</Text>

        {step === 0 && (
          <>
            <Text variant="body-m" tone="secondary">Elige a quiénes asignas esta rutina. En el paso de cargas defines los kg de cada uno.</Text>
            {clients.length === 0 ? (
              <Text tone="secondary">Aún no tienes clientes. Regístralos para asignarles una rutina.</Text>
            ) : (
              <Combobox
                label="Clientes"
                placeholder="Busca por nombre"
                emptyMessage="Ningún cliente coincide con la búsqueda."
                options={clients.map((client) => ({ value: client.id, label: client.fullName, description: toNote(client) }))}
                value={selectedIds}
                onChange={setSelectedIds}
              />
            )}
            {blocked && <Text role="alert" variant="body-m" tone="error">{toBlockedMessage(blocked)}</Text>}
          </>
        )}

        {step === 1 && (
          <>
            <TextField
              label="Fecha de inicio"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              leadingIcon="calendar_month"
            />
            <div role="group" aria-label="Días de entrenamiento" className="flex flex-col gap-md">
              <Text variant="label-m">Días de entrenamiento</Text>
              <div className="flex flex-wrap gap-sm">
                {TRAINING_DAYS.map(({ day, label }) => (
                  <Chip key={day} label={label} selected={trainingDays.includes(day)} onClick={() => toggleDay(day)} />
                ))}
              </div>
              <Text role={daysTouched && !daysMatch ? 'alert' : undefined} variant="body-m" tone={daysTouched && !daysMatch ? 'error' : 'secondary'}>
                {toDaysHint(sessions.length)}
              </Text>
            </div>
            <TextField
              multiline
              label="Nota para el cliente (opcional)"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              leadingIcon="sticky_note_2"
              helper="La verán en su app junto a la rutina. Puedes cambiarla por cliente desde su ficha."
              maxLength={500}
            />
          </>
        )}

        {step === 2 && active && (
          <>
            <Text variant="body-m" tone="secondary">
              Define los kg de cada ejercicio para cada cliente. Deja vacío para carga libre.
            </Text>
            {selected.length > 1 && (
              <div role="group" aria-label="Cliente que editas" className="flex flex-wrap gap-sm">
                {selected.map((client) => (
                  <Chip
                    key={client.id}
                    label={client.fullName}
                    icon={loadsOf(client.id) === null ? 'error' : undefined}
                    selected={client.id === active.id}
                    onClick={() => setActiveId(client.id)}
                  />
                ))}
              </div>
            )}
            {isLoadingDefaults && !drafts[active.id] ? (
              <LoadingState label="Buscando sus cargas anteriores…" />
            ) : (
              <>
                {!drafts[active.id] && defaults[active.id] && (
                  <Callout
                    tone="info"
                    icon="history"
                    title={`Precargamos las cargas de ${firstName(active.fullName)}`}
                    description={`Vienen de ${defaults[active.id]!.routineName}. Ajústalas si hace falta.`}
                  />
                )}
                {selected.length > 1 && (
                  <div className="flex flex-col gap-md md:flex-row md:items-end">
                    <Button
                      label="Aplicar a todos los clientes"
                      icon="done_all"
                      variant="secondary"
                      size="sm"
                      onClick={() => copyTo(selected.map((client) => client.id), active.id)}
                    />
                    <SelectField
                      label={`Copiar cargas a ${firstName(active.fullName)} desde`}
                      icon="content_copy"
                      placeholder="Elige un cliente"
                      value=""
                      options={selected.filter((client) => client.id !== active.id).map((client) => ({ value: client.id, label: client.fullName }))}
                      onChange={(sourceId) => sourceId && copyTo([active.id], sourceId)}
                      className="md:max-w-2/5"
                    />
                  </div>
                )}
                <LoadsEditor
                  key={active.id}
                  sessions={sessions}
                  drafts={draftsOf(active.id)}
                  onChange={(key, value) => setDraft(active.id, key, value)}
                />
              </>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <Text variant="body-m" tone="secondary">
              Desde el {formatDate(startDate, 'long')} · {TRAINING_DAYS.filter(({ day }) => trainingDays.includes(day)).map(({ label }) => label).join(', ')}
            </Text>
            {note.trim() && <Callout tone="info" icon="sticky_note_2" title="Nota para el cliente" description={note.trim()} />}
            <ul className="flex flex-col gap-md">
              {selected.map((client) => {
                const clientLoads = loadsOf(client.id) ?? []
                return (
                  <li key={client.id} className="flex flex-col gap-sm rounded-md border border-line-subtle p-xl">
                    <Text variant="body-l-strong">{client.fullName}</Text>
                    {sessions.map((session) => (
                      <Text key={session.order} variant="body-m" tone="secondary">
                        {session.label}: {session.exercises.map((exercise) => {
                          const load = clientLoads.find((item) => item.sessionOrder === session.order && item.exerciseId === exercise.exerciseId)
                          return `${exercise.exerciseName} ${load ? formatKg(load.targetLoadKg) : 'libre'}`
                        }).join(' · ')}
                      </Text>
                    ))}
                  </li>
                )
              })}
            </ul>
            {assignError && <Callout tone="warning" title={assignError} />}
          </>
        )}

        <div className="flex flex-col-reverse gap-md border-t border-line-subtle pt-xl md:flex-row md:justify-between">
          <Button label="Cancelar" variant="ghost" size="md" onClick={() => navigate(backTo)} />
          <div className="flex flex-col-reverse gap-md md:flex-row">
            {step > 0 && <Button label="Atrás" icon="arrow_back" variant="secondary" size="md" onClick={() => setStep(step - 1)} />}
            {step < STEPS.length - 1 ? (
              <Button
                label="Siguiente"
                icon="arrow_forward"
                size="md"
                disabled={!canContinue}
                onClick={() => {
                  if (step === 1) setDaysTouched(true)
                  if (canContinue) setStep(step + 1)
                }}
              />
            ) : (
              <Button label="Asignar" icon="event_available" size="md" loading={isAssigning} onClick={() => void handleAssign()} />
            )}
          </div>
        </div>
      </Card>

      <Dialog
        open={replaced.length > 0}
        icon="swap_horiz"
        title={
          replaced.length === 1
            ? `¿Reemplazar la rutina de ${firstName(replaced[0].client.fullName)}?`
            : `¿Reemplazar la rutina de ${replaced.length} clientes?`
        }
        description={
          replaced.length === 1
            ? `${replaced[0].client.fullName} tiene vigente ${replaced[0].routineName}. Se cerrará el ${toClosingDate(startDate)} y quedará en su historial.`
            : `${replaced.map(({ client }) => client.fullName).join(', ')} tienen una rutina vigente. Se cerrará el ${toClosingDate(startDate)} y quedará en su historial.`
        }
        confirmLabel={isAssigning ? 'Asignando…' : 'Reemplazar y asignar'}
        onCancel={() => setReplaced([])}
        onConfirm={() => {
          if (!isAssigning) void submit()
        }}
      />
    </>
  )
}

/** Loads the routine before mounting the wizard, so its state starts from the real sessions. */
function AssignRoutine({ routineId, preselectedId }: { routineId: string; preselectedId: string | null }) {
  const actions = useRoutine(routineId)
  const { routine, isLoading, error, refetch } = actions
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
  return <AssignWizard routine={routine} preselectedId={preselectedId} actions={actions} />
}

/**
 * Guides the trainer through assigning a routine: clients, calendar, loads per client and review.
 *
 * @remarks
 * Requires an authenticated session. The `clientId` query parameter preselects a client and sends
 * the trainer back to that client when the flow ends. Loads start from each client's latest
 * assignment; replacing a current routine asks for confirmation first.
 */
export function AssignRoutinePage() {
  const { routineId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const preselectedId = searchParams.get('clientId')
  return <AssignRoutine key={`${routineId}/${preselectedId ?? ''}`} routineId={routineId} preselectedId={preselectedId} />
}
