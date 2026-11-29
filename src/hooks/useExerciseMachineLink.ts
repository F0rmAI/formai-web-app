/**
 * Role-authorized exercise machine linking action.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { exercisesService } from '@/services/exercises.service'
import { useAsyncAction } from './useAsyncAction'

/** Captures linking failures while retaining the selected exercise and machine in the modal. */
export function useExerciseMachineLink() {
  return useAsyncAction(exercisesService.linkMachine, 'No pudimos vincular esta máquina.')
}
