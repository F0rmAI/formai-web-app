/**
 * Administrator confidence, version and accuracy use cases.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useCallback, useState } from 'react'
import { recognitionService } from '@/services/recognition.service'
import { formatNumber } from '@/utils/format'
import { parseDecimal, reportPeriod } from '@/utils/recognition'
import { useAsyncData } from './useAsyncData'
import { useAsyncAction } from './useAsyncAction'
import type { RegisterVersionInput } from '@/types/recognition'

/** Exposes independent model and accuracy retries, preserving threshold edits on failures. */
export function useRecognitionSettings() {
  const model = useAsyncData(recognitionService.model, 'No pudimos cargar el modelo.')
  const [days, setDays] = useState('28')
  const loadAccuracy = useCallback(
    (signal: AbortSignal) => recognitionService.accuracy(reportPeriod(Number(days)), signal),
    [days],
  )
  const accuracy = useAsyncData(loadAccuracy, 'No pudimos cargar la precisión por máquina.')
  const [editedThreshold, setThreshold] = useState<string | null>(null)
  const [validation, setValidation] = useState<string | null>(null)
  const threshold =
    editedThreshold ?? (model.data ? formatNumber(model.data.confidenceThreshold, 'auto') : '')
  const saving = useAsyncAction(recognitionService.threshold, 'No pudimos guardar el umbral.')
  const registration = useAsyncAction(recognitionService.registerVersion, 'No pudimos registrar la versión.')
  const activation = useAsyncAction(recognitionService.activate, 'No pudimos activar la versión.')
  async function saveThreshold() {
    const value = parseDecimal(threshold)
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      setValidation('Ingresa un umbral entre 0 y 1.')
      return null
    }
    setValidation(null)
    const result = await saving.run(value)
    if (result.ok) {
      model.refetch()
      return formatNumber(value, 'auto')
    }
    return null
  }
  async function registerVersion(input: RegisterVersionInput) {
    const result = await registration.run(input)
    if (result.ok) model.refetch()
    return result
  }
  async function activate(number: number) {
    const result = await activation.run(number)
    if (result.ok) {
      model.refetch()
      accuracy.refetch()
    }
    return result
  }
  return {
    model,
    accuracy,
    days,
    setDays,
    threshold,
    setThreshold,
    saveThreshold,
    registerVersion,
    activate,
    isSaving: saving.isRunning,
    isRegistering: registration.isRunning,
    isActivating: activation.isRunning,
    thresholdError: validation ?? saving.error?.message ?? null,
    versionError: registration.error?.message ?? activation.error?.message ?? null,
  }
}
