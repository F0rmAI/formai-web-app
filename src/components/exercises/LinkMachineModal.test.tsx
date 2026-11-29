/**
 * Link picker filtering, selection and error-state tests.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LinkMachineModal, type LinkMachineModalProps } from './LinkMachineModal'
const props = (): LinkMachineModalProps => ({
  exercise: {
    id: 'e1',
    name: 'Press propio',
    muscleGroup: 'Pectoral',
    equipment: null,
    status: 'ACTIVE',
    origin: 'OWN',
    routineCount: 1,
  },
  machines: [
    { machineId: 'm1', name: 'Press de pecho', muscleGroup: 'Pectoral', stability: 'STABLE' },
    { machineId: 'm2', name: 'Prensa de pierna', muscleGroup: 'Cuádriceps', stability: 'STABLE' },
  ],
  isLoading: false,
  loadError: null,
  onRetry: vi.fn(),
  isSubmitting: false,
  error: null,
  onSubmit: vi.fn(),
  onClose: vi.fn(),
})
describe('LinkMachineModal', () => {
  it('searches published machines, selects one and submits its identifier', async () => {
    const input = props(),
      user = userEvent.setup()
    render(<LinkMachineModal {...input} />)
    expect(screen.getByRole('button', { name: 'Vincular' })).toBeDisabled()
    await user.type(screen.getByLabelText('Buscar máquina'), 'pecho')
    expect(screen.queryByText('Prensa de pierna')).not.toBeInTheDocument()
    await user.click(screen.getByRole('radio'))
    await user.click(screen.getByRole('button', { name: 'Vincular' }))
    expect(input.onSubmit).toHaveBeenCalledWith('m1')
  })
  it('preserves a radio selection after a failed submit and offers retry after a catalog failure', async () => {
    const input = props(),
      user = userEvent.setup()
    const { rerender } = render(<LinkMachineModal {...input} />)
    await user.click(screen.getAllByRole('radio')[0])
    rerender(<LinkMachineModal {...input} error="La máquina cambió." />)
    expect(screen.getAllByRole('radio')[0]).toBeChecked()
    expect(screen.getByText('La máquina cambió.')).toBeInTheDocument()
    rerender(<LinkMachineModal {...input} loadError="Sin conexión." />)
    expect(screen.getByRole('button', { name: 'Vincular' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(input.onRetry).toHaveBeenCalledOnce()
  })
})
