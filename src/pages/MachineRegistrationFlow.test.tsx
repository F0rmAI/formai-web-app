/**
 * Registration-to-publication UI flows against exact machine JSON resources.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stubBackend, type FakeRequest } from '@/test/backend'
import { guideDraft, machine } from '@/test/recognition-fixtures'
import type { GuideContent, Machine } from '@/types/machine'
import { API_URL } from '@/services/config'
import { MachineRegistrationPage } from './MachineRegistrationPage'
import { MachineReviewPage } from './MachineReviewPage'
import { MachinesPage } from './MachinesPage'

function mountRegistration() {
  return render(
    <MemoryRouter initialEntries={['/machines/new']}>
      <Routes>
        <Route path="/machines/new" element={<MachineRegistrationPage />} />
        <Route path="/machines/:machineId/review" element={<MachineReviewPage />} />
        <Route path="/machines" element={<MachinesPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

async function fillRegistration(duration = 19.7) {
  const user = userEvent.setup()
  await screen.findByRole('option', { name: 'Piernas' })
  await user.type(screen.getByLabelText('Nombre de la máquina'), 'Prensa de pierna')
  await user.selectOptions(screen.getByLabelText('Grupo muscular'), 'Piernas')
  await user.upload(
    screen.getByLabelText('Agregar fotos'),
    Array.from({ length: 8 }, (_, index) => new File(['jpeg'], `${index}.jpg`, { type: 'image/jpeg' })),
  )
  await user.upload(
    screen.getByLabelText('Animación MP4'),
    new File(['mp4'], 'guide.mp4', { type: 'video/mp4' }),
  )
  const video = document.querySelector('video')!
  Object.defineProperty(video, 'duration', { configurable: true, value: duration })
  fireEvent.loadedMetadata(video)
  return user
}

function readJsonPart(body: unknown): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(JSON.parse(String(reader.result)))
    reader.onerror = reject
    reader.readAsText((body as FormData).get('machine') as Blob)
  })
}

function mockCatalog(draftUnavailable = false) {
  let current: Machine = {
    ...machine,
    guideDraft: null,
    usageGuide: { ...machine.usageGuide, keySteps: [], commonMistakes: [] },
  }
  return stubBackend({
    'GET /muscle-groups': ['Piernas'],
    'POST /machines': () => ({ status: 201, body: current }),
    'GET /machines/m1': () => current,
    'POST /machines/m1/guide-drafts': () => {
      if (draftUnavailable) return { status: 503 }
      current = { ...current, guideDraft }
      return { status: 201, body: guideDraft }
    },
    'DELETE /machines/m1/guide-drafts': () => {
      current = { ...current, guideDraft: null }
      return { status: 204 }
    },
    'PUT /machines/m1/usage-guide': ({ body }: FakeRequest) => {
      current = {
        ...current,
        usageGuide: {
          ...current.usageGuide,
          ...(body as GuideContent),
          reviewed: true,
          reviewedAt: '2026-11-01T12:00:00Z',
        },
      }
      return { status: 204 }
    },
    'POST /machines/m1/publications': () => {
      current = { ...current, status: 'PUBLISHED' }
      return { status: 201 }
    },
    'GET /machines?status=': ({ path }: FakeRequest) =>
      current.status === new URLSearchParams(path.split('?')[1]).get('status') ? [current] : [],
  })
}

beforeEach(() => {
  let count = 0
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = vi.fn(() => `blob:preview-${++count}`)
      static revokeObjectURL = vi.fn()
    },
  )
})
afterEach(() => vi.unstubAllGlobals())

describe('machine registration flow', () => {
  it('uploads references, reads a string-only AI draft, reviews supervision and publishes', async () => {
    const requests = mockCatalog()
    mountRegistration()
    const user = await fillRegistration()
    expect(screen.getAllByRole('img')).toHaveLength(8)
    await user.click(screen.getByRole('button', { name: 'Generar borrador con IA' }))
    expect(await screen.findByRole('heading', { name: 'Revisar guía' })).toBeInTheDocument()
    expect(screen.getByLabelText('Paso 1')).toHaveValue('Ajusta el asiento.')
    expect(screen.getByRole('switch', { name: 'El paso 1 requiere supervisión' })).toHaveAttribute(
      'aria-checked',
      'false',
    )
    expect(document.querySelector('video')).toHaveAttribute('src', new URL('/media/guide.mp4', API_URL).href)
    await user.click(screen.getByRole('switch', { name: 'El paso 1 requiere supervisión' }))
    await user.click(screen.getByRole('button', { name: 'Publicar guía' }))
    expect(await screen.findByText('Prensa de pierna publicada · ya se puede reconocer')).toBeInTheDocument()
    expect(await screen.findByText('8 fotos de referencia')).toBeInTheDocument()
    expect(screen.getByText(/Guía aprobada el/)).toBeInTheDocument()
    const registration = requests.find(
      (request) => request.path === '/machines' && request.method === 'POST',
    )!
    expect(await readJsonPart(registration.body)).toEqual({
      name: 'Prensa de pierna',
      muscleGroup: 'Piernas',
      animationSeconds: 20,
      keySteps: [],
      commonMistakes: [],
    })
    expect(requests.find((request) => request.method === 'PUT')?.body).toEqual({
      keySteps: [{ text: 'Ajusta el asiento.', requiresSupervision: true }],
      commonMistakes: ['Bloquear las rodillas.'],
    })
  })
  it('recovers from draft 503 through manual editing and publishes without duplicate registration', async () => {
    const requests = mockCatalog(true)
    mountRegistration()
    const user = await fillRegistration()
    await user.click(screen.getByRole('button', { name: 'Generar borrador con IA' }))
    expect(await screen.findByText(/No pudimos generar el borrador con IA/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Agregar paso' }))
    await user.type(screen.getByLabelText('Paso 1'), 'Ajusta el asiento con tu entrenador.')
    await user.click(screen.getByRole('switch', { name: 'El paso 1 requiere supervisión' }))
    await user.click(screen.getByRole('button', { name: 'Publicar guía' }))
    expect(await screen.findByText('Prensa de pierna publicada · ya se puede reconocer')).toBeInTheDocument()
    expect(
      requests.filter((request) => request.path === '/machines' && request.method === 'POST'),
    ).toHaveLength(1)
  })
  it('rejects an animation longer than thirty seconds before sending multipart', async () => {
    const requests = mockCatalog()
    mountRegistration()
    const user = await fillRegistration(30.01)
    await user.click(screen.getByRole('button', { name: 'Guardar y revisar' }))
    expect(await screen.findByText(/Elige una animación MP4 válida de hasta 30 segundos/)).toBeInTheDocument()
    expect(requests.filter((request) => request.method === 'POST')).toHaveLength(0)
  })
  it('discards text-only AI suggestions and prevents publishing an empty guide', async () => {
    const requests = mockCatalog()
    mountRegistration()
    const user = await fillRegistration()
    await user.click(screen.getByRole('button', { name: 'Generar borrador con IA' }))
    await screen.findByLabelText('Paso 1')
    await user.click(screen.getByRole('button', { name: 'Descartar borrador' }))
    await waitFor(() => expect(screen.queryByLabelText('Paso 1')).not.toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: 'Publicar guía' }))
    expect(await screen.findByText('Escribe entre 1 y 4 pasos clave, sin pasos vacíos.')).toBeInTheDocument()
    expect(requests.some((request) => request.path.endsWith('/publications'))).toBe(false)
  })
})
