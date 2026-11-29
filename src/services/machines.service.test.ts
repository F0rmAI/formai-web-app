/**
 * Machine service contract and multipart tests.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { describe, expect, it, vi } from 'vitest'
import { stubBackend } from '@/test/backend'
import { guideDraft, machine } from '@/test/recognition-fixtures'
import { API_URL } from './config'
import { machinesService } from './machines.service'

const resolvedMachine = {
  ...machine,
  referencePhotoUrls: machine.referencePhotoUrls.map((path) => new URL(path, API_URL).href),
  usageGuide: { ...machine.usageGuide, animationUrl: new URL(machine.usageGuide.animationUrl, API_URL).href },
}

describe('machinesService', () => {
  it('requests every explicit status without an unsupported ALL parameter', async () => {
    const requests = stubBackend({
      'GET /machines?status=PUBLISHED': [{ ...machine, status: 'PUBLISHED' }],
      'GET /machines?status=IN_REVIEW': [machine],
      'GET /machines?status=RETIRED': [],
    })
    expect(await machinesService.list()).toHaveLength(2)
    expect(requests.map((request) => request.path)).toEqual([
      '/machines?status=PUBLISHED',
      '/machines?status=IN_REVIEW',
      '/machines?status=RETIRED',
    ])
  })
  it('supports a state filter and abort signal', async () => {
    const requests = stubBackend({ 'GET /machines?status=IN_REVIEW': [machine] })
    await expect(machinesService.list('IN_REVIEW', new AbortController().signal)).resolves.toEqual([
      resolvedMachine,
    ])
    expect(requests).toHaveLength(1)
  })
  it('sends JSON metadata, repeated JPEGs and MP4 without a JSON content type', async () => {
    const requests = stubBackend({ 'POST /machines': { status: 201, body: machine } })
    const photos = Array.from(
      { length: 8 },
      (_, index) => new File(['jpeg'], `${index}.jpg`, { type: 'image/jpeg' }),
    )
    await machinesService.register({
      name: machine.name,
      muscleGroup: machine.muscleGroup,
      ...machine.usageGuide,
      referencePhotos: photos,
      animation: new File(['mp4'], 'guide.mp4', { type: 'video/mp4' }),
    })
    const body = requests[0].body as FormData
    expect(body.getAll('referencePhotos')).toHaveLength(8)
    expect((body.get('animation') as File).type).toBe('video/mp4')
    expect((body.get('machine') as Blob).type).toBe('application/json')
    const options = vi.mocked(fetch).mock.calls[0][1]
    expect(options?.credentials).toBe('include')
    expect(options?.headers).not.toHaveProperty('Content-Type')
  })
  it('loads detail and only recognizable machines for trainer selection', async () => {
    const selectable = [
      { machineId: 'm1', name: machine.name, muscleGroup: machine.muscleGroup, stability: 'STABLE' },
    ]
    stubBackend({ 'GET /machines/m1': machine, 'GET /recognizable-machines': selectable })
    expect(await machinesService.get('m1')).toEqual(resolvedMachine)
    expect(await machinesService.recognizable()).toEqual(selectable)
  })
  it('saves reviewed content then calls the exact publication and retirement endpoints', async () => {
    const requests = stubBackend({
      'PUT /machines/m1/usage-guide': { status: 204 },
      'POST /machines/m1/publications': { status: 201 },
      'POST /machines/m1/retirements': { status: 201 },
    })
    await machinesService.saveGuide('m1', machine.usageGuide)
    await machinesService.publish('m1')
    await machinesService.retire('m1')
    expect(requests.map((request) => request.path)).toEqual([
      '/machines/m1/usage-guide',
      '/machines/m1/publications',
      '/machines/m1/retirements',
    ])
    expect(requests[0].body).toEqual({
      keySteps: machine.usageGuide.keySteps,
      commonMistakes: machine.usageGuide.commonMistakes,
    })
  })
  it('generates and deletes the private draft', async () => {
    stubBackend({
      'POST /machines/m1/guide-drafts': { status: 201, body: guideDraft },
      'DELETE /machines/m1/guide-drafts': { status: 204 },
    })
    expect(await machinesService.generateDraft('m1')).toEqual(guideDraft)
    await expect(machinesService.discardDraft('m1')).resolves.toBeUndefined()
  })
  it.each([404, 409, 422, 503, 500])(
    'translates %i without leaking backend English details',
    async (status) => {
      stubBackend({
        'POST /machines/m1/guide-drafts': { status, body: { detail: 'Private English diagnostic' } },
      })
      await expect(machinesService.generateDraft('m1')).rejects.toMatchObject({ name: 'ServiceError' })
      await expect(machinesService.generateDraft('m1')).rejects.not.toHaveProperty(
        'message',
        'Private English diagnostic',
      )
    },
  )
})

describe('exact machine JSON resources', () => {
  it('resolves reference and nested animation paths against the API origin', async () => {
    const raw = {
      ...machine,
      referencePhotoUrls: ['/media/machine-media/reference.jpg'],
      usageGuide: { ...machine.usageGuide, animationUrl: '/media/machine-media/animation.mp4' },
    }
    stubBackend({ 'GET /machines/m1': raw, 'GET /machines?status=IN_REVIEW': [raw] })
    const expected = {
      referencePhotoUrls: ['http://localhost:8080/media/machine-media/reference.jpg'],
      usageGuide: {
        animationUrl: 'http://localhost:8080/media/machine-media/animation.mp4',
        animationSeconds: 20,
        reviewed: false,
        reviewedAt: null,
      },
    }
    expect(await machinesService.get('m1')).toMatchObject(expected)
    expect((await machinesService.list('IN_REVIEW'))[0]).toMatchObject(expected)
  })
  it('preserves string-only AI suggestions and nullable lifecycle fields', async () => {
    stubBackend({ 'POST /machines/m1/guide-drafts': guideDraft, 'GET /machines/m1': machine })
    expect((await machinesService.generateDraft('m1')).suggestedSteps).toEqual(['Ajusta el asiento.'])
    expect(await machinesService.get('m1')).toMatchObject({
      retiredAt: null,
      guideDraft: { suggestedSteps: ['Ajusta el asiento.'] },
    })
  })
})
