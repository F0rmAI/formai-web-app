/**
 * Service for the clients of a trainer.
 *
 * @author Melina
 * @packageDocumentation
 */

import type {
  ActivationCode,
  BodyProfile,
  ClientDetail,
  ClientAssignment,
  ClientStatus,
  ClientStatusFilter,
  ClientSummary,
  CurrentRoutine,
  EditLoadsInput,
  RegisterClientInput,
  UpdateBodyProfileInput,
} from '@/types/client'
import type { AssignmentLoad, RoutineSession, TrainingDay } from '@/types/routine'
import { formatDate, formatDateTime } from '@/utils/format'
import { ApiError, apiClient } from './api-client'
import { ServiceError, throwServiceError } from './service-error'

/**
 * Codes reported by {@link clientsService}.
 *
 * @remarks
 * - `CLIENT_NOT_FOUND`: the client does not exist or belongs to another trainer.
 * - `INVALID_CLIENT_NAME`: the server rejected the full name.
 * - `INVALID_BODY_PROFILE`: the server rejected the profile values.
 * - `UNEXPECTED`: any other failure.
 */
export type ClientsErrorCode =
  | 'CLIENT_NOT_FOUND'
  | 'INVALID_CLIENT_NAME'
  | 'INVALID_BODY_PROFILE'
  | 'INVALID_GOAL'
  | 'INVALID_HEIGHT'
  | 'INVALID_WEIGHT'
  | 'ALREADY_ACTIVATED'
  | 'NO_CURRENT_ASSIGNMENT'
  | 'INVALID_LOAD'
  | 'UNEXPECTED'

/** Page size that fits the whole portfolio of a trainer in one request. */
const PAGE_SIZE = 100

/** Lifetime of an activation code in the backend, in milliseconds. */
const ACTIVATION_CODE_VALIDITY_MS = 72 * 60 * 60 * 1000

interface ClientResource {
  id: string
  fullName: string
  email: string | null
  status: string
  registeredAt: string
}

interface ClientPageResource {
  content: ClientResource[]
}

interface ClientOverviewResource {
  clientId: string
  fullName: string
  status: string
  activeRoutineName: string | null
  lastWorkoutOn: string | null
}

interface ClientOverviewPageResource {
  content: ClientOverviewResource[]
}

interface RegisteredClientResource {
  id: string
  fullName: string
  status: string
  activationCode: string
  activationCodeExpiresAt: string
}

interface ActivationCodeResource {
  clientId: string
  activationCode: string
  expiresAt: string
}

interface BodyProfileResource {
  goal: string
  heightCm: number
  weightKg: number
  restrictions: string | null
  weightHistory: { weightKg: number; recordedOn: string }[]
}

interface AssignmentResource {
  clientId: string
  routineId: string
  routineName: string | null
  startDate: string
  endDate: string | null
  trainingDays: TrainingDay[]
  current: boolean
  note: string | null
  loads: AssignmentLoad[] | null
}

interface RoutineVersionHolder {
  currentVersion: number
  sessions: RoutineSession[]
}

function toLoads(loads: AssignmentLoad[] | null): AssignmentLoad[] {
  return (loads ?? []).map((load) => ({
    sessionOrder: load.sessionOrder,
    exerciseId: load.exerciseId,
    targetLoadKg: Number(load.targetLoadKg),
  }))
}

// The list endpoint does not return the expiration of the activation code. Expirations learned in
// this session (register or regenerate) are kept so a regenerated code is not shown as expired.
const invitationExpiresAt = new Map<string, number>()

/** Derives the client state, telling a valid invitation from an expired one. */
function toStatus(client: ClientResource): ClientStatus {
  if (client.status === 'ACTIVE' || client.status === 'INACTIVE') return client.status
  const registeredAt = new Date(client.registeredAt).getTime()
  const expiresAt = invitationExpiresAt.get(client.id) ?? registeredAt + ACTIVATION_CODE_VALIDITY_MS
  return expiresAt < Date.now() ? 'INVITATION_EXPIRED' : 'INVITED'
}

