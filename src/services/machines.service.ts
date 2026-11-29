/**
 * Machine catalog endpoints and Spanish failures.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import type {
  GuideContent,
  GuideDraft,
  Machine,
  MachineStatus,
  RecognizableMachine,
  RegisterMachineInput,
} from '@/types/machine'
import { apiClient } from './api-client'
import { API_URL } from './config'
import { throwServiceError } from './service-error'

async function catalogRequest<T>(request: () => Promise<T>): Promise<T> {
  try {
    return await request()
  } catch (error) {
    throwServiceError(
      error,
      {
        404: { code: 'NOT_FOUND', message: 'No encontramos esta máquina o ya no está disponible.' },
        409: {
          code: 'CONFLICT',
          message: 'La máquina cambió o el nombre ya existe. Actualiza el catálogo y revisa los datos.',
        },
        422: {
          code: 'INVALID_MACHINE',
          message: 'Revisa los datos: al menos 8 fotos JPEG, un MP4 de hasta 30 segundos y una guía válida.',
        },
        503: {
          code: 'DRAFT_UNAVAILABLE',
          message:
            'No pudimos generar el borrador con IA. Puedes escribir la guía manualmente o intentarlo más tarde.',
        },
      },
      {
        code: 'UNEXPECTED',
        message: 'No pudimos completar la operación del catálogo. Inténtalo nuevamente.',
      },
    )
  }
}

/** Resolves contract media paths on the API host, never the SPA host. */
function toMachine(resource: Machine): Machine {
  const origin = new URL(API_URL).origin
  return {
    ...resource,
    referencePhotoUrls: resource.referencePhotoUrls.map((path) => new URL(path, origin).href),
    usageGuide: {
      ...resource.usageGuide,
      animationUrl: new URL(resource.usageGuide.animationUrl, origin).href,
    },
  }
}

/** Picks only fields accepted by UpdateUsageGuideResource. */
function toGuideInput(content: GuideContent): GuideContent {
  return {
    keySteps: content.keySteps.map(({ text, requiresSupervision }) => ({ text, requiresSupervision })),
    commonMistakes: content.commonMistakes,
  }
}

/** Administrator catalog and trainer-selectable published machines. */
export const machinesService = {
  /** Lists a lifecycle state or all states without inventing an unsupported ALL filter. */
  list: (status?: MachineStatus, signal?: AbortSignal): Promise<Machine[]> =>
    catalogRequest(async () => {
      if (status)
        return (await apiClient.get<Machine[]>(`/machines?status=${status}`, { signal })).map(toMachine)
      const groups = await Promise.all(
        (['PUBLISHED', 'IN_REVIEW', 'RETIRED'] as const).map((state) =>
          apiClient.get<Machine[]>(`/machines?status=${state}`, { signal }),
        ),
      )
      return groups.flat().map(toMachine)
    }),
  /** Loads an administrator machine detail. */
  get: (id: string, signal?: AbortSignal) =>
    catalogRequest(async () => toMachine(await apiClient.get<Machine>(`/machines/${id}`, { signal }))),
  /** Loads only published selectable machines, also permitted for trainers. */
  recognizable: (signal?: AbortSignal) =>
    catalogRequest(() => apiClient.get<RecognizableMachine[]>('/recognizable-machines', { signal })),
  /** Registers the machine JSON part, repeated JPEG parts and one animation part. */
  register: (input: RegisterMachineInput) =>
    catalogRequest(() => {
      const { referencePhotos, animation } = input
      const machine = {
        name: input.name,
        muscleGroup: input.muscleGroup,
        animationSeconds: input.animationSeconds,
        ...toGuideInput(input),
      }
      const body = new FormData()
      body.append('machine', new Blob([JSON.stringify(machine)], { type: 'application/json' }))
      referencePhotos.forEach((photo) => body.append('referencePhotos', photo))
      body.append('animation', animation)
      return apiClient.postForm<Machine>('/machines', body).then(toMachine)
    }),
  /** Saves the administrator-reviewed guide before publication. */
  saveGuide: (id: string, content: GuideContent) =>
    catalogRequest(() => apiClient.put<void>(`/machines/${id}/usage-guide`, toGuideInput(content))),
  /** Requests unpublished AI suggestions. */
  generateDraft: (id: string) =>
    catalogRequest(() => apiClient.post<GuideDraft>(`/machines/${id}/guide-drafts`)),
  /** Deletes only the generated draft. */
  discardDraft: (id: string) => catalogRequest(() => apiClient.delete<void>(`/machines/${id}/guide-drafts`)),
  /** Publishes a reviewed guide. */
  publish: (id: string) => catalogRequest(() => apiClient.post<void>(`/machines/${id}/publications`)),
  /** Retires a published machine while preserving history. */
  retire: (id: string) => catalogRequest(() => apiClient.post<void>(`/machines/${id}/retirements`)),
}
