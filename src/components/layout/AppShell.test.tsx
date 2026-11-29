/**
 * Desktop column layout and preserved mobile navigation behavior.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AppShell } from './AppShell'

function renderShell() {
  render(
    <AppShell
      roleLabel="Administrador"
      sections={[{ items: [{ id: 'machines', label: 'Máquinas', icon: 'exercise' }] }]}
      activeId="machines"
      onNavigate={vi.fn()}
      user={{ name: 'Equipo', email: 'demo@example.test' }}
      onSignOut={vi.fn()}
    >
      <div>Contenido de una página larga</div>
    </AppShell>,
  )
}

describe('AppShell', () => {
  it('keeps a viewport-height sticky sidebar inside a full-page painted desktop column', () => {
    renderShell()
    const sidebar = screen.getByRole('complementary')
    expect(sidebar).toHaveClass('lg:sticky', 'lg:top-0', 'lg:h-screen')
    expect(sidebar.parentElement).toHaveClass('lg:bg-surface-card', 'lg:w-[264px]')
    expect(sidebar.parentElement?.parentElement).toHaveClass('flex', 'min-h-screen')
    expect(screen.getByRole('main')).not.toHaveClass('lg:ml-[264px]')
  })
  it('retains the fixed mobile header and dismissible navigation drawer', async () => {
    const user = userEvent.setup()
    renderShell()
    expect(screen.getByRole('complementary')).toHaveClass('fixed', 'top-0')
    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))
    expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute('aria-expanded', 'true')
    await user.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute('aria-expanded', 'false')
  })
})
