/**
 * Review warning with its status badge contained in the heading.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { Badge, Card, Icon, Text } from '@/components/ui'

/** Props accepted by the guide review warning. */
export interface GuideReviewCalloutProps {
  /** Whether the pending content came from an AI draft. */
  hasDraft: boolean
}

/** Keeps the review status compact and right-aligned inside the warning header. */
export function GuideReviewCallout({ hasDraft }: GuideReviewCalloutProps) {
  return (
    <Card elevation="none" className="flex flex-col gap-xs bg-secondary-container">
      <header className="flex flex-wrap items-start gap-md">
        <Icon name="smart_toy" size={20} className="text-secondary-text" />
        <Text variant="body-l-strong" tone="accent" className="min-w-0 flex-1">
          {hasDraft ? 'Contenido generado con IA · pendiente de publicar' : 'Guía pendiente de publicar'}
        </Text>
        <Badge label="Requiere revisión" tone="strong" className="ml-auto self-start" />
      </header>
      <Text variant="body-l" className="text-secondary-on-container-variant">
        Los clientes no ven esta guía hasta que la publiques. Revisa que los pasos sean correctos y seguros.
      </Text>
    </Card>
  )
}
