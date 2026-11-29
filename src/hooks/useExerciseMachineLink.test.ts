/**
 * Exercise-link action error preservation test.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { exercisesService } from '@/services/exercises.service'
import { ServiceError } from '@/services/service-error'
import { useExerciseMachineLink } from './useExerciseMachineLink'
vi.mock('@/services/exercises.service', () => ({ exercisesService: { linkMachine: vi.fn() } }))
describe('useExerciseMachineLink', () => {
  it('captures an unpublished-machine rejection and permits retry', async () => {
    vi.mocked(exercisesService.linkMachine)
      .mockRejectedValueOnce(new ServiceError('MACHINE_UNAVAILABLE', 'Elige otra máquina.'))
      .mockResolvedValueOnce(undefined)
    const { result } = renderHook(useExerciseMachineLink)
    await act(async () => {
      await result.current.run('e1', 'm1')
    })
    expect(result.current.error?.message).toBe('Elige otra máquina.')
    await act(async () => {
      expect((await result.current.run('e1', 'm2')).ok).toBe(true)
    })
    expect(result.current.error).toBeNull()
  })
})
