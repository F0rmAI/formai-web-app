/**
 * Machine upload lifecycle, validation and duplicate prevention tests.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { machinesService } from '@/services/machines.service'
import { exercisesService } from '@/services/exercises.service'
import { ServiceError } from '@/services/service-error'
import { guideDraft, machine } from '@/test/recognition-fixtures'
import { useMachineRegistration } from './useMachineRegistration'
vi.mock('@/services/machines.service', () => ({
  machinesService: { register: vi.fn(), generateDraft: vi.fn() },
}))
vi.mock('@/services/exercises.service', () => ({ exercisesService: { muscleGroups: vi.fn() } }))

describe('useMachineRegistration', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(exercisesService.muscleGroups).mockResolvedValue(['Cuádriceps'])
    vi.mocked(machinesService.register).mockResolvedValue(machine)
    let count = 0
    vi.stubGlobal(
      'URL',
      class extends URL {
        static createObjectURL = vi.fn(() => `blob:${++count}`)
        static revokeObjectURL = vi.fn()
      },
    )
  })
  afterEach(() => vi.unstubAllGlobals())
  function fill(result: { current: ReturnType<typeof useMachineRegistration> }) {
    act(() => {
      result.current.setName('Prensa')
      result.current.setMuscleGroup('Cuádriceps')
      result.current.setPhotos(
        Array.from({ length: 8 }, (_, i) => new File(['jpeg'], `${i}.jpg`, { type: 'image/jpeg' })),
      )
      result.current.setAnimation(new File(['mp4'], 'guide.mp4', { type: 'video/mp4' }))
      result.current.setDuration(20)
    })
  }
  it('blocks missing animation and unmeasured metadata without creating a machine', async () => {
    const { result } = renderHook(useMachineRegistration)
    await waitFor(() => expect(result.current.isLoadingGroups).toBe(false))
    await act(async () => {
      await result.current.register()
    })
    expect(result.current.error).toContain('MP4')
    expect(machinesService.register).not.toHaveBeenCalled()
  })
  it('retains the registered identifier after a draft 503 and retries without duplicate registration', async () => {
    vi.mocked(machinesService.generateDraft)
      .mockRejectedValueOnce(new ServiceError('DRAFT_UNAVAILABLE', 'Escribe la guía manualmente.'))
      .mockResolvedValueOnce(guideDraft)
    const { result } = renderHook(useMachineRegistration)
    await waitFor(() => expect(result.current.isLoadingGroups).toBe(false))
    fill(result)
    await act(async () => {
      expect(await result.current.register(true)).toEqual({
        id: 'm1',
        draftError: 'Escribe la guía manualmente.',
      })
    })
    expect(result.current.registeredId).toBe('m1')
    await act(async () => {
      await result.current.register(true)
    })
    expect(machinesService.register).toHaveBeenCalledOnce()
    expect(machinesService.generateDraft).toHaveBeenCalledTimes(2)
  })
  it('preserves local files after a failed upload and revokes previews when replaced or unmounted', async () => {
    vi.mocked(machinesService.register).mockRejectedValue(
      new ServiceError('UNEXPECTED', 'No se pudo guardar.'),
    )
    const { result, unmount } = renderHook(useMachineRegistration)
    await waitFor(() => expect(result.current.isLoadingGroups).toBe(false))
    fill(result)
    await act(async () => {
      await result.current.register()
    })
    expect(result.current.photos).toHaveLength(8)
    expect(result.current.error).toBe('No se pudo guardar.')
    act(() => result.current.setPhotos(result.current.photos.slice(0, 7)))
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(8)
    unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(16)
  })
  it('ignores simultaneous saves while an upload is pending', async () => {
    let resolve!: (value: typeof machine) => void
    vi.mocked(machinesService.register).mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const { result } = renderHook(useMachineRegistration)
    await waitFor(() => expect(result.current.isLoadingGroups).toBe(false))
    fill(result)
    await act(async () => {
      const first = result.current.register()
      const second = result.current.register()
      resolve(machine)
      await Promise.all([first, second])
    })
    expect(machinesService.register).toHaveBeenCalledOnce()
  })
})
