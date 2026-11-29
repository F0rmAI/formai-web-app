/**
 * Role precedence, direct-route protection and sidebar integration tests.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthContext, type AuthContextValue } from '@/context/auth-context'
import type { AuthRole } from '@/types/auth'
import { MemoryRouter } from 'react-router-dom'
import { stubBackend } from '@/test/backend'
import { AppRoutes } from './AppRoutes'

function open(path: string, roles: AuthRole[]) {
  const auth: AuthContextValue = {
    user: { id: 'u1', email: 'demo@example.test', roles, status: 'ACTIVE' },
    isAuthenticated: true,
    isRestoring: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  }
  stubBackend({
    'GET /machines': [],
    'GET /clients': { content: [] },
    'GET /client-overviews': { content: [] },
    'GET /machine-usage-reports': [],
  })
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}
afterEach(() => vi.unstubAllGlobals())
describe('role navigation', () => {
  it.each(['/login', '/clients', '/unknown'])(
    'sends a combined admin/trainer at %s to the admin catalog',
    async (path) => {
      open(path, ['TRAINER', 'ADMINISTRATOR'])
      expect(await screen.findByRole('heading', { name: 'Catálogo de máquinas' })).toBeInTheDocument()
      expect(screen.getByText('Administrador')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Clientes' })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Ajustes' })).toBeInTheDocument()
    },
  )
  it.each(['/machines', '/machines/new', '/machines/m1/review', '/recognition-settings'])(
    'blocks trainer direct navigation to %s',
    async (path) => {
      open(path, ['TRAINER'])
      expect(await screen.findByRole('heading', { name: 'Clientes' })).toBeInTheDocument()
      expect(screen.queryByText('Administrador')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Reconocimiento' })).toBeInTheDocument()
    },
  )
  it('opens the recognition report within the trainer shell', async () => {
    open('/recognition', ['TRAINER'])
    expect(await screen.findByRole('heading', { name: 'Reconocimiento de máquinas' })).toBeInTheDocument()
    expect(screen.getByText('Entrenador')).toBeInTheDocument()
  })
})
