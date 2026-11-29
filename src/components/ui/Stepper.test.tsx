/**
 * Checks for the stepper primitive.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Stepper } from './Stepper'

describe('Stepper', () => {
  it('marks the current step and numbers the upcoming ones', () => {
    render(<Stepper steps={['Clientes', 'Calendario', 'Cargas']} current={1} label="Pasos" />)
    const items = within(screen.getByRole('list', { name: 'Pasos' })).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(items[1]).toHaveAttribute('aria-current', 'step')
    expect(items[0]).not.toHaveAttribute('aria-current')
    expect(within(items[0]).getByText('check')).toBeInTheDocument()
    expect(within(items[2]).getByText('3')).toBeInTheDocument()
  })
})
