/**
 * Administrator machine registration page.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/layout'
import { GuideEditor } from '@/components/machines'
import {
  Button,
  Callout,
  Card,
  EmptyState,
  LoadingState,
  SelectField,
  Text,
  TextField,
} from '@/components/ui'
import { useMachineRegistration } from '@/hooks/useMachineRegistration'
import { formatCount, formatNumber } from '@/utils/format'
import { ROUTES } from '@/navigation/routes'

/** Uploads real JPEG references and a measured MP4, then opens review before publication. */
export function MachineRegistrationPage() {
  const form = useMachineRegistration()
  const navigate = useNavigate()
  async function save(generateDraft = false) {
    const result = await form.register(generateDraft)
    if (result)
      navigate(ROUTES.machineReview(result.id), {
        state: result.draftError ? { draftError: result.draftError } : null,
      })
  }
  return (
    <>
      <PageHeader
        breadcrumb="Máquinas / Nueva máquina"
        title="Registrar máquina"
        subtitle="Queda en revisión hasta que revises y publiques su guía."
        actions={
          <>
            <Button
              label="Cancelar"
              variant="secondary"
              size="md"
              disabled={form.isSaving}
              onClick={() => navigate(ROUTES.machines)}
            />
            <Button
              label="Guardar y revisar"
              icon="save"
              size="md"
              loading={form.isSaving}
              disabled={form.isLoadingGroups || Boolean(form.groupsError)}
              onClick={() => void save()}
            />
          </>
        }
      />
      <div className="mt-2xl flex flex-col gap-2xl">
        {form.error && <Callout tone="warning" title={form.error} />}
        {form.groupsError && (
          <EmptyState
            title={form.groupsError}
            action={{ label: 'Reintentar grupos musculares', onClick: form.retryGroups }}
          />
        )}
        {form.isLoadingGroups && <LoadingState label="Cargando grupos musculares…" />}
        <Card className="grid grid-cols-1 gap-xl md:grid-cols-2">
          <TextField
            label="Nombre de la máquina"
            leadingIcon="precision_manufacturing"
            value={form.name}
            disabled={form.isSaving || Boolean(form.registeredId)}
            onChange={(event) => form.setName(event.target.value)}
          />
          <SelectField
            label="Grupo muscular"
            value={form.muscleGroup}
            placeholder="Selecciona un grupo"
            options={form.groups.map((group) => ({ value: group, label: group }))}
            disabled={form.isSaving || Boolean(form.registeredId)}
            onChange={form.setMuscleGroup}
          />
        </Card>
        <Card className="flex flex-col gap-xl">
          <Text as="h2" variant="title">
            Fotos de referencia
          </Text>
          <Text variant="body-m" tone="secondary">
            Sube al menos 8 fotos de la máquina desde distintos ángulos. Se usan para entrenar el
            reconocimiento.
          </Text>
          <div className="grid grid-cols-2 gap-md md:grid-cols-4">
            {form.photoUrls.map((url, index) => (
              <div key={url} className="flex min-w-0 flex-col gap-sm">
                <img
                  src={url}
                  alt={`Foto de referencia ${formatNumber(index + 1)}`}
                  className="aspect-video w-full rounded-md object-cover"
                />
                <Button
                  size="sm"
                  variant="ghost"
                  label={`Quitar foto ${formatNumber(index + 1)}`}
                  disabled={form.isSaving || Boolean(form.registeredId)}
                  onClick={() => form.setPhotos(form.photos.filter((_, i) => i !== index))}
                />
              </div>
            ))}
          </div>
          <TextField
            label="Agregar fotos"
            type="file"
            accept="image/jpeg"
            multiple
            disabled={form.isSaving || Boolean(form.registeredId)}
            helper={`${formatCount(form.photos.length, 'foto seleccionada', 'fotos seleccionadas')} · mínimo 8 JPEG`}
            onChange={(event) => {
              const files = Array.from(event.target.files ?? [])
              form.setPhotos([...form.photos, ...files])
              event.target.value = ''
            }}
          />
        </Card>
        <Card className="flex flex-col gap-xl">
          <Text as="h2" variant="title">
            Animación y pasos
          </Text>
          <div className="grid grid-cols-1 gap-2xl lg:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-xl">
              <TextField
                label="Animación MP4"
                type="file"
                accept="video/mp4"
                disabled={form.isSaving || Boolean(form.registeredId)}
                helper="Máximo permitido: 30 segundos"
                onChange={(event) => form.setAnimation(event.target.files?.[0] ?? null)}
              />
              {form.animationUrl && (
                <video
                  key={form.animationUrl}
                  src={form.animationUrl}
                  controls
                  preload="metadata"
                  className="aspect-video w-full rounded-lg bg-surface-inverse"
                  onLoadedMetadata={(event) => form.setDuration(event.currentTarget.duration)}
                  onError={() => form.setDuration(0)}
                />
              )}
              {form.animation && (
                <Text variant="body-m" tone={form.duration > 30 ? 'error' : 'muted'}>
                  {form.duration
                    ? `Duración: ${formatNumber(form.duration, 1)} s`
                    : 'Esperando duración de la animación…'}
                </Text>
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-xl">
              <Text variant="body-m" tone="secondary">
                Genera un borrador con IA y edítalo antes de revisarlo y publicarlo: máximo 4 pasos y 2
                errores comunes.
              </Text>
              <Callout
                icon="info"
                title="Primero se guarda la máquina en revisión"
                description="Al generar el borrador se registran las fotos y la animación. Luego podrás editar la guía antes de publicarla."
              />
              <Button
                label="Generar borrador con IA"
                icon="smart_toy"
                variant="secondary"
                size="md"
                loading={form.isSaving}
                disabled={form.isLoadingGroups || Boolean(form.groupsError)}
                onClick={() => void save(true)}
              />
              <GuideEditor value={form.content} onChange={form.setContent} disabled={form.isSaving} />
            </div>
          </div>
        </Card>
      </div>
    </>
  )
}
