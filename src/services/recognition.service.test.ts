/**
 * Recognition contract tests for role-specific reads and writes.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { describe, expect, it } from 'vitest'
import { stubBackend } from '@/test/backend'
import { model } from '@/test/recognition-fixtures'
import { recognitionService, RECOGNITION_MODEL_ID } from './recognition.service'

const path = `/recognition-models/${RECOGNITION_MODEL_ID}`
describe('recognitionService', () => {
  it('passes inclusive dates exactly to separate usage and accuracy reports', async () => {
    const requests = stubBackend({
      'GET /machine-usage-reports': [],
      'GET /machine-accuracy-reports': { recognizableMachines: 0, machines: [] },
    })
    const period = { from: '2026-10-26', to: '2026-11-01' }
    await recognitionService.usage(period)
    await recognitionService.accuracy(period)
    expect(requests.map((request) => request.path)).toEqual([
      '/machine-usage-reports?from=2026-10-26&to=2026-11-01',
      '/machine-accuracy-reports?from=2026-10-26&to=2026-11-01',
    ])
  })
  it('reads the singleton and sends exact threshold, version and activation payloads', async () => {
    const requests = stubBackend({
      [`GET ${path}`]: model,
      [`PUT ${path}/confidence-threshold`]: { status: 204 },
      [`POST ${path}/versions`]: { status: 201 },
      [`POST ${path}/activations`]: { status: 201 },
    })
    expect(await recognitionService.model()).toEqual(model)
    await recognitionService.threshold(0.75)
    await recognitionService.registerVersion(model.versions[0])
    await recognitionService.activate(1)
    expect(requests[1].body).toEqual({ value: 0.75 })
    expect(requests[2].body).toEqual({
      number: 1,
      topOneAccuracy: 88,
      topThreeAccuracy: 96,
      trainedAt: model.versions[0].trainedAt,
    })
    expect(requests[3].body).toEqual({ versionNumber: 1 })
  })
  it('reports instability with no invented request body', async () => {
    const requests = stubBackend({ 'POST /recognizable-machines/m1/instability-flags': { status: 201 } })
    await recognitionService.flagUnstable('m1')
    expect(requests[0].body).toBeUndefined()
  })
  it('shows a server-authoritative gate message for activation 422', async () => {
    stubBackend({
      [`POST ${path}/activations`]: { status: 422, body: { detail: 'Accuracy below configured gate' } },
    })
    await expect(recognitionService.activate(2)).rejects.toMatchObject({
      code: 'INVALID_RECOGNITION',
      message: expect.stringContaining('mínimos de precisión configurados'),
    })
  })
  it.each([404, 409, 422, 500])('maps report/settings %i to a Spanish ServiceError', async (status) => {
    stubBackend({ [`PUT ${path}/confidence-threshold`]: { status, body: { detail: 'English error' } } })
    await expect(recognitionService.threshold(0.5)).rejects.toMatchObject({
      name: 'ServiceError',
      message: expect.not.stringContaining('English error'),
    })
  })
})
