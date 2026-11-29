/**
 * Frontend integration checks against the approved HTTP contract.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { stubBackend } from '@/test/backend'
import { machine, model } from '@/test/recognition-fixtures'
import { MachineReviewPage } from './MachineReviewPage'
import { MachinesPage } from './MachinesPage'
import { MachineUsagePage } from './MachineUsagePage'
import { RecognitionSettingsPage } from './RecognitionSettingsPage'
import { RECOGNITION_MODEL_ID } from '@/services/recognition.service'

afterEach(() => vi.unstubAllGlobals())
describe('recognition pages', () => {
  it('publishes the reviewed guide and shows the catalog confirmation', async () => {
    const requests = stubBackend({
      'GET /machines/m1': machine,
      'PUT /machines/m1/usage-guide': { status: 204 },
      'POST /machines/m1/publications': { status: 201 },
      'GET /machines?status=': [],
      'GET /exercises': { content: [], totalPages: 1 },
    })
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/machines/m1/review']}>
        <Routes>
          <Route path="/machines/:machineId/review" element={<MachineReviewPage />} />
          <Route path="/machines" element={<MachinesPage />} />
        </Routes>
      </MemoryRouter>,
    )
    const pendingTitle = await screen.findByText('Contenido generado con IA · pendiente de publicar')
    const noticeHeader = pendingTitle.closest('header')
    expect(noticeHeader).not.toBeNull()
    expect(within(noticeHeader!).getByText('Requiere revisión')).toBeInTheDocument()
    expect(screen.queryByText('El paso 1 requiere supervisión · Con su entrenador')).not.toBeInTheDocument()
    await user.click(screen.getByRole('switch', { name: 'El paso 1 requiere supervisión' }))
    expect(screen.getByText('El paso 1 requiere supervisión · Con su entrenador')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Publicar guía' }))
    expect(await screen.findByText('Prensa de pierna publicada · ya se puede reconocer')).toBeInTheDocument()
    expect(requests.filter((request) => request.method !== 'GET').map((request) => request.path)).toEqual([
      '/machines/m1/usage-guide',
      '/machines/m1/publications',
    ])
  })
  it('retains editable content when publication fails and never claims success', async () => {
    stubBackend({
      'GET /machines/m1': machine,
      'PUT /machines/m1/usage-guide': { status: 204 },
      'POST /machines/m1/publications': { status: 422 },
    })
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/machines/m1/review']}>
        <Routes>
          <Route path="/machines/:machineId/review" element={<MachineReviewPage />} />
        </Routes>
      </MemoryRouter>,
    )
    await screen.findByText('Contenido generado con IA · pendiente de publicar')
    await user.click(screen.getByRole('button', { name: 'Publicar guía' }))
    await screen.findByText(/Revisa los datos:/)
    expect(screen.getByLabelText('Paso 1')).toHaveValue('Ajusta el asiento.')
    expect(screen.queryByText(/publicada · ya se puede reconocer/)).not.toBeInTheDocument()
  })
  it('requires retirement confirmation and shows a successful retirement toast', async () => {
    const requests = stubBackend({
      'GET /exercises': { content: [], totalPages: 1 },
      'GET /machines?status=PUBLISHED': [{ ...machine, status: 'PUBLISHED' }],
      'GET /machines?status=IN_REVIEW': [],
      'GET /machines?status=RETIRED': [],
      'POST /machines/m1/retirements': { status: 201 },
    })
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <MachinesPage />
      </MemoryRouter>,
    )
    await user.click(await screen.findByRole('button', { name: 'Retirar Prensa de pierna' }))
    expect(requests.some((request) => request.method === 'POST')).toBe(false)
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retirar' }))
    expect(await screen.findByText('Prensa de pierna retirada del catálogo')).toBeInTheDocument()
  })
  it('switches the trainer period and never renders hit-rate metrics', async () => {
    const requests = stubBackend({
      'GET /machine-usage-reports': [
        {
          machineId: 'm1',
          machineName: 'Prensa',
          muscleGroup: 'Cuádriceps',
          recognitions: 3,
          guideViews: 2,
          stability: 'UNSTABLE',
        },
      ],
      'GET /clients': { content: [] },
      'GET /client-overviews': { content: [] },
    })
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <MachineUsagePage />
      </MemoryRouter>,
    )
    expect(await screen.findByText('Máquinas con reconocimiento inestable')).toBeInTheDocument()
    expect(screen.queryByText(/Top-1|Acierto/)).not.toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Periodo'), '7')
    await waitFor(() =>
      expect(requests.filter((request) => request.path.startsWith('/machine-usage-reports'))).toHaveLength(2),
    )
    expect(requests.some((request) => request.path.startsWith('/machine-accuracy-reports'))).toBe(false)
  })
  it('saves decimal comma threshold and displays the server gate rejection', async () => {
    const path = `/recognition-models/${RECOGNITION_MODEL_ID}`
    const requests = stubBackend({
      [`GET ${path}`]: model,
      [`PUT ${path}/confidence-threshold`]: { status: 204 },
      [`POST ${path}/activations`]: { status: 422 },
      'GET /machine-accuracy-reports': {
        recognizableMachines: 1,
        machines: [
          {
            machineId: 'm1',
            machineName: 'Prensa',
            muscleGroup: 'Cuádriceps',
            recognitions: 3,
            hitRate: 60,
            corrections: 2,
            improvementCandidate: true,
            suggestedAction: 'Añade fotos laterales.',
          },
        ],
      },
    })
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <RecognitionSettingsPage />
      </MemoryRouter>,
    )
    const threshold = await screen.findByLabelText('Umbral (entre 0 y 1)')
    await user.clear(threshold)
    await user.type(threshold, '0,75')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByText('Umbral actualizado a 0,75')).toBeInTheDocument()
    expect(requests.find((request) => request.method === 'PUT')?.body).toEqual({ value: 0.75 })
    expect(screen.getByText('Candidata a mejora')).toBeInTheDocument()
    expect(screen.getByText('Añade fotos laterales.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Activar versión 2' }))
    expect(await screen.findByText(/no alcanza los mínimos de precisión/)).toBeInTheDocument()
  })
})

describe('localized recognition pages', () => {
  it.each([0, 1, 2])('pluralizes active clients and machines for a count of %i', async (count) => {
    stubBackend({
      'GET /machine-usage-reports': Array.from({ length: count }, (_, index) => ({
        machineId: `m${index}`,
        machineName: `Máquina ${index}`,
        muscleGroup: 'Cuádriceps',
        recognitions: 1,
        guideViews: 1,
        stability: 'STABLE',
      })),
      'GET /clients': {
        content: Array.from({ length: count }, (_, index) => ({
          id: `c${index}`,
          fullName: `Cliente ${index}`,
          status: 'ACTIVE',
        })),
      },
    })
    render(
      <MemoryRouter>
        <MachineUsagePage />
      </MemoryRouter>,
    )
    expect(
      await screen.findByText(`De ${count} ${count === 1 ? 'cliente activo' : 'clientes activos'}`),
    ).toBeInTheDocument()
    expect(screen.getByText(`En ${count} ${count === 1 ? 'máquina' : 'máquinas'}`)).toBeInTheDocument()
  })
  it('uses decimal commas in active-model metrics, the versions list and hit rates', async () => {
    const path = `/recognition-models/${RECOGNITION_MODEL_ID}`
    stubBackend({
      [`GET ${path}`]: {
        ...model,
        versions: [
          { ...model.versions[0], topOneAccuracy: 71.8, topThreeAccuracy: 89.3 },
          { ...model.versions[1], topOneAccuracy: 69.8, topThreeAccuracy: 88.05 },
        ],
      },
      'GET /machine-accuracy-reports': {
        activeVersion: 1,
        topOneAccuracy: 71.8,
        topThreeAccuracy: 89.3,
        recognizableMachines: 1,
        machines: [
          {
            machineId: 'm1',
            machineName: 'Prensa',
            muscleGroup: 'Cuádriceps',
            recognitions: 1,
            hitRate: 74.8,
            corrections: 1,
            improvementCandidate: true,
            suggestedAction: null,
          },
        ],
      },
    })
    render(
      <MemoryRouter>
        <RecognitionSettingsPage />
      </MemoryRouter>,
    )
    expect(await screen.findByText('71,8 %')).toBeInTheDocument()
    expect(screen.getByText('89,3 %')).toBeInTheDocument()
    expect(screen.getByText('Versión 2 · Top-1: 69,8 % · Top-3: 88,05 %')).toBeInTheDocument()
    expect(await screen.findByText('74,8 %')).toBeInTheDocument()
    expect(screen.getByText('1 reconocimiento')).toBeInTheDocument()
    expect(screen.getByText('1 corrección')).toBeInTheDocument()
  })
})
