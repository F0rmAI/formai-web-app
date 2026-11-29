/**
 * Trainer usage reporting and instability flags.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useCallback, useState } from 'react'
import { recognitionService } from '@/services/recognition.service'
import { clientsService } from '@/services/clients.service'
import { reportPeriod } from '@/utils/recognition'
import { useAsyncData } from './useAsyncData'
import { useAsyncAction } from './useAsyncAction'

const loadActiveClients = (signal: AbortSignal) => clientsService.activeCount(signal)

/** Loads the chosen inclusive interval; preserves saved rows if a refresh fails. */
export function useMachineUsage() {
  const [days, setDays] = useState('28')
  const load = useCallback(
    (signal: AbortSignal) => recognitionService.usage(reportPeriod(Number(days)), signal),
    [days],
  )
  const report = useAsyncData(load, 'No pudimos cargar el reporte de reconocimiento.')
  const clients = useAsyncData(loadActiveClients, 'No pudimos cargar la cantidad de clientes activos.')
  const flag = useAsyncAction(recognitionService.flagUnstable, 'No pudimos reportar la inestabilidad.')
  async function flagUnstable(id: string) {
    const result = await flag.run(id)
    if (result.ok) report.refetch()
    return result
  }
  const rows = report.data ?? []
  return {
    ...report,
    rows,
    days,
    setDays,
    activeClients: clients.data ?? undefined,
    clientsError: clients.error,
    retryClients: clients.refetch,
    recognitions: rows.reduce((sum, row) => sum + row.recognitions, 0),
    machinesUsed: rows.filter((row) => row.recognitions > 0).length,
    guideViews: rows.reduce((sum, row) => sum + row.guideViews, 0),
    guideMachines: rows.filter((row) => row.guideViews > 0).length,
    flagUnstable,
    isFlagging: flag.isRunning,
  }
}
