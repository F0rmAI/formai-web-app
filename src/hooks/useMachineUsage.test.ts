/**
 * Usage report intervals, totals and flagging tests.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { recognitionService } from '@/services/recognition.service'
import { clientsService } from '@/services/clients.service'
import { ServiceError } from '@/services/service-error'
import { reportPeriod } from '@/utils/recognition'
import { useMachineUsage } from './useMachineUsage'
vi.mock('@/services/recognition.service', () => ({
  recognitionService: { usage: vi.fn(), flagUnstable: vi.fn() },
}))
vi.mock('@/services/clients.service', () => ({ clientsService: { activeCount: vi.fn() } }))
const rows = [
  {
    machineId: 'm1',
    machineName: 'Prensa',
    muscleGroup: 'Cuádriceps',
    recognitions: 3,
    guideViews: 2,
    stability: 'UNSTABLE' as const,
  },
  {
    machineId: 'm2',
    machineName: 'Press',
    muscleGroup: 'Pectoral',
    recognitions: 0,
    guideViews: 1,
    stability: 'STABLE' as const,
  },
]
describe('useMachineUsage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(recognitionService.usage).mockResolvedValue(rows)
    vi.mocked(clientsService.activeCount).mockResolvedValue(0)
  })
  it('derives usage and guide totals from real report rows and reloads seven days', async () => {
    const { result } = renderHook(useMachineUsage)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current).toMatchObject({
      recognitions: 3,
      machinesUsed: 1,
      guideViews: 3,
      guideMachines: 2,
      activeClients: 0,
    })
    act(() => result.current.setDays('7'))
    await waitFor(() =>
      expect(recognitionService.usage).toHaveBeenLastCalledWith(reportPeriod(7), expect.any(AbortSignal)),
    )
  })
  it('refreshes usage after an instability flag succeeds', async () => {
    vi.mocked(recognitionService.flagUnstable).mockResolvedValue(undefined)
    const { result } = renderHook(useMachineUsage)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    await act(async () => {
      await result.current.flagUnstable('m2')
    })
    await waitFor(() => expect(recognitionService.usage).toHaveBeenCalledTimes(2))
  })
  it('never fabricates active-client counts on a failed portfolio load', async () => {
    vi.mocked(clientsService.activeCount).mockRejectedValue(
      new ServiceError('UNEXPECTED', 'No pudimos cargar clientes.'),
    )
    const { result } = renderHook(useMachineUsage)
    await waitFor(() => expect(result.current.clientsError).toBe('No pudimos cargar clientes.'))
    expect(result.current.activeClients).toBeUndefined()
    expect(result.current.rows).toEqual(rows)
  })
})
