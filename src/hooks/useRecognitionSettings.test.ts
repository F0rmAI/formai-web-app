/**
 * Recognition settings validation and recovery tests.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { recognitionService } from '@/services/recognition.service'
import { ServiceError } from '@/services/service-error'
import { model } from '@/test/recognition-fixtures'
import { useRecognitionSettings } from './useRecognitionSettings'
vi.mock('@/services/recognition.service', () => ({
  recognitionService: {
    model: vi.fn(),
    accuracy: vi.fn(),
    threshold: vi.fn(),
    registerVersion: vi.fn(),
    activate: vi.fn(),
  },
}))
describe('useRecognitionSettings', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(recognitionService.model).mockResolvedValue(model)
    vi.mocked(recognitionService.accuracy).mockResolvedValue({
      activeVersion: null,
      topOneAccuracy: null,
      topThreeAccuracy: null,
      recognizableMachines: 2,
      machines: [],
    })
  })
  it('loads the actual threshold, accepts decimal comma and refreshes after saving', async () => {
    vi.mocked(recognitionService.threshold).mockResolvedValue(undefined)
    const { result } = renderHook(useRecognitionSettings)
    await waitFor(() => expect(result.current.threshold).toBe('0,7'))
    act(() => result.current.setThreshold('0,75'))
    await act(async () => {
      expect(await result.current.saveThreshold()).toBe('0,75')
    })
    expect(recognitionService.threshold).toHaveBeenCalledWith(0.75)
    await waitFor(() => expect(recognitionService.model).toHaveBeenCalledTimes(2))
  })
  it.each(['', '0.5oops', '1,1', '-0,1'])('does not save invalid threshold %s', async (value) => {
    const { result } = renderHook(useRecognitionSettings)
    await waitFor(() => expect(result.current.model.isLoading).toBe(false))
    act(() => result.current.setThreshold(value))
    await act(async () => {
      await result.current.saveThreshold()
    })
    expect(recognitionService.threshold).not.toHaveBeenCalled()
    expect(result.current.thresholdError).toContain('entre 0 y 1')
  })
  it('preserves entered threshold and exposes a failed save', async () => {
    vi.mocked(recognitionService.threshold).mockRejectedValue(new ServiceError('UNEXPECTED', 'Sin conexión.'))
    const { result } = renderHook(useRecognitionSettings)
    await waitFor(() => expect(result.current.model.isLoading).toBe(false))
    act(() => result.current.setThreshold('0,75'))
    await act(async () => {
      await result.current.saveThreshold()
    })
    expect(result.current.threshold).toBe('0,75')
    expect(result.current.thresholdError).toBe('Sin conexión.')
  })
  it('keeps the active version after a gate rejection', async () => {
    vi.mocked(recognitionService.activate).mockRejectedValue(
      new ServiceError('INVALID_RECOGNITION', 'No alcanza los mínimos configurados.'),
    )
    const { result } = renderHook(useRecognitionSettings)
    await waitFor(() => expect(result.current.model.isLoading).toBe(false))
    await act(async () => {
      await result.current.activate(2)
    })
    expect(result.current.versionError).toContain('mínimos configurados')
    expect(result.current.model.data?.activeVersion).toBe(1)
    expect(recognitionService.model).toHaveBeenCalledOnce()
  })
  it('reloads model and accuracy after activation and the model after registration', async () => {
    vi.mocked(recognitionService.activate).mockResolvedValue(undefined)
    vi.mocked(recognitionService.registerVersion).mockResolvedValue(undefined)
    const { result } = renderHook(useRecognitionSettings)
    await waitFor(() => expect(result.current.model.isLoading).toBe(false))
    await act(async () => {
      await result.current.activate(2)
    })
    await waitFor(() => expect(recognitionService.accuracy).toHaveBeenCalledTimes(2))
    await act(async () => {
      await result.current.registerVersion(model.versions[1])
    })
    await waitFor(() => expect(recognitionService.model).toHaveBeenCalledTimes(3))
  })
})
