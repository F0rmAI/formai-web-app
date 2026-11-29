/**
 * Exact JSON recognition resource fixtures from the approved API contract.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import type { GuideDraft, Machine } from '@/types/machine'
import type { RecognitionModel } from '@/types/recognition'

/** Administrator-only generated suggestions. */
export const guideDraft: GuideDraft = {
  suggestedSteps: ['Ajusta el asiento.'],
  suggestedMistakes: ['Bloquear las rodillas.'],
  generatedAt: '2026-11-01T12:00:00Z',
}
/** Machine waiting for review. */
export const machine: Machine = {
  id: 'm1',
  name: 'Prensa de pierna',
  muscleGroup: 'Cuádriceps',
  status: 'IN_REVIEW',
  referencePhotoUrls: Array.from({ length: 8 }, (_, index) => `/media/${index}.jpg`),
  usageGuide: {
    machineId: 'm1',
    animationUrl: '/media/guide.mp4',
    animationSeconds: 20,
    reviewed: false,
    reviewedAt: null,
    keySteps: [{ text: 'Coloca los pies.', requiresSupervision: false }],
    commonMistakes: ['Levantar la cadera.'],
  },
  guideDraft,
  retiredAt: null,
}
/** Singleton model with a measured but inactive second version. */
export const model: RecognitionModel = {
  id: '00000000-0000-0000-0000-000000000001',
  confidenceThreshold: 0.7,
  activeVersion: 1,
  versions: [
    {
      number: 1,
      status: 'ACTIVE',
      topOneAccuracy: 88,
      topThreeAccuracy: 96,
      trainedAt: '2026-10-01T12:00:00Z',
    },
    {
      number: 2,
      status: 'REGISTERED',
      topOneAccuracy: 70,
      topThreeAccuracy: 89,
      trainedAt: '2026-11-01T12:00:00Z',
    },
  ],
}
