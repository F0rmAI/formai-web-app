/**
 * Published-machine loading and retry tests.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { machinesService } from '@/services/machines.service'
import { ServiceError } from '@/services/service-error'
import { useRecognizableMachines } from './useRecognizableMachines'
vi.mock('@/services/machines.service', () => ({ machinesService: { recognizable: vi.fn() } }))
describe('useRecognizableMachines', () => {
  it('exposes a load failure, retries and returns the published catalog', async () => {
    vi.mocked(machinesService.recognizable)
      .mockRejectedValueOnce(new ServiceError('UNEXPECTED', 'No hay conexión.'))
      .mockResolvedValueOnce([
        { machineId: 'm1', name: 'Prensa', muscleGroup: 'Cuádriceps', stability: 'STABLE' },
      ])
    const { result } = renderHook(useRecognizableMachines)
    await waitFor(() => expect(result.current.error).toBe('No hay conexión.'))
    act(() => result.current.refetch())
    await waitFor(() => expect(result.current.machines).toHaveLength(1))
    expect(result.current.error).toBeNull()
  })
})
