/**
 * Regression checks for the assignment loads editor.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { EditLoadsModal, type EditLoadsModalProps } from './EditLoadsModal'

const sessions = [{ order: 1, label: 'Día A', exercises: [{ exerciseId: 'e1', exerciseName: 'Press banca', sets: 3, reps: 10, restSeconds: 90 }] }]
function mount(overrides: Partial<EditLoadsModalProps> = {}) {
  const onSubmit = vi.fn()
  const props = { sessions, note: null, loads: [], isSubmitting: false, error: null, onClose: vi.fn(), onSubmit, ...overrides }
  return { ...render(<EditLoadsModal {...props} />), onSubmit, props }
}

describe('EditLoadsModal', () => {
  it('offers kg and note only and submits decimal comma loads', async () => {
    const { onSubmit } = mount()
    expect(screen.getByRole('heading', { name: 'Editar cargas' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Descanso (s)')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Día A · Press banca (kg)')).toHaveAttribute('placeholder', 'Libre')
    await userEvent.type(screen.getByLabelText('Día A · Press banca (kg)'), '12,5')
    const note = screen.getByLabelText('Nota para el cliente (opcional)')
    expect(note.tagName).toBe('TEXTAREA')
    expect(note).toHaveAttribute('maxlength', '500')
    await userEvent.type(note, 'Calienta{enter}Cuida la rodilla')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cargas' }))
    expect(onSubmit).toHaveBeenCalledWith({ note: 'Calienta\nCuida la rodilla', loads: [{ sessionOrder: 1, exerciseId: 'e1', targetLoadKg: 12.5 }] })
  })
  it('starts with zero and restores free load by omitting the entry', async () => {
    const { onSubmit } = mount({ note: 'Nota', loads: [{ sessionOrder: 1, exerciseId: 'e1', targetLoadKg: 0 }] })
    expect(screen.getByLabelText('Día A · Press banca (kg)')).toHaveValue('0')
    await userEvent.click(screen.getByRole('button', { name: 'Restaurar carga libre de Press banca' }))
    expect(screen.getByLabelText('Día A · Press banca (kg)')).toHaveValue('')
    await userEvent.clear(screen.getByLabelText('Nota para el cliente (opcional)'))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cargas' }))
    expect(onSubmit).toHaveBeenCalledWith({ note: '', loads: [] })
  })
  it('keeps zero as an explicit load and excludes orphaned saved pairs', async () => {
    const { onSubmit } = mount({ loads: [{ sessionOrder: 2, exerciseId: 'removed', targetLoadKg: 20 }] })
    await userEvent.type(screen.getByLabelText('Día A · Press banca (kg)'), '0')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cargas' }))
    expect(onSubmit).toHaveBeenCalledWith({ note: '', loads: [{ sessionOrder: 1, exerciseId: 'e1', targetLoadKg: 0 }] })
  })
  it.each(['-1', 'abc', 'Infinity'])('rejects invalid load %s', async (load) => {
    const { onSubmit } = mount()
    await userEvent.type(screen.getByLabelText('Día A · Press banca (kg)'), load)
    expect(screen.getByRole('button', { name: 'Guardar cargas' })).toBeDisabled()
    fireEvent.submit(screen.getByLabelText('Día A · Press banca (kg)').closest('form')!)
    expect(onSubmit).not.toHaveBeenCalled()
  })
  it('preserves typed values after a failed save and blocks submission while saving', async () => {
    const { rerender, props, onSubmit } = mount()
    await userEvent.type(screen.getByLabelText('Día A · Press banca (kg)'), '25')
    rerender(<EditLoadsModal {...props} error="No se pudo guardar" />)
    expect(screen.getByText('No se pudo guardar')).toBeInTheDocument()
    expect(screen.getByLabelText('Día A · Press banca (kg)')).toHaveValue('25')
    rerender(<EditLoadsModal {...props} isSubmitting />)
    fireEvent.submit(screen.getByLabelText('Día A · Press banca (kg)').closest('form')!)
    expect(onSubmit).not.toHaveBeenCalled()
  })
  it('does not submit when the routine sessions are unavailable', () => {
    mount({ sessions: [] })
    expect(screen.getByRole('button', { name: 'Guardar cargas' })).toBeDisabled()
  })
})
