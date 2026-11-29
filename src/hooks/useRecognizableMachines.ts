/**
 * Published machines available to the exercise-link workflow.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { machinesService } from '@/services/machines.service'
import { useAsyncData } from './useAsyncData'

/** Loads the selectable catalog with cancellation, failure and retry. */
export function useRecognizableMachines() {
  const state = useAsyncData(machinesService.recognizable, 'No pudimos cargar las máquinas publicadas.')
  return { ...state, machines: state.data ?? [] }
}
