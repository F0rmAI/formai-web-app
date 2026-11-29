/**
 * Assignment hook contract checks.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clientsService } from '@/services/clients.service'
import { routinesService } from '@/services/routines.service'
import { useRoutine } from './useRoutine'

vi.mock('@/services/clients.service', () => ({ clientsService: { list: vi.fn(), getCurrentAssignment: vi.fn() } }))
vi.mock('@/services/routines.service', () => ({ routinesService: { getById: vi.fn(), duplicate: vi.fn(), assign: vi.fn() } }))
describe('useRoutine assignment loads', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(clientsService.list).mockResolvedValue([])
    vi.mocked(routinesService.getById).mockResolvedValue({ id: 'r1', name: 'Base', status: 'DRAFT', currentVersion: 1, sessions: [], assignedClients: [], createdAtLabel: '' })
    vi.mocked(routinesService.assign).mockResolvedValue(undefined)
  })
  it('forwards per-client loads and refreshes routine and clients', async () => {
    const { result } = renderHook(() => useRoutine('r1'))
    await waitFor(() => expect(result.current.routine).not.toBeNull())
    const loads = [{ clientId: 'c1', loads: [{ sessionOrder: 1, exerciseId: 'e1', targetLoadKg: 40.5 }] }]
    await act(async () => { await result.current.assign(['c1'], '2026-11-03', ['MONDAY'], 'Calienta', loads) })
    expect(routinesService.assign).toHaveBeenCalledWith('r1', { clientIds: ['c1'], startDate: '2026-11-03', trainingDays: ['MONDAY'], note: 'Calienta', loads })
    await waitFor(() => expect(routinesService.getById).toHaveBeenCalledTimes(2))
    expect(clientsService.list).toHaveBeenCalledTimes(2)
  })
})
