/**
 * Catalog hook failure and retirement tests.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { machinesService } from '@/services/machines.service'
import { ServiceError } from '@/services/service-error'
import { machine } from '@/test/recognition-fixtures'
import { useMachines } from './useMachines'

vi.mock('@/services/machines.service', () => ({ machinesService: { list: vi.fn(), retire: vi.fn() } }))
describe('useMachines', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(machinesService.list).mockResolvedValue([machine])
  })
  it('reloads all lifecycle states after successful retirement', async () => {
    vi.mocked(machinesService.retire).mockResolvedValue(undefined)
    const { result } = renderHook(useMachines)
    await waitFor(() => expect(result.current.machines).toEqual([machine]))
    await act(async () => {
      await result.current.retire('m1')
    })
    await waitFor(() => expect(machinesService.list).toHaveBeenCalledTimes(2))
  })
  it('keeps catalog data and exposes a failed retirement without reloading', async () => {
    vi.mocked(machinesService.retire).mockRejectedValue(new ServiceError('CONFLICT', 'La máquina cambió.'))
    const { result } = renderHook(useMachines)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    let outcome
    await act(async () => {
      outcome = await result.current.retire('m1')
    })
    expect(outcome).toMatchObject({ ok: false, error: { message: 'La máquina cambió.' } })
    expect(result.current.machines).toEqual([machine])
    expect(machinesService.list).toHaveBeenCalledOnce()
  })
})