/** Stores the expiration of an activation code issued in this session. */
function rememberExpiration(clientId: string, expiresAt: string) {
  const time = new Date(expiresAt).getTime()
  if (!Number.isNaN(time)) invitationExpiresAt.set(clientId, time)
}

/** Builds the query string of the list endpoints. */
function toQuery(search: string, status: ClientStatusFilter): string {
  const params = new URLSearchParams({ page: '0', size: String(PAGE_SIZE) })
  if (search.trim()) params.set('search', search.trim())
  // The backend only knows INVITED; the expired state is derived here.
  if (status !== 'ALL') params.set('status', status === 'INVITATION_EXPIRED' ? 'INVITED' : status)
  return `?${params.toString()}`
}

function toSummary(client: ClientResource, overview?: ClientOverviewResource): ClientSummary {
  return {
    id: client.id,
    fullName: client.fullName,
    email: client.email,
    status: toStatus(client),
    currentRoutine: overview?.activeRoutineName ?? null,
    lastWorkout: formatDate(overview?.lastWorkoutOn, 'weekday') || null,
  }
}

function toBodyProfile(profile: BodyProfileResource | null): BodyProfile {
  const history = [...(profile?.weightHistory ?? [])].sort((a, b) => b.recordedOn.localeCompare(a.recordedOn))
  return {
    goal: profile?.goal ?? '',
    weight: Number(profile?.weightKg) || 0,
    height: Number(profile?.heightCm) || 0,
    restrictions: profile?.restrictions ?? '',
    updatedAt: formatDate(history[0]?.recordedOn, 'day'),
    weightHistory: history.map((entry) => ({
      date: formatDate(entry.recordedOn),
      weight: Number(entry.weightKg) || 0,
    })),
  }
}

