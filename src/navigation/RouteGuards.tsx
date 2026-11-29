/**
 * Route guards that decide access from the session.
 *
 * @author Christian Matos
 * @packageDocumentation
 */

import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/useAuth'
import { ROUTES } from './routes'

/**
 * Renders the nested routes only with a session; otherwise redirects to the sign-in page.
 */
export function RequireAuth() {
  const { isAuthenticated, isRestoring } = useAuth()
  if (isRestoring) return null
  return isAuthenticated ? <Outlet /> : <Navigate to={ROUTES.login} replace />
}

/**
 * Renders the nested routes only without a session; otherwise redirects to the clients page.
 */
export function GuestOnly() {
  const { isAuthenticated, isRestoring } = useAuth()
  if (isRestoring) return null
  return isAuthenticated ? <RoleHome /> : <Outlet />
}

/** Redirects to the home for the account role; administrator takes precedence. */
export function RoleHome() {
  const { user, isRestoring } = useAuth()
  if (isRestoring) return null
  const home = !user
    ? ROUTES.login
    : user.roles.includes('ADMINISTRATOR')
      ? ROUTES.machines
      : user.roles.includes('TRAINER')
        ? ROUTES.clients
        : ROUTES.clientGate
  return <Navigate to={home} replace />
}

/** Restricts the nested shell to administrators or trainers, with administrator precedence. */
export function RequireRole({
  administrator = false,
}: {
  /** Whether the admin shell is required. @defaultValue false */ administrator?: boolean
}) {
  const { user } = useAuth()
  const isAdmin = user?.roles.includes('ADMINISTRATOR') ?? false
  return isAdmin === administrator && (isAdmin || user?.roles.includes('TRAINER')) ? <Outlet /> : <RoleHome />
}
