/**
 * Pure validation and date helpers for recognition screens.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import type { GuideContent, RegisterMachineInput } from '@/types/machine'
import type { ReportPeriod } from '@/types/recognition'

/** Parses a complete decimal string, accepting a decimal comma and rejecting partial numbers. */
export function parseDecimal(value: string): number {
  const normalized = value.trim().replace(',', '.')
  return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized) ? Number(normalized) : NaN
}

/** Builds an inclusive interval using local calendar dates instead of UTC midnight. */
export function reportPeriod(days: number, now = new Date()): ReportPeriod {
  const from = new Date(now)
  from.setDate(from.getDate() - days + 1)
  const date = (value: Date) =>
    `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
  return { from: date(from), to: date(now) }
}

/** Validates guide content before saving or publishing. */
export function guideError(content: GuideContent): string | null {
  if (
    content.keySteps.length < 1 ||
    content.keySteps.length > 4 ||
    content.keySteps.some((step) => !step.text.trim())
  )
    return 'Escribe entre 1 y 4 pasos clave, sin pasos vacíos.'
  if (content.commonMistakes.length > 2 || content.commonMistakes.some((text) => !text.trim()))
    return 'Escribe hasta 2 errores comunes, sin campos vacíos.'
  return null
}

/** Validates registration files, measured duration and guide without issuing requests. */
export function machineInputError(input: RegisterMachineInput): string | null {
  if (!input.name.trim() || !input.muscleGroup) return 'Ingresa el nombre y el grupo muscular.'
  if (input.referencePhotos.length < 8 || input.referencePhotos.some((file) => file.type !== 'image/jpeg'))
    return 'Agrega al menos 8 fotos en formato JPEG.'
  if (
    input.animation.type !== 'video/mp4' ||
    !Number.isInteger(input.animationSeconds) ||
    input.animationSeconds <= 0 ||
    input.animationSeconds > 30
  )
    return 'Elige una animación MP4 válida de hasta 30 segundos y espera a que cargue su duración.'
  if (input.keySteps.length > 4 || input.commonMistakes.length > 2)
    return 'La guía admite máximo 4 pasos y 2 errores comunes.'
  if (input.keySteps.some((step) => !step.text.trim()) || input.commonMistakes.some((text) => !text.trim()))
    return 'Completa o quita los campos vacíos de la guía.'
  return null
}
