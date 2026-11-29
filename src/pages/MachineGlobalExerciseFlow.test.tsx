/**
 * Administrator global exercise linking against the scope reduction HTTP contract.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { stubBackend } from '@/test/backend'
import { machine } from '@/test/recognition-fixtures'
import { MachinesPage } from './MachinesPage'

const exercise = { id: 'e1', name: 'Prensa de pierna 45°', muscleGroup: 'Piernas', equipment: 'Prensa', origin: 'GLOBAL', status: 'ACTIVE', routineCount: 0, machineId: null as string | null }
afterEach(() => vi.unstubAllGlobals())

describe('administrator global exercise linking', () => {
  it('offers linking only for published machines, sends the selection and refreshes the linked name', async () => {
    let machineId: string | null = null
    const requests = stubBackend({
      'GET /machines?status=PUBLISHED': [{ ...machine, status: 'PUBLISHED' }],
      'GET /machines?status=IN_REVIEW': [{ ...machine, id: 'review', name: 'En revisión' }],
      'GET /machines?status=RETIRED': [{ ...machine, id: 'retired', name: 'Retirada', status: 'RETIRED' }],
      'GET /exercises': () => ({ content: [{ ...exercise, machineId }], totalPages: 1 }),
      'PUT /exercises/e1/machine-link': () => { machineId = 'm1'; return { status: 204 } },
    })
    render(<MemoryRouter><MachinesPage /></MemoryRouter>)
    const action = await screen.findByRole('button', { name: 'Vincular ejercicio global a Prensa de pierna' })
    expect(screen.getAllByRole('button', { name: /Vincular ejercicio global a/ })).toHaveLength(1)
    await userEvent.click(action)
    await userEvent.selectOptions(screen.getByLabelText('Ejercicio global'), 'e1')
    await userEvent.click(screen.getByRole('button', { name: 'Vincular' }))
    expect(await screen.findByText('Ejercicio global vinculado')).toBeInTheDocument()
    expect(await screen.findByText(exercise.name)).toBeInTheDocument()
    expect(requests.find((request) => request.method === 'PUT')).toMatchObject({ path: '/exercises/e1/machine-link', body: { machineId: 'm1' } })
    const reads = requests.filter((request) => request.path.startsWith('/exercises'))
    expect(new URLSearchParams(reads[0].path.split('?')[1]).get('origin')).toBe('GLOBAL')
    expect(reads.filter((request) => request.method === 'GET')).toHaveLength(2)
  })
  it('preserves the selected exercise after an unpublished-machine rejection and permits retry', async () => {
    let failed = true
    stubBackend({
      'GET /machines?status=PUBLISHED': [{ ...machine, status: 'PUBLISHED' }],
      'GET /machines?status=IN_REVIEW': [],
      'GET /machines?status=RETIRED': [],
      'GET /exercises': { content: [exercise], totalPages: 1 },
      'PUT /exercises/e1/machine-link': () => ({ status: failed ? 422 : 204 }),
    })
    render(<MemoryRouter><MachinesPage /></MemoryRouter>)
    await userEvent.click(await screen.findByRole('button', { name: /Vincular ejercicio global a/ }))
    await userEvent.selectOptions(screen.getByLabelText('Ejercicio global'), 'e1')
    await userEvent.click(screen.getByRole('button', { name: 'Vincular' }))
    expect(await screen.findByText(/Esta máquina ya no está publicada/)).toBeInTheDocument()
    expect(screen.getByLabelText('Ejercicio global')).toHaveValue('e1')
    expect(screen.queryByText('Ejercicio global vinculado')).not.toBeInTheDocument()
    failed = false
    await userEvent.click(screen.getByRole('button', { name: 'Vincular' }))
    expect(await screen.findByText('Ejercicio global vinculado')).toBeInTheDocument()
  })
  it('retries a failed global catalog request before allowing linking', async () => {
    let failed = true
    stubBackend({
      'GET /machines?status=PUBLISHED': [{ ...machine, status: 'PUBLISHED' }],
      'GET /machines?status=IN_REVIEW': [],
      'GET /machines?status=RETIRED': [],
      'GET /exercises': () => failed ? { status: 500 } : { content: [exercise], totalPages: 1 },
    })
    render(<MemoryRouter><MachinesPage /></MemoryRouter>)
    await userEvent.click(await screen.findByRole('button', { name: /Vincular ejercicio global a/ }))
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Vincular' })).toBeDisabled()
    failed = false
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    await waitFor(() => expect(within(screen.getByLabelText('Ejercicio global')).getByRole('option', { name: exercise.name })).toBeInTheDocument())
  })
})