/** Reads the body profile; a client without one is not an error. */
async function getBodyProfile(clientId: string, signal?: AbortSignal): Promise<BodyProfileResource | null> {
  try {
    return await apiClient.get<BodyProfileResource>(`/clients/${clientId}/body-profile`, { signal })
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

/** Reads the current routine from the already loaded assignment history. */
async function getCurrentRoutine(
  assignments: AssignmentResource[],
  signal?: AbortSignal,
): Promise<CurrentRoutine | null> {
  const current = assignments.find((assignment) => assignment.current)
  if (!current) return null
  const routine = await apiClient
    .get<RoutineVersionHolder>(`/routines/${current.routineId}`, { signal })
    .catch((error: unknown) => {
      if (signal?.aborted) throw error
      return null
    })
  return {
    id: current.routineId,
    name: current.routineName?.trim() || 'Rutina de otro entrenador',
    assignedSince: formatDate(current.startDate, 'long'),
    version: routine?.currentVersion ?? null,
    trainingDays: current.trainingDays ?? [],
    sessions: (routine?.sessions ?? []).map((session) => ({
      order: session.order,
      label: session.label,
      exercises: session.exercises ?? [],
    })),
    note: current.note?.trim() || null,
    loads: toLoads(current.loads).filter(
      (load) =>
        !routine ||
        routine.sessions?.some(
          (session) =>
            session.order === load.sessionOrder &&
            session.exercises?.some((exercise) => exercise.exerciseId === load.exerciseId),
        ),
    ),
  }
}

/** Formats an assignment for the client profile. */
function toAssignment(resource: AssignmentResource): ClientAssignment {
  return {
    routineId: resource.routineId,
    routineName: resource.routineName?.trim() || 'Rutina de otro entrenador',
    startDate: formatDate(resource.startDate),
    endDate: resource.endDate ? formatDate(resource.endDate) : null,
    trainingDays: resource.trainingDays ?? [],
    current: resource.current,
  }
}

const NOT_FOUND = { code: 'CLIENT_NOT_FOUND', message: 'No se encontró el cliente solicitado.' } as const
const INVALID_NAME = {
  code: 'INVALID_CLIENT_NAME',
  message: 'El nombre completo es obligatorio y debe tener como máximo 120 caracteres.',
} as const
const ALREADY_ACTIVATED = {
  code: 'ALREADY_ACTIVATED',
  message: 'Este cliente ya activó su cuenta y no necesita otro código.',
} as const
const UNEXPECTED = {
  code: 'UNEXPECTED',
  message: 'No pudimos completar la operación. Inténtalo de nuevo.',
} as const

/**
 * Calls the client endpoints of the backend.
 */
export const clientsService = {
  /**
   * Replaces the note and the loads of a client's current assignment, without changing the
   * routine other clients may follow.
   *
   * @param clientId - Identifier of the client.
   * @param input - Note and loads; an empty note or list removes them.
   * @throws {@link ServiceError} with code `NO_CURRENT_ASSIGNMENT`, `INVALID_LOAD` or `CLIENT_NOT_FOUND`.
   */
  async editLoads(clientId: string, input: EditLoadsInput): Promise<void> {
    try {
      await apiClient.put(`/clients/${clientId}/assignments/current`, {
        note: input.note.trim() || null,
        loads: input.loads,
      })
    } catch (error) {
      throwServiceError<ClientsErrorCode>(
        error,
        {
          400: { code: 'INVALID_LOAD', message: 'La nota admite hasta 500 caracteres.' },
          403: NOT_FOUND,
          404: { code: 'NO_CURRENT_ASSIGNMENT', message: 'Este cliente ya no tiene una rutina vigente.' },
          422: {
            code: 'INVALID_LOAD',
            message: 'Revisa las cargas: deben ser cero o más y pertenecer a la rutina vigente.',
          },
        },
        UNEXPECTED,
      )
    }
  },

  /** Reads the current assignment of one selected client before replacing a routine. */
  async getCurrentAssignment(
    clientId: string,
    signal?: AbortSignal,
  ): Promise<{ routineId: string; routineName: string } | null> {
    try {
      const assignments = await apiClient.get<AssignmentResource[]>(`/clients/${clientId}/assignments`, {
        signal,
      })
      const current = assignments.find((assignment) => assignment.current)
      return current
        ? {
            routineId: current.routineId,
            routineName: current.routineName?.trim() || 'Rutina de otro entrenador',
          }
        : null
    } catch (error) {
      throwServiceError<ClientsErrorCode>(error, { 403: NOT_FOUND, 404: NOT_FOUND }, UNEXPECTED)
    }
  },

  /**
   * Reads the loads of the latest assignment of one client, to prefill a new assignment.
   *
   * @param clientId - Identifier of the client.
   * @param signal - Signal used to cancel the request.
   * @returns The loads of the current assignment, or of the one that started last when none is
   * current, with the name of its routine; `null` when the client has no assignment with loads.
   * @throws {@link ServiceError} with a {@link ClientsErrorCode} when the request fails.
   */
  async getLatestLoads(
    clientId: string,
    signal?: AbortSignal,
  ): Promise<{ routineName: string; loads: AssignmentLoad[] } | null> {
    try {
      const assignments = await apiClient.get<AssignmentResource[]>(`/clients/${clientId}/assignments`, {
        signal,
      })
      const latest = assignments.find((assignment) => assignment.current)
        ?? [...assignments].sort((first, second) => second.startDate.localeCompare(first.startDate))[0]
      return latest?.loads?.length
        ? { routineName: latest.routineName?.trim() || 'Rutina anterior', loads: latest.loads }
        : null
    } catch (error) {
      throwServiceError<ClientsErrorCode>(error, { 403: NOT_FOUND, 404: NOT_FOUND }, UNEXPECTED)
    }
  },
  /**
   * Fetches the clients of the trainer that match the search and the status.
   *
   * @param search - Text matched against the client name; empty to list everyone.
   * @param status - Status to keep; `ALL` disables the filter.
   * @param signal - Signal used to cancel the request.
   * @returns The matching clients; an empty array when there are none.
   * @throws {@link ServiceError} with a {@link ClientsErrorCode} when the request fails.
   */
  async list(
    search = '',
    status: ClientStatusFilter = 'ALL',
    signal?: AbortSignal,
  ): Promise<ClientSummary[]> {
    const query = toQuery(search, status)
    try {
      const [clients, overviews] = await Promise.all([
        apiClient.get<ClientPageResource>(`/clients${query}`, { signal }),
        apiClient.get<ClientOverviewPageResource>(`/client-overviews${query}`, { signal }),
      ])
      const overviewById = new Map(overviews.content.map((overview) => [overview.clientId, overview]))
      const summaries = clients.content.map((client) => toSummary(client, overviewById.get(client.id)))
      const derived = status === 'INVITED' || status === 'INVITATION_EXPIRED'
      return derived ? summaries.filter((client) => client.status === status) : summaries
    } catch (error) {
      throwServiceError<ClientsErrorCode>(error, {}, UNEXPECTED)
    }
  },

  /** Counts the complete active portfolio using the existing paginated client endpoint. */
  async activeCount(signal?: AbortSignal): Promise<number> {
    try {
      let count = 0
      for (let page = 0; ; page += 1) {
        const query = new URLSearchParams({ page: String(page), size: String(PAGE_SIZE), status: 'ACTIVE' })
        const result = await apiClient.get<ClientPageResource>(`/clients?${query.toString()}`, { signal })
        count += result.content.length
        if (result.content.length < PAGE_SIZE) return count
      }
    } catch (error) {
      throwServiceError<ClientsErrorCode>(error, {}, UNEXPECTED)
    }
  },

  /**
   * Fetches one client with its body profile and current routine.
   *
   * @param clientId - Identifier of the client.
   * @param signal - Signal used to cancel the request.
   * @returns The client detail.
   * @throws {@link ServiceError} with code `CLIENT_NOT_FOUND` when the client is not in the portfolio.
   */
  async getById(clientId: string, signal?: AbortSignal): Promise<ClientDetail> {
    try {
      const [client, profile, assignments, overviews] = await Promise.all([
        apiClient.get<ClientResource>(`/clients/${clientId}`, { signal }),
        getBodyProfile(clientId, signal),
        apiClient.get<AssignmentResource[]>(`/clients/${clientId}/assignments`, { signal }),
        apiClient.get<ClientOverviewPageResource>(`/client-overviews?size=${PAGE_SIZE}`, { signal }),
      ])
      const routine = await getCurrentRoutine(assignments, signal)
      const overview = overviews.content.find((item) => item.clientId === clientId)
      return {
        ...toSummary(client, overview),
        activeSince: formatDate(client.registeredAt, 'long'),
        bodyProfile: toBodyProfile(profile),
        routine,
        assignments: assignments.map(toAssignment),
      }
    } catch (error) {
      throwServiceError<ClientsErrorCode>(error, { 403: NOT_FOUND, 404: NOT_FOUND }, UNEXPECTED)
    }
  },

  /**
   * Registers a client and issues the activation code.
   *
   * @param input - Full name of the client.
   * @returns The activation code to share with the client.
   * @throws {@link ServiceError} with code `INVALID_CLIENT_NAME` when the name is invalid.
   */
  async register(input: RegisterClientInput): Promise<ActivationCode> {
    try {
      const created = await apiClient.post<RegisteredClientResource>('/clients', input)
      rememberExpiration(created.id, created.activationCodeExpiresAt)
      return {
        clientId: created.id,
        clientName: created.fullName,
        code: created.activationCode,
        expiresAt: formatDateTime(created.activationCodeExpiresAt, 'long'),
      }
    } catch (error) {
      throwServiceError<ClientsErrorCode>(error, { 400: INVALID_NAME }, UNEXPECTED)
    }
  },

  /**
   * Replaces a client's full name.
   *
   * @param clientId - Identifier of the client.
   * @param fullName - New full name, at most 120 characters.
   * @returns The updated client resource.
   * @throws {@link ServiceError} with code `CLIENT_NOT_FOUND` or `INVALID_CLIENT_NAME`.
   */
  async rename(clientId: string, fullName: string): Promise<ClientResource> {
    try {
      return await apiClient.put<ClientResource>(`/clients/${clientId}`, { fullName: fullName.trim() })
    } catch (error) {
      throwServiceError<ClientsErrorCode>(
        error,
        { 400: INVALID_NAME, 403: NOT_FOUND, 404: NOT_FOUND },
        UNEXPECTED,
      )
    }
  },

  /**
   * Issues a new activation code and invalidates the previous one.
   *
   * @param clientId - Identifier of the client.
   * @returns The new activation code.
   * @throws {@link ServiceError} with code `CLIENT_NOT_FOUND` when the client is not in the portfolio.
   */
  async regenerateCode(clientId: string): Promise<ActivationCode> {
    try {
      const [code, client] = await Promise.all([
        apiClient.post<ActivationCodeResource>(`/clients/${clientId}/activation-codes`),
        apiClient.get<ClientResource>(`/clients/${clientId}`),
      ])
      rememberExpiration(code.clientId, code.expiresAt)
      return {
        clientId: code.clientId,
        clientName: client.fullName,
        code: code.activationCode,
        expiresAt: formatDateTime(code.expiresAt, 'long'),
      }
    } catch (error) {
      throwServiceError<ClientsErrorCode>(
        error,
        { 403: NOT_FOUND, 404: NOT_FOUND, 409: ALREADY_ACTIVATED },
        UNEXPECTED,
      )
    }
  },

  /**
   * Deactivates a client; the client can no longer sign in and the history is kept.
   *
   * @param clientId - Identifier of the client.
   * @throws {@link ServiceError} with code `CLIENT_NOT_FOUND` when the client is not in the portfolio.
   */
  async deactivate(clientId: string): Promise<void> {
    try {
      await apiClient.post(`/clients/${clientId}/deactivations`)
    } catch (error) {
      throwServiceError<ClientsErrorCode>(error, { 403: NOT_FOUND, 404: NOT_FOUND }, UNEXPECTED)
    }
  },

  /**
   * Replaces the body profile of a client.
   *
   * @param clientId - Identifier of the client.
   * @param input - New profile values.
   * @throws {@link ServiceError} with code `INVALID_BODY_PROFILE` when a value is out of range.
   */
  async updateBodyProfile(clientId: string, input: UpdateBodyProfileInput): Promise<void> {
    try {
      await apiClient.put(`/clients/${clientId}/body-profile`, {
        goal: input.goal,
        heightCm: input.height,
        weightKg: input.weight,
        restrictions: input.restrictions || null,
      })
    } catch (error) {
      if (error instanceof ApiError && error.status === 422 && error.body && typeof error.body === 'object') {
        const field = (error.body as Record<string, unknown>).field
        if (field === 'goal')
          throw new ServiceError<ClientsErrorCode>('INVALID_GOAL', 'Revisa el objetivo de entrenamiento.')
        if (field === 'heightCm')
          throw new ServiceError<ClientsErrorCode>(
            'INVALID_HEIGHT',
            'La estatura debe estar entre 100 y 250 cm.',
          )
        if (field === 'weightKg')
          throw new ServiceError<ClientsErrorCode>('INVALID_WEIGHT', 'El peso debe ser mayor que 0 kg.')
      }
      throwServiceError<ClientsErrorCode>(
        error,
        {
          403: NOT_FOUND,
          404: NOT_FOUND,
          400: { code: 'INVALID_BODY_PROFILE', message: 'Revisa los datos de la ficha física.' },
          422: { code: 'INVALID_BODY_PROFILE', message: 'Los datos de la ficha física no son válidos.' },
        },
        UNEXPECTED,
      )
    }
  },
}
