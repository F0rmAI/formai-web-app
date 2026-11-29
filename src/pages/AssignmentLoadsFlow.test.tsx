/**
 * Routine assignment and load editing against the scope reduction HTTP contract.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { stubBackend } from '@/test/backend'
import { RoutineDetailPage } from './RoutineDetailPage'
import { ClientLayoutPage } from './ClientLayoutPage'
import { ClientProfilePage } from './ClientProfilePage'
import { AssignRoutinePage } from './AssignRoutinePage'

const client = { id: 'c1', fullName: 'Diego', email: 'diego@example.com', status: 'ACTIVE', registeredAt: '2026-11-01T10:00:00' }
const session = { order: 1, label: 'Día A', exercises: [{ exerciseId: 'e1', exerciseName: 'Press', sets: 3, reps: 10, restSeconds: 90 }] }
const routine = { id: 'r1', name: 'Base', status: 'DRAFT', currentVersion: 1, sessions: [session], createdAt: '2026-11-01T10:00:00' }
afterEach(() => vi.unstubAllGlobals())

describe('assignment load flows', () => {
  it('keeps loads through routine replacement confirmation and posts them with the assignment', async () => {
    const requests = stubBackend({
      'GET /routines/r1': routine,
      'GET /clients?': { content: [client] },
      'GET /clients/c1/assignments': [{ routineId: 'old', routineName: 'Anterior', current: true, startDate: '2026-10-01', loads: [] }],
      'GET /client-overviews': { content: [] },
      'POST /routines/r1/assignments': { status: 204 },
    })
    render(<MemoryRouter initialEntries={['/routines/r1']}><Routes>
      <Route path="/routines/:routineId" element={<RoutineDetailPage />} />
      <Route path="/routines/:routineId/assign" element={<AssignRoutinePage />} />
    </Routes></MemoryRouter>)
    await userEvent.click(await screen.findByRole('button', { name: 'Asignar a clientes' }))
    expect(await screen.findByRole('list', { name: 'Pasos de la asignación' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('combobox', { name: 'Clientes' }))
    await userEvent.click(await screen.findByRole('option', { name: /Diego/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Lun' }))
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await userEvent.type(await screen.findByLabelText('Día A · Press (kg)'), '40,5')
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText(/Press 40,5 kg/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Asignar' }))
    const confirmation = await screen.findByRole('dialog', { name: '¿Reemplazar la rutina de Diego?' })
    expect(requests.some((request) => request.method === 'POST')).toBe(false)
    await userEvent.click(within(confirmation).getByRole('button', { name: 'Reemplazar y asignar' }))
    expect(await screen.findByText(/Rutina asignada a Diego/)).toBeInTheDocument()
    expect(requests.find((request) => request.method === 'POST')?.body).toEqual({
      clientIds: ['c1'], startDate: expect.any(String), trainingDays: ['MONDAY'], note: null,
      loads: [{ clientId: 'c1', loads: [{ sessionOrder: 1, exerciseId: 'e1', targetLoadKg: 40.5 }] }],
    })
  })
  it('prefills each client from the latest loads and applies one client loads to everyone', async () => {
    const ana = { ...client, id: 'c2', fullName: 'Ana' }
    const requests = stubBackend({
      'GET /routines/r1': routine,
      'GET /clients?': { content: [client, ana] },
      'GET /clients/c1/assignments': [{ routineId: 'r0', routineName: 'Fuerza', current: false, startDate: '2026-09-01', loads: [{ sessionOrder: 2, exerciseId: 'e1', targetLoadKg: 50 }] }],
      'GET /clients/c2/assignments': [],
      'GET /client-overviews': { content: [] },
      'POST /routines/r1/assignments': { status: 204 },
    })
    render(<MemoryRouter initialEntries={['/routines/r1/assign']}><Routes>
      <Route path="/routines/:routineId/assign" element={<AssignRoutinePage />} />
      <Route path="/routines/:routineId" element={<p>Detalle</p>} />
    </Routes></MemoryRouter>)
    await userEvent.click(await screen.findByRole('combobox', { name: 'Clientes' }))
    await userEvent.click(await screen.findByRole('option', { name: /Diego/ }))
    await userEvent.click(await screen.findByRole('option', { name: /Ana/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await userEvent.click(screen.getByRole('button', { name: 'Lun' }))
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(await screen.findByLabelText('Día A · Press (kg)')).toHaveValue('50')
    expect(screen.getByText('Precargamos las cargas de Diego')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ana' }))
    expect(screen.getByLabelText('Día A · Press (kg)')).toHaveValue('')
    await userEvent.click(screen.getByRole('button', { name: 'Diego' }))
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar a todos los clientes' }))
    await userEvent.click(screen.getByRole('button', { name: 'Ana' }))
    expect(screen.getByLabelText('Día A · Press (kg)')).toHaveValue('50')
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await userEvent.click(screen.getByRole('button', { name: 'Asignar' }))
    expect(await screen.findByText('Detalle')).toBeInTheDocument()
    expect(requests.find((request) => request.method === 'POST')?.body).toMatchObject({ loads: [
      { clientId: 'c1', loads: [{ sessionOrder: 1, exerciseId: 'e1', targetLoadKg: 50 }] },
      { clientId: 'c2', loads: [{ sessionOrder: 1, exerciseId: 'e1', targetLoadKg: 50 }] },
    ] })
  })
  it('opens the assignment from the client profile with the client preselected', async () => {
    stubBackend({
      'GET /clients/c1': client,
      'GET /clients/c1/body-profile': { status: 404 },
      'GET /clients/c1/assignments': [],
      'GET /clients?': { content: [client] },
      'GET /client-overviews': { content: [] },
      'GET /routines?': { content: [{ ...routine, assignedClients: [] }], totalPages: 1 },
      'GET /routines/r1': routine,
    })
    render(<MemoryRouter initialEntries={['/clients/c1']}><Routes>
      <Route path="/clients/:clientId" element={<ClientLayoutPage />}><Route index element={<ClientProfilePage />} /></Route>
      <Route path="/routines/:routineId/assign" element={<AssignRoutinePage />} />
    </Routes></MemoryRouter>)
    await userEvent.click(await screen.findByRole('button', { name: 'Asignar rutina' }))
    const modal = screen.getByRole('dialog', { name: 'Asignar rutina' })
    await userEvent.selectOptions(await within(modal).findByLabelText('Rutina'), 'r1')
    await userEvent.click(within(modal).getByRole('button', { name: 'Continuar' }))
    expect(await screen.findByRole('list', { name: 'Pasos de la asignación' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Siguiente' })).toBeEnabled()
  })
  it('restores free load, replaces the note and reloads the current client prescription', async () => {
    let loads = [{ sessionOrder: 1, exerciseId: 'e1', targetLoadKg: 40.5 }]
    const requests = stubBackend({
      'GET /clients/c1': client,
      'GET /clients/c1/body-profile': { status: 404 },
      'GET /clients/c1/assignments': () => [{ clientId: 'c1', routineId: 'r1', routineName: 'Base', startDate: '2026-11-03', trainingDays: ['MONDAY'], current: true, note: 'Calienta', loads }],
      'GET /routines/r1': routine,
      'GET /client-overviews': { content: [] },
      'PUT /clients/c1/assignments/current': () => { loads = []; return { status: 204 } },
    })
    render(<MemoryRouter initialEntries={['/clients/c1']}><Routes><Route path="/clients/:clientId" element={<ClientLayoutPage />}><Route index element={<ClientProfilePage />} /></Route></Routes></MemoryRouter>)
    expect(await screen.findByText(/Press · 3 × 10 · 40,5 kg · 90 s/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Editar cargas' }))
    const modal = screen.getByRole('dialog', { name: 'Editar cargas' })
    expect(within(modal).queryByLabelText('Descanso (s)')).not.toBeInTheDocument()
    await userEvent.click(within(modal).getByRole('button', { name: 'Restaurar carga libre de Press' }))
    await userEvent.clear(within(modal).getByLabelText('Nota para el cliente (opcional)'))
    await userEvent.click(within(modal).getByRole('button', { name: 'Guardar cargas' }))
    expect(await screen.findByText(/Cargas guardadas/)).toBeInTheDocument()
    expect(await screen.findByText(/Press · 3 × 10 · Carga libre · 90 s/)).toBeInTheDocument()
    expect(requests.find((request) => request.method === 'PUT')?.body).toEqual({ note: null, loads: [] })
  })
})
