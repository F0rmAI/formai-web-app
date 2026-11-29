/**
 * Editable, bounded guide content shared by registration and review.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { Button, Text, TextField, Toggle } from '@/components/ui'
import { formatNumber } from '@/utils/format'
import type { GuideContent } from '@/types/machine'

/** Props of the guide editor. */
export interface GuideEditorProps {
  /** Current reviewed or suggested content. */
  value: GuideContent
  /** Reports an edit without saving to the server. */
  onChange: (value: GuideContent) => void
  /** Blocks edits while saving. @defaultValue false */
  disabled?: boolean
}

/** Edits up to four steps with supervision and up to two common mistakes. */
export function GuideEditor({ value, onChange, disabled = false }: GuideEditorProps) {
  return (
    <div className="flex min-w-0 flex-col gap-xl">
      <Text as="h2" variant="title">
        Pasos clave
      </Text>
      {value.keySteps.map((step, index) => (
        <div key={index} className="flex flex-col gap-md rounded-md bg-surface-container-low p-xl">
          <TextField
            label={`Paso ${formatNumber(index + 1)}`}
            multiline
            value={step.text}
            disabled={disabled}
            onChange={(event) =>
              onChange({
                ...value,
                keySteps: value.keySteps.map((item, i) =>
                  i === index ? { ...item, text: event.target.value } : item,
                ),
              })
            }
          />
          <div className="flex flex-wrap items-center gap-md">
            <Toggle
              label={`El paso ${formatNumber(index + 1)} requiere supervisión`}
              checked={step.requiresSupervision}
              disabled={disabled}
              onChange={(requiresSupervision) =>
                onChange({
                  ...value,
                  keySteps: value.keySteps.map((item, i) =>
                    i === index ? { ...item, requiresSupervision } : item,
                  ),
                })
              }
            />
            <Text variant="body-m">Requiere supervisión</Text>
            <Button
              size="sm"
              variant="ghost"
              label={`Quitar paso ${formatNumber(index + 1)}`}
              disabled={disabled}
              onClick={() => onChange({ ...value, keySteps: value.keySteps.filter((_, i) => i !== index) })}
            />
          </div>
        </div>
      ))}
      <Button
        variant="secondary"
        size="md"
        icon="add"
        label="Agregar paso"
        disabled={disabled || value.keySteps.length >= 4}
        onClick={() =>
          onChange({ ...value, keySteps: [...value.keySteps, { text: '', requiresSupervision: false }] })
        }
      />
      <Text as="h2" variant="title">
        Errores comunes
      </Text>
      {value.commonMistakes.map((mistake, index) => (
        <div key={index} className="flex flex-col gap-md">
          <TextField
            label={`Error común ${formatNumber(index + 1)}`}
            multiline
            value={mistake}
            disabled={disabled}
            onChange={(event) =>
              onChange({
                ...value,
                commonMistakes: value.commonMistakes.map((item, i) =>
                  i === index ? event.target.value : item,
                ),
              })
            }
          />
          <Button
            size="sm"
            variant="ghost"
            label={`Quitar error ${formatNumber(index + 1)}`}
            disabled={disabled}
            onClick={() =>
              onChange({ ...value, commonMistakes: value.commonMistakes.filter((_, i) => i !== index) })
            }
          />
        </div>
      ))}
      <Button
        variant="secondary"
        size="md"
        icon="add"
        label="Agregar error común"
        disabled={disabled || value.commonMistakes.length >= 2}
        onClick={() => onChange({ ...value, commonMistakes: [...value.commonMistakes, ''] })}
      />
    </div>
  )
}
