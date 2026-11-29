/**
 * Ownership rules for linking and retained exercise actions.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ExercisesTable } from './ExercisesTable'
import type { Exercise } from '@/types/exercise'
describe('ExercisesTable', () => {
  it('shows machine names and exposes link actions only on owned active exercises', () => {
    const own: Exercise = {
      id: 'e1',
      name: 'Press propio',
      muscleGroup: 'Pectoral',
      equipment: 'Máquina',
      status: 'ACTIVE',
      origin: 'OWN',
      routineCount: 2,
      machineId: 'm1',
    }
    render(
      <ExercisesTable
        exercises={[own, { ...own, id: 'e2', name: 'Press global', origin: 'GLOBAL', machineId: null }]}
        machines={[{ machineId: 'm1', name: 'Press de pecho', muscleGroup: 'Pectoral', stability: 'STABLE' }]}
        onLink={vi.fn()}
        onArchive={vi.fn()}
        onRemove={vi.fn()}
        onRestore={vi.fn()}
      />,
    )
    expect(screen.getByText('Press de pecho')).toBeInTheDocument()
    expect(screen.getByText('Sin máquina vinculada')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Vincular máquina a Press propio' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Vincular máquina a Press global' })).not.toBeInTheDocument()
  })
})
