/**
 * Administrator global catalog request and retry checks.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { exercisesService } from '@/services/exercises.service'
import { ServiceError } from '@/services/service-error'
import { useGlobalExercises } from './useGlobalExercises'

vi.mock('@/services/exercises.service', () => ({ exercisesService: { list: vi.fn() } }))
describe('useGlobalExercises', () => {
  beforeEach(() => vi.resetAllMocks())
  it('requests only global exercises with cancellation and retains machine links', async () => {
    vi.mocked(exercisesService.list).mockResolvedValue([{ id: 'e1', name: 'Press', muscleGroup: 'Pecho', equipment: null, status: 'ACTIVE', origin: 'GLOBAL', routineCount: 0, machineId: 'm1' }])
    const { result, unmount } = renderHook(useGlobalExercises)
    await waitFor(() => expect(result.current.exercises).toHaveLength(1))
    expect(exercisesService.list).toHaveBeenCalledWith('ACTIVE', expect.any(AbortSignal), { origin: 'GLOBAL' })
    expect(result.current.exercises[0].machineId).toBe('m1')
    const signal = vi.mocked(exercisesService.list).mock.calls[0][1]
    unmount()
    expect(signal?.aborted).toBe(true)
  })
  it('exposes a Spanish failure and permits retry', async () => {
    vi.mocked(exercisesService.list).mockRejectedValueOnce(new ServiceError('UNEXPECTED', 'Reintenta el catálogo.')).mockResolvedValueOnce([])
    const { result } = renderHook(useGlobalExercises)
    await waitFor(() => expect(result.current.error).toBe('Reintenta el catálogo.'))
    act(() => result.current.refetch())
    await waitFor(() => expect(result.current.error).toBeNull())
    expect(exercisesService.list).toHaveBeenCalledTimes(2)
  })
})
