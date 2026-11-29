/**
 * Hook of the previous loads used to prefill a new assignment.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { useCallback } from 'react'
import { clientsService } from '@/services/clients.service'
import type { AssignmentLoad } from '@/types/routine'
import { useAsyncData } from './useAsyncData'

/** Loads of the latest assignment of one client. */
export interface ClientLoadDefault {
  /** Name of the routine those loads belonged to. */
  routineName: string
  /** Loads of that assignment. */
  loads: AssignmentLoad[]
}

/**
 * Reads the latest assigned loads of each client, so the assignment wizard can start from them.
 *
 * @remarks
 * Prefilling is a convenience: a client whose history cannot be read gets no defaults instead of
 * blocking the assignment. The request runs again when the list of clients changes.
 *
 * @param clientIds - Identifiers of the selected clients.
 * @returns `defaults` by client identifier (`null` when the client has no previous loads) and
 * `isLoading`.
 *
 * @example
 * ```tsx
 * const { defaults, isLoading } = useClientLoadDefaults(selectedIds);
 * ```
 */
export function useClientLoadDefaults(clientIds: string[]) {
  const idsKey = clientIds.join(',')
  const load = useCallback(
    async (signal: AbortSignal) => {
      const ids = idsKey ? idsKey.split(',') : []
      const entries = await Promise.all(ids.map(async (clientId) => {
        const latest = await clientsService.getLatestLoads(clientId, signal).catch(() => null)
        return [clientId, latest] as const
      }))
      return Object.fromEntries(entries) as Record<string, ClientLoadDefault | null>
    },
    [idsKey],
  )
  const { data, isLoading } = useAsyncData(load, 'No pudimos leer las cargas anteriores.')
  return { defaults: data ?? {}, isLoading }
}
