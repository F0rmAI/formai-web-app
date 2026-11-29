/**
 * Global exercise catalog for administrator machine linking.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { exercisesService } from '@/services/exercises.service'
import { useAsyncData } from './useAsyncData'

const loadGlobalExercises = (signal: AbortSignal) => exercisesService.list('ACTIVE', signal, { origin: 'GLOBAL' })

/** Loads the global catalog, including current machine links, and exposes retry. */
export function useGlobalExercises() {
  const catalog = useAsyncData(loadGlobalExercises, 'No pudimos cargar los ejercicios globales.')
  return { ...catalog, exercises: catalog.data ?? [] }
}
