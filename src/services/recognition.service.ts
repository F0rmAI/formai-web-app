/**
 * Recognition settings and reports, scoped by the server to the signed-in role.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import type {
  AccuracyBoard,
  MachineUsage,
  RecognitionModel,
  RegisterVersionInput,
  ReportPeriod,
} from '@/types/recognition'
import { apiClient } from './api-client'
import { throwServiceError } from './service-error'

/** Identifier of the single recognition model specified by the API contract. */
export const RECOGNITION_MODEL_ID = '00000000-0000-0000-0000-000000000001'
const modelPath = `/recognition-models/${RECOGNITION_MODEL_ID}`

async function recognitionRequest<T>(request: () => Promise<T>, activation = false): Promise<T> {
  try {
    return await request()
  } catch (error) {
    throwServiceError(
      error,
      {
        422: {
          code: 'INVALID_RECOGNITION',
          message: activation
            ? 'No se puede activar esta versión: no alcanza los mínimos de precisión configurados en el servidor.'
            : 'Revisa los valores ingresados y el periodo seleccionado.',
        },
        409: {
          code: 'VERSION_EXISTS',
          message: 'Esa versión ya existe o su estado cambió. Actualiza los datos.',
        },
        404: { code: 'NOT_FOUND', message: 'No encontramos el modelo o la máquina. Actualiza los datos.' },
      },
      {
        code: 'UNEXPECTED',
        message: 'No pudimos cargar o guardar los datos de reconocimiento. Inténtalo nuevamente.',
      },
    )
  }
}
function periodQuery(period: ReportPeriod) {
  return new URLSearchParams({ from: period.from, to: period.to }).toString()
}

/** Typed recognition calls, without exposing raw backend messages. */
export const recognitionService = {
  /** Fetches trainer-client usage without hit rates. */
  usage: (period: ReportPeriod, signal?: AbortSignal) =>
    recognitionRequest(() =>
      apiClient.get<MachineUsage[]>(`/machine-usage-reports?${periodQuery(period)}`, { signal }),
    ),
  /** Fetches administrator-only accuracy measurements. */
  accuracy: (period: ReportPeriod, signal?: AbortSignal) =>
    recognitionRequest(() =>
      apiClient.get<AccuracyBoard>(`/machine-accuracy-reports?${periodQuery(period)}`, { signal }),
    ),
  /** Reads the singleton model and its registered versions. */
  model: (signal?: AbortSignal) =>
    recognitionRequest(() => apiClient.get<RecognitionModel>(modelPath, { signal })),
  /** Saves a zero-to-one confidence value. */
  threshold: (value: number) =>
    recognitionRequest(() => apiClient.put<void>(`${modelPath}/confidence-threshold`, { value })),
  /** Registers measured percentages and the actual training timestamp. */
  registerVersion: (input: RegisterVersionInput) =>
    recognitionRequest(() =>
      apiClient.post<void>(`${modelPath}/versions`, {
        number: input.number,
        topOneAccuracy: input.topOneAccuracy,
        topThreeAccuracy: input.topThreeAccuracy,
        trainedAt: input.trainedAt,
      }),
    ),
  /** Activates a version only when the backend's configured gate allows it. */
  activate: (versionNumber: number) =>
    recognitionRequest(() => apiClient.post<void>(`${modelPath}/activations`, { versionNumber }), true),
  /** Marks a machine unstable for trainers and administrators. */
  flagUnstable: (id: string) =>
    recognitionRequest(() => apiClient.post<void>(`/recognizable-machines/${id}/instability-flags`)),
}
