/**
 * Administrator shell, kept separate from trainer navigation.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AppShell, type SidebarSection } from '@/components/layout'
import { useAuth } from '@/context/useAuth'
import { ROUTES } from './routes'

const sections: SidebarSection[] = [
  {
    items: [
      { id: ROUTES.machines, label: 'Máquinas', icon: 'precision_manufacturing' },
      { id: ROUTES.recognitionSettings, label: 'Ajustes', icon: 'tune' },
    ],
  },
]

/** Renders only administrator navigation and the signed-in profile. */
export function AdminLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const email = user?.email ?? ''
  return (
    <AppShell
      roleLabel="Administrador"
      sections={sections}
      activeId={
        pathname.startsWith(ROUTES.recognitionSettings) ? ROUTES.recognitionSettings : ROUTES.machines
      }
      onNavigate={navigate}
      user={{ name: user?.fullName ?? email.split('@')[0], email }}
      onSignOut={() => void logout()}
    >
      <Outlet />
    </AppShell>
  )
}
