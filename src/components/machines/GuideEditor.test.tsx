/**
 * Guide limits and supervision controls.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { GuideEditor } from './GuideEditor'
describe('GuideEditor', () => {
  it('limits instructions and mistakes and reports supervision edits', async () => {
    const user = userEvent.setup(),
      onChange = vi.fn()
    const content = {
      keySteps: Array.from({ length: 4 }, (_, i) => ({ text: `Paso ${i}`, requiresSupervision: false })),
      commonMistakes: ['Error 1', 'Error 2'],
    }
    render(<GuideEditor value={content} onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Agregar paso' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Agregar error común' })).toBeDisabled()
    await user.click(screen.getByRole('switch', { name: 'El paso 1 requiere supervisión' }))
    expect(onChange).toHaveBeenCalledWith({
      ...content,
      keySteps: [{ ...content.keySteps[0], requiresSupervision: true }, ...content.keySteps.slice(1)],
    })
  })
})
