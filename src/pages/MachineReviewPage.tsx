/**
 * Administrator-only review before making guide content public.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { PageHeader, ToastViewport } from '@/components/layout'
import { GuideEditor, GuideReviewCallout } from '@/components/machines'
import { Button, Callout, EmptyState, LoadingState, Text } from '@/components/ui'
import { useMachineReview } from '@/hooks/useMachineReview'
import { useToast } from '@/hooks/useToast'
import { formatNumber } from '@/utils/format'
import { ROUTES } from '@/navigation/routes'

/** Keys the review state by machine id. */
export function MachineReviewPage() {
  const { machineId = '' } = useParams()
  return <MachineReview key={machineId} id={machineId} />
}

function MachineReview({ id }: { id: string }) {
  const review = useMachineReview(id)
  const navigate = useNavigate()
  const { toast } = useToast()
  const { state } = useLocation()
  const draftError = (state as { draftError?: string } | null)?.draftError
  const machine = review.machine
  if (!machine)
    return review.error ? (
      <EmptyState title={review.error} action={{ label: 'Reintentar', onClick: review.refetch }} />
    ) : (
      <LoadingState label="Cargando guía…" />
    )
  const editable = machine.status === 'IN_REVIEW'
  return (
    <>
      <PageHeader
        breadcrumb={`Máquinas / ${machine.name}`}
        title="Revisar guía"
        subtitle={`${machine.name} · ${editable ? 'en revisión' : machine.status === 'PUBLISHED' ? 'publicada' : 'retirada'}`}
        actions={
          <>
            <Button
              label="Volver al catálogo"
              variant="secondary"
              size="md"
              disabled={review.isSaving}
              onClick={() => navigate(ROUTES.machines)}
            />
            {editable && (
              <>
                <Button
                  label="Descartar borrador"
                  variant="secondary"
                  icon="delete"
                  size="md"
                  disabled={!machine.guideDraft || review.isSaving}
                  onClick={() => void review.discardDraft()}
                />
                <Button
                  label="Publicar guía"
                  icon="publish"
                  size="md"
                  loading={review.isSaving}
                  disabled={review.isLoading || Boolean(review.error)}
                  onClick={async () => {
                    const result = await review.publish()
                    if (result?.ok)
                      navigate(ROUTES.machines, {
                        state: { toast: `${machine.name} publicada · ya se puede reconocer` },
                      })
                  }}
                />
              </>
            )}
          </>
        }
      />
      <div className="mt-2xl flex flex-col gap-2xl">
        {review.error && (
          <EmptyState title={review.error} action={{ label: 'Reintentar', onClick: review.refetch }} />
        )}
        {draftError && <Callout title={draftError} tone="warning" />}
        {review.actionError && <Callout title={review.actionError} tone="warning" />}
        {editable && <GuideReviewCallout hasDraft={Boolean(machine.guideDraft)} />}
        <div className="grid grid-cols-1 gap-2xl lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-xl">
            <video
              src={machine.usageGuide.animationUrl}
              controls
              preload="metadata"
              className="aspect-video w-full rounded-lg bg-surface-inverse"
            />
            <Text variant="body-m" tone="muted">
              Animación de {formatNumber(machine.usageGuide.animationSeconds)} s · máximo permitido: 30 s
            </Text>
            {editable && (
              <Button
                label="Generar borrador con IA"
                icon="smart_toy"
                variant="secondary"
                size="md"
                disabled={review.isSaving}
                onClick={async () => {
                  const result = await review.generateDraft()
                  if (result?.ok && draftError)
                    navigate(ROUTES.machineReview(id), { replace: true, state: null })
                }}
              />
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-xl">
            <GuideEditor
              value={review.content}
              onChange={review.setContent}
              disabled={!editable || review.isSaving || review.isLoading}
            />
            {review.content.keySteps.map(
              (step, index) =>
                step.requiresSupervision && (
                  <Callout
                    key={index}
                    tone="warning"
                    title={`El paso ${formatNumber(index + 1)} requiere supervisión · Con su entrenador`}
                    description="El cliente debe realizar este paso con el apoyo de su entrenador."
                  />
                ),
            )}
          </div>
        </div>
      </div>
      <ToastViewport message={toast?.message} tone={toast?.tone} />
    </>
  )
}
