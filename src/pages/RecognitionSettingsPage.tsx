/**
 * Administrator recognition settings and precision board.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { PageHeader, ToastViewport } from '@/components/layout'
import { AccuracyTable, PeriodSelect, VersionForm } from '@/components/recognition'
import {
  Badge,
  Button,
  Callout,
  Card,
  EmptyState,
  LoadingState,
  StatCard,
  Text,
  TextField,
} from '@/components/ui'
import { useRecognitionSettings } from '@/hooks/useRecognitionSettings'
import { formatNumber } from '@/utils/format'
import { useToast } from '@/hooks/useToast'

/** Edits threshold and registered versions; activation eligibility remains server-authoritative. */
export function RecognitionSettingsPage() {
  const settings = useRecognitionSettings()
  const { toast, showToast } = useToast()
  const model = settings.model.data
  const board = settings.accuracy.data
  const active = model?.versions.find((version) => version.number === model.activeVersion)
  return (
    <>
      <PageHeader
        breadcrumb="Inicio / Ajustes"
        title="Ajustes de reconocimiento"
        subtitle="Define cuándo un resultado se considera confiable."
        actions={
          <Button
            label="Guardar cambios"
            icon="save"
            size="md"
            loading={settings.isSaving}
            disabled={!model || settings.model.isLoading || Boolean(settings.model.error)}
            onClick={async () => {
              const saved = await settings.saveThreshold()
              if (saved !== null) showToast(`Umbral actualizado a ${saved}`)
            }}
          />
        }
      />
      <div className="mt-2xl flex flex-col gap-2xl">
        {settings.model.isLoading && <LoadingState label="Cargando modelo…" />}
        {settings.model.error && (
          <EmptyState
            title={settings.model.error}
            action={{ label: 'Reintentar modelo', onClick: settings.model.refetch }}
          />
        )}
        {model && (
          <>
            <Card className="flex flex-col gap-xl">
              <Text as="h2" variant="title">
                Umbral de confianza
              </Text>
              <TextField
                label="Umbral (entre 0 y 1)"
                leadingIcon="tune"
                inputMode="decimal"
                value={settings.threshold}
                error={settings.thresholdError ?? undefined}
                onChange={(event) => settings.setThreshold(event.target.value)}
                disabled={settings.isSaving}
                helper="Por debajo de este valor, la app muestra las 3 máquinas más probables y la selección manual."
              />
              <Callout
                title="Se aplica al siguiente reconocimiento"
                icon="bolt"
                description="Los clientes no necesitan actualizar la app: el cambio toma efecto en la próxima foto que envíen."
              />
            </Card>
            <Card className="flex flex-col gap-xl">
              <div className="flex flex-wrap items-center justify-between gap-md">
                <Text as="h2" variant="title">
                  Modelo activo
                </Text>
                <Badge
                  label={
                    model.activeVersion == null
                      ? 'Sin modelo activo'
                      : `Versión ${formatNumber(model.activeVersion)}`
                  }
                  tone="tertiary"
                />
              </div>
              <div className="grid grid-cols-1 gap-xl md:grid-cols-3">
                <StatCard
                  label="Acierto en la primera opción (Top-1)"
                  icon="target"
                  value={active ? `${formatNumber(active.topOneAccuracy, 'auto')} %` : '—'}
                />
                <StatCard
                  label="Acierto entre las tres primeras (Top-3)"
                  icon="checklist"
                  value={active ? `${formatNumber(active.topThreeAccuracy, 'auto')} %` : '—'}
                />
                <StatCard
                  label="Máquinas reconocibles"
                  icon="precision_manufacturing"
                  value={board ? formatNumber(board.recognizableMachines) : '—'}
                />
              </div>
            </Card>
          </>
        )}
        <Text as="h2" variant="title">
          Precisión por máquina
        </Text>
        <PeriodSelect value={settings.days} onChange={settings.setDays} />
        {settings.accuracy.isLoading && <LoadingState label="Cargando precisión…" />}
        {settings.accuracy.error && (
          <EmptyState
            title={settings.accuracy.error}
            action={{ label: 'Reintentar precisión', onClick: settings.accuracy.refetch }}
          />
        )}
        {board &&
          !settings.accuracy.isLoading &&
          !settings.accuracy.error &&
          (board.machines.length ? (
            <AccuracyTable rows={board.machines} />
          ) : (
            <EmptyState title="Sin mediciones en este periodo" icon="analytics" />
          ))}
        {model && (
          <Card className="flex flex-col gap-xl">
            <Text as="h2" variant="title">
              Versiones del modelo
            </Text>
            <Text variant="body-m" tone="secondary">
              Registra las métricas reales. La activación depende de los mínimos configurados en el servidor.
            </Text>
            {settings.versionError && <Callout title={settings.versionError} tone="warning" />}
            {model.versions.map((version) => (
              <div
                key={version.number}
                className="flex flex-wrap items-center justify-between gap-xl rounded-md bg-surface-container-low p-xl"
              >
                <Text>
                  Versión {formatNumber(version.number)} · Top-1:{' '}
                  {formatNumber(version.topOneAccuracy, 'auto')} % · Top-3:{' '}
                  {formatNumber(version.topThreeAccuracy, 'auto')} %
                </Text>
                {version.number === model.activeVersion ? (
                  <Badge label="Activa" tone="tertiary" />
                ) : (
                  <Button
                    label={`Activar versión ${formatNumber(version.number)}`}
                    size="sm"
                    variant="secondary"
                    disabled={
                      settings.isActivating ||
                      settings.isRegistering ||
                      settings.model.isLoading ||
                      Boolean(settings.model.error)
                    }
                    onClick={async () => {
                      const result = await settings.activate(version.number)
                      if (result.ok) showToast(`Versión ${formatNumber(version.number)} activada`)
                    }}
                  />
                )}
              </div>
            ))}
            <VersionForm
              isSubmitting={settings.isRegistering}
              onSubmit={async (input) => {
                const result = await settings.registerVersion(input)
                if (result.ok) showToast(`Versión ${formatNumber(input.number)} registrada`)
              }}
            />
          </Card>
        )}
      </div>
      <ToastViewport message={toast?.message} tone={toast?.tone} />
    </>
  )
}
