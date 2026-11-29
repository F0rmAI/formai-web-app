/**
 * Hook of the sign-in form.
 *
 * @author Christian Matos
 * @packageDocumentation
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/useAuth'
import { ROUTES } from '@/navigation/routes'
import { ApiError } from '@/services/api-client'
import { emailFormatError } from '@/utils/validation'

/** Values of the sign-in form. */
interface LoginFields {
  email: string
  password: string
}

/** Messages of the sign-in form, per field. */
type LoginErrors = Partial<Record<keyof LoginFields, string>>

/**
 * Holds the sign-in form and signs the trainer in.
 *
 * @remarks
 * On success it navigates to the clients page. An account that belongs to the mobile app is sent
 * to the page that explains it.
 *
 * @returns The `fields` and their `errors`, the `isSubmitting` state, `update` to change a field
 * and `submit` to send the form.
 *
 * @example
 * ```tsx
 * const { fields, errors, isSubmitting, update, submit } = useLogin();
 * ```
 */
export function useLogin() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [fields, setFields] = useState<LoginFields>({ email: '', password: '' })
  const [errors, setErrors] = useState<LoginErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function update(field: keyof LoginFields, value: string) {
    setFields((previous) => ({ ...previous, [field]: value }))
    setErrors({})
  }

  async function submit() {
    const emailError = emailFormatError(fields.email)
    const passwordError = fields.password ? undefined : 'Ingresa tu contraseña'
    if (emailError || passwordError) {
      setErrors({ email: emailError, password: passwordError })
      return
    }

    setIsSubmitting(true)
    setErrors({})
    try {
      const user = await login({ email: fields.email.trim(), password: fields.password })
      navigate(user.roles.includes('ADMINISTRATOR') ? ROUTES.machines : ROUTES.clients, { replace: true })
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0
      if (status === 403) {
        navigate(ROUTES.clientGate, { replace: true })
      } else if (status === 429) {
        const lockedUntil =
          error instanceof ApiError && error.body && typeof error.body === 'object'
            ? (error.body as Record<string, unknown>).lockedUntil
            : null
        const unlockDate = typeof lockedUntil === 'string' ? new Date(lockedUntil) : null
        const unlockTime =
          unlockDate && !Number.isNaN(unlockDate.getTime())
            ? new Intl.DateTimeFormat('es-PE', {
                day: 'numeric',
                month: 'numeric',
                year: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                hourCycle: 'h23',
                timeZone: 'America/Lima',
              }).format(unlockDate)
            : null
        setErrors({
          password: unlockTime
            ? `Tu cuenta está bloqueada por varios intentos fallidos. Inténtalo después del ${unlockTime}.`
            : 'Tu cuenta está bloqueada por varios intentos fallidos. Inténtalo más tarde.',
        })
      } else if (status === 401) {
        setErrors({ password: 'Correo o contraseña incorrectos. Inténtalo de nuevo.' })
      } else if (status === 400) {
        setErrors({ password: 'Revisa el correo y la contraseña e inténtalo de nuevo.' })
      } else {
        setErrors({ password: 'No pudimos iniciar sesión. Inténtalo de nuevo.' })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return { fields, errors, isSubmitting, update, submit }
}
