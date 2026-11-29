/**
 * Write action for a client's current assignment load update.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { useCallback, useRef } from 'react'
import { clientsService } from '@/services/clients.service'
import type { EditLoadsInput } from '@/types/client'
import { useAsyncAction, type ActionResult } from './useAsyncAction'

/**
 * Saves a client's note and assigned loads, then reloads the client detail.
 *
 * @param clientId - Client whose current assignment receives the load update.
 * @param onSaved - Reloads the detail after a successful write.
 * @returns The save action, its pending and error states, and an error reset callback.
 *
 * @example
 * ```tsx
 * const { editLoads, isEditingLoads } = useEditLoads(clientId, refetch);
 * ```
 */
export function useEditLoads(clientId: string, onSaved: () => void) {
  const action = useAsyncAction(clientsService.editLoads, 'No pudimos guardar las cargas. Inténtalo de nuevo.')
  const pending = useRef<Promise<ActionResult<void>> | null>(null)
  const { run } = action
  const editLoads = useCallback((input: EditLoadsInput) => {
    if (pending.current) return pending.current
    pending.current = run(clientId, input).then((result) => {
      if (result.ok) onSaved()
      return result
    }).finally(() => { pending.current = null })
    return pending.current
  }, [run, clientId, onSaved])
  return {
    editLoads,
    isEditingLoads: action.isRunning,
    loadsError: action.error?.message ?? null,
    resetLoadsError: action.reset,
  }
}
