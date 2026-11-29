/**
 * Trainer recognition usage page.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { PageHeader, ToastViewport } from '@/components/layout'
import { PeriodSelect, UsageTable } from '@/components/recognition'
import { Callout, EmptyState, LoadingState, StatCard } from '@/components/ui'
import { useMachineUsage } from '@/hooks/useMachineUsage'
import { formatCount, formatNumber } from '@/utils/format'
import { useToast } from '@/hooks/useToast'

/** Shows client usage and stability without administrator hit-rate measurements. */
export function MachineUsagePage() {
  const report = useMachineUsage()
  const { toast, showToast } = useToast()
  return (
    <>
      <PageHeader
        breadcrumb="Inicio / Reconocimiento"
        title="Reconocimiento de máquinas"
        subtitle="Cómo está funcionando el reconocimiento con tus clientes."
      />
      <div className="mt-2xl flex flex-col gap-2xl">
        <PeriodSelect value={report.days} onChange={report.setDays} />
        {report.isLoading && <LoadingState label="Cargando reporte…" />}
        {report.error && (
          <EmptyState
            title={report.error}
            icon="error"
            action={{ label: 'Reintentar', onClick: report.refetch }}
          />
        )}
        {report.clientsError && (
          <EmptyState
            title={report.clientsError}
            action={{ label: 'Reintentar clientes', onClick: report.retryClients }}
          />
        )}
        {report.data && !report.isLoading && !report.error && (
          <>
            <div className="grid grid-cols-1 gap-xl md:grid-cols-3">
              <StatCard
                label="Reconocimientos"
                value={formatNumber(report.recognitions)}
                icon="photo_camera"
                caption={
                  report.activeClients === undefined
                    ? undefined
                    : `De ${formatCount(report.activeClients, 'cliente activo', 'clientes activos')}`
                }
              />
              <StatCard
                label="Máquinas usadas"
                value={formatNumber(report.machinesUsed)}
                icon="precision_manufacturing"
                caption={
                  report.machinesUsed === 1 ? 'Máquina distinta escaneada' : 'Máquinas distintas escaneadas'
                }
              />
              <StatCard
                label="Guías reproducidas"
                value={formatNumber(report.guideViews)}
                icon="play_circle"
                caption={`En ${formatCount(report.guideMachines, 'máquina', 'máquinas')}`}
              />
            </div>
            {report.rows.length ? (
              <UsageTable
                rows={report.rows}
                isFlagging={report.isFlagging}
                onFlag={async (id) => {
                  const result = await report.flagUnstable(id)
                  showToast(
                    result.ok ? 'Máquina reportada como inestable' : result.error.message,
                    result.ok ? 'success' : 'error',
                  )
                }}
              />
            ) : (
              <EmptyState
                title="Sin actividad en este periodo"
                description="Los reconocimientos y las guías de tus clientes aparecerán aquí."
                icon="document_scanner"
              />
            )}
            {report.rows.some((row) => row.stability === 'UNSTABLE') && (
              <Callout
                icon="lightbulb"
                title="Máquinas con reconocimiento inestable"
                description="El reporte muestra las máquinas inestables. Mientras se revisan, tus clientes pueden elegirlas a mano desde la app."
              />
            )}
          </>
        )}
      </div>
      <ToastViewport message={toast?.message} tone={toast?.tone} />
    </>
  )
}
