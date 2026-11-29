/**
 * Behavioral regression tests for assignment load update.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { act, renderHook } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { clientsService } from '@/services/clients.service'
import { ServiceError } from '@/services/service-error'
import { useEditLoads } from './useEditLoads'
vi.mock('@/services/clients.service', () => ({ clientsService: { editLoads: vi.fn() } }))
beforeEach(() => vi.mocked(clientsService.editLoads).mockReset())
it('shares an in-flight save and reloads exactly once on success', async () => {
  let resolve!: () => void
  vi.mocked(clientsService.editLoads).mockReturnValue(new Promise<void>((done) => { resolve = done }))
  const reload = vi.fn()
  const { result } = renderHook(() => useEditLoads('c1', reload))
  let first!: Promise<unknown>
  act(() => {
    first = result.current.editLoads({ note: '', loads: [] })
    result.current.editLoads({ note: 'Duplicate', loads: [] })
  })
  expect(result.current.isEditingLoads).toBe(true)
  expect(clientsService.editLoads).toHaveBeenCalledTimes(1)
  await act(async () => { resolve(); await first })
  expect(reload).toHaveBeenCalledTimes(1)
  expect(result.current.isEditingLoads).toBe(false)
})
it('exposes a Spanish service error without reloading and allows a retry', async () => {
  vi.mocked(clientsService.editLoads).mockRejectedValueOnce(new ServiceError('INVALID_LOAD', 'Revisa las cargas.')).mockResolvedValueOnce(undefined)
  const reload = vi.fn()
  const { result } = renderHook(() => useEditLoads('c1', reload))
  await act(async () => { await result.current.editLoads({ note: '', loads: [] }) })
  expect(result.current.loadsError).toBe('Revisa las cargas.')
  expect(reload).not.toHaveBeenCalled()
  act(() => result.current.resetLoadsError())
  expect(result.current.loadsError).toBeNull()
  await act(async () => { await result.current.editLoads({ note: 'Nueva nota', loads: [] }) })
  expect(reload).toHaveBeenCalledTimes(1)
})
