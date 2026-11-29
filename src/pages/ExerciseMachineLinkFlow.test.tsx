/**
 * Exercise-to-published-machine HTTP integration flow.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { stubBackend } from '@/test/backend'
import { ExercisesPage } from './ExercisesPage'

afterEach(() => vi.unstubAllGlobals())
describe('exercise machine linking', () => {
  it('links an owned exercise through the contract and reloads the visible machine name', async () => {
    let linked = false
    const requests = stubBackend({
      'GET /exercises': () => ({
        content: [
          {
            id: 'e1',
            name: 'Press propio',
            muscleGroup: 'Pecho',
            equipment: null,
            status: 'ACTIVE',
            origin: 'OWN',
            routineCount: 1,
            machineId: linked ? 'm1' : null,
          },
        ],
        totalPages: 1,
      }),
      'GET /muscle-groups': ['Pecho'],
      'GET /recognizable-machines': [
        { machineId: 'm1', name: 'Máquina de pecho', muscleGroup: 'Pecho', stability: 'STABLE' },
      ],
      'PUT /exercises/e1/machine-link': () => {
        linked = true
        return { status: 204 }
      },
    })
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <ExercisesPage />
      </MemoryRouter>,
    )
    await user.click(await screen.findByRole('button', { name: 'Vincular máquina a Press propio' }))
    await user.click(screen.getByRole('radio'))
    await user.click(screen.getByRole('button', { name: 'Vincular' }))
    expect(
      await screen.findByText('Ejercicio vinculado · la guía aparecerá en las rutinas que lo usan'),
    ).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await screen.findByText('Máquina de pecho')).toBeInTheDocument()
    expect(requests.find((request) => request.method === 'PUT')?.body).toEqual({ machineId: 'm1' })
  })
})
