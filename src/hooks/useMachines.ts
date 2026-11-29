/**
 * Administrator machine catalog state and retirement.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { machinesService } from '@/services/machines.service'
import { useAsyncData } from './useAsyncData'
import { useAsyncAction } from './useAsyncAction'

const loadMachines = (signal: AbortSignal) => machinesService.list(undefined, signal)

/** Loads every lifecycle state and retires published entries with refresh after success. */
export function useMachines() {
  const catalog = useAsyncData(loadMachines, 'No pudimos cargar el catálogo de máquinas.')
  const retirement = useAsyncAction(machinesService.retire, 'No pudimos retirar la máquina.')
  async function retire(id: string) {
    const result = await retirement.run(id)
    if (result.ok) catalog.refetch()
    return result
  }
  return { ...catalog, machines: catalog.data ?? [], retire, isRetiring: retirement.isRunning }
}
