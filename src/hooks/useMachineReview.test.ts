/**
 * Guide review transaction and recovery tests.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { machinesService } from '@/services/machines.service'
import { ServiceError } from '@/services/service-error'
import { guideDraft, machine } from '@/test/recognition-fixtures'
import { useMachineReview } from './useMachineReview'
vi.mock('@/services/machines.service', () => ({
  machinesService: {
    get: vi.fn(),
    saveGuide: vi.fn(),
    publish: vi.fn(),
    generateDraft: vi.fn(),
    discardDraft: vi.fn(),
  },
}))
describe('useMachineReview', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(machinesService.get).mockResolvedValue(machine)
  })
  it('loads private suggestions and saves the reviewed edits before publishing', async () => {
    vi.mocked(machinesService.saveGuide).mockResolvedValue(undefined)
    vi.mocked(machinesService.publish).mockResolvedValue(undefined)
    const { result } = renderHook(() => useMachineReview('m1'))
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.content.keySteps).toEqual(
      guideDraft.suggestedSteps.map((text) => ({ text, requiresSupervision: false })),
    )
    const content = { keySteps: [{ text: 'Paso revisado.', requiresSupervision: true }], commonMistakes: [] }
    act(() => result.current.setContent(content))
    await act(async () => {
      await result.current.publish()
    })
    expect(machinesService.saveGuide).toHaveBeenCalledWith('m1', content)
    expect(vi.mocked(machinesService.saveGuide).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(machinesService.publish).mock.invocationCallOrder[0],
    )
  })
  it('retains edits and prevents publication if saving fails', async () => {
    vi.mocked(machinesService.saveGuide).mockRejectedValue(
      new ServiceError('INVALID_MACHINE', 'Revisa los pasos.'),
    )
    const { result } = renderHook(() => useMachineReview('m1'))
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    await act(async () => {
      await result.current.publish()
    })
    expect(result.current.actionError).toBe('Revisa los pasos.')
    expect(result.current.content.keySteps).toEqual(
      guideDraft.suggestedSteps.map((text) => ({ text, requiresSupervision: false })),
    )
    expect(machinesService.publish).not.toHaveBeenCalled()
  })
  it('does not send an empty or already-published guide', async () => {
    const { result } = renderHook(() => useMachineReview('m1'))
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    act(() => result.current.setContent({ keySteps: [], commonMistakes: [] }))
    await act(async () => {
      await result.current.publish()
    })
    expect(machinesService.saveGuide).not.toHaveBeenCalled()
    expect(result.current.actionError).toContain('1 y 4')
  })
  it('discards the AI draft and returns to the saved manual guide', async () => {
    vi.mocked(machinesService.discardDraft).mockResolvedValue(undefined)
    const { result } = renderHook(() => useMachineReview('m1'))
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    vi.mocked(machinesService.get).mockResolvedValue({ ...machine, guideDraft: null })
    await act(async () => {
      await result.current.discardDraft()
    })
    await waitFor(() =>
      expect(result.current.content).toEqual({
        keySteps: machine.usageGuide.keySteps,
        commonMistakes: machine.usageGuide.commonMistakes,
      }),
    )
    expect(machinesService.publish).not.toHaveBeenCalled()
  })
  it('keeps manual content after a 503 draft failure', async () => {
    vi.mocked(machinesService.get).mockResolvedValue({ ...machine, guideDraft: null })
    vi.mocked(machinesService.generateDraft).mockRejectedValue(
      new ServiceError('DRAFT_UNAVAILABLE', 'Escribe la guía manualmente.'),
    )
    const { result } = renderHook(() => useMachineReview('m1'))
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    await act(async () => {
      await result.current.generateDraft()
    })
    expect(result.current.content).toEqual({
      keySteps: machine.usageGuide.keySteps,
      commonMistakes: machine.usageGuide.commonMistakes,
    })
    expect(result.current.actionError).toBe('Escribe la guía manualmente.')
  })
  it('replaces local content with a successfully requested draft', async () => {
    vi.mocked(machinesService.generateDraft).mockResolvedValue(guideDraft)
    const { result } = renderHook(() => useMachineReview('m1'))
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    await act(async () => {
      await result.current.generateDraft()
    })
    expect(result.current.content).toEqual({
      keySteps: guideDraft.suggestedSteps.map((text) => ({ text, requiresSupervision: false })),
      commonMistakes: guideDraft.suggestedMistakes,
    })
  })
})
