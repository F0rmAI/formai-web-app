/**
 * Recognition validation boundary tests.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { describe, expect, it } from 'vitest'
import { guideError, machineInputError, parseDecimal, reportPeriod } from './recognition'
import type { RegisterMachineInput } from '@/types/machine'

const valid = (): RegisterMachineInput => ({
  name: 'Prensa',
  muscleGroup: 'Cuádriceps',
  animationSeconds: 30,
  referencePhotos: Array.from(
    { length: 8 },
    (_, i) => new File(['jpeg'], `${i}.jpg`, { type: 'image/jpeg' }),
  ),
  animation: new File(['mp4'], 'animation.mp4', { type: 'video/mp4' }),
  keySteps: [],
  commonMistakes: [],
})
describe('recognition validation', () => {
  it.each(['0', '1', '0,75', '0.75', ' 0,5 '])('accepts complete decimal %s', (text) =>
    expect(Number.isFinite(parseDecimal(text))).toBe(true),
  )
  it.each(['', ' ', '0.5abc', '0,5,4', 'Infinity', 'NaN', '1e2', '-1'])(
    'rejects invalid decimal %s',
    (text) => expect(parseDecimal(text)).toBeNaN(),
  )
  it('uses local inclusive dates across month and year boundaries', () => {
    expect(reportPeriod(7, new Date(2026, 0, 3, 23))).toEqual({ from: '2025-12-28', to: '2026-01-03' })
    expect(reportPeriod(28, new Date(2026, 10, 1))).toEqual({ from: '2026-10-05', to: '2026-11-01' })
  })
  it('permits registration without a generated guide, but prevents empty publication', () => {
    expect(machineInputError(valid())).toBeNull()
    expect(guideError({ keySteps: [], commonMistakes: [] })).toContain('1 y 4')
  })
  it.each([0, 30.1, Infinity, NaN])('rejects unmeasured or overlong animation %s', (animationSeconds) =>
    expect(machineInputError({ ...valid(), animationSeconds })).not.toBeNull(),
  )
  it('rejects too few references, non-JPEG photos and non-MP4 animations', () => {
    const input = valid()
    expect(machineInputError({ ...input, referencePhotos: input.referencePhotos.slice(0, 7) })).toContain(
      '8 fotos',
    )
    expect(
      machineInputError({
        ...input,
        referencePhotos: [...input.referencePhotos, new File(['png'], 'bad.png', { type: 'image/png' })],
      }),
    ).toContain('JPEG')
    expect(
      machineInputError({ ...input, animation: new File(['x'], 'bad.mov', { type: 'video/quicktime' }) }),
    ).toContain('MP4')
  })
  it('rejects blank steps and more than four steps or two mistakes', () => {
    expect(
      guideError({ keySteps: [{ text: ' ', requiresSupervision: false }], commonMistakes: [] }),
    ).not.toBeNull()
    expect(
      guideError({
        keySteps: Array.from({ length: 5 }, () => ({ text: 'Paso', requiresSupervision: false })),
        commonMistakes: [],
      }),
    ).not.toBeNull()
    expect(
      guideError({
        keySteps: [{ text: 'Paso', requiresSupervision: true }],
        commonMistakes: ['1', '2', '3'],
      }),
    ).not.toBeNull()
  })
})
