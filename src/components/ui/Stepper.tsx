/**
 * Stepper primitive of the design system.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

import { cn } from '@/utils/cn'
import { Icon } from './Icon'
import { Text } from './Text'

/**
 * Props accepted by {@link Stepper}.
 */
export interface StepperProps {
  /** Labels of the steps, in order. */
  steps: string[]
  /** Zero-based index of the current step. */
  current: number
  /** Accessible label of the list. */
  label?: string
  /** Extra classes for layout adjustments from the parent. */
  className?: string
}

/**
 * Renders the progress of a multi-step flow with a numbered badge per step.
 *
 * @remarks
 * Completed steps show a check icon, the current step is marked with `aria-current="step"`, and
 * upcoming steps keep their number. Labels hide below the `sm` breakpoint except for the current
 * step, so the bar fits a phone.
 *
 * @example
 * ```tsx
 * <Stepper steps={['Clientes', 'Calendario', 'Cargas', 'Revisar']} current={1} />
 * ```
 */
export function Stepper({ steps, current, label = 'Pasos', className }: StepperProps) {
  return (
    <ol aria-label={label} className={cn('flex w-full items-center gap-sm', className)}>
      {steps.map((step, index) => {
        const done = index < current
        const active = index === current
        return (
          <li
            key={step}
            aria-current={active ? 'step' : undefined}
            className={cn('flex min-w-0 items-center gap-sm', index < steps.length - 1 && 'flex-1')}
          >
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                done && 'bg-primary text-content-on-primary',
                active && 'border-[1.5px] border-primary bg-surface-card text-primary',
                !done && !active && 'border border-line-outline bg-surface-card text-content-muted',
              )}
            >
              {done ? (
                <Icon name="check" size={16} className="text-content-on-primary" />
              ) : (
                <Text as="span" variant="label-m-bold" tone={active ? 'primary' : 'muted'}>
                  {index + 1}
                </Text>
              )}
            </span>
            <Text
              as="span"
              variant={active ? 'label-l' : 'label-m'}
              tone={active ? 'primary' : 'secondary'}
              className={cn('truncate', !active && 'hidden sm:inline')}
            >
              {step}
            </Text>
            {index < steps.length - 1 && (
              <span aria-hidden className={cn('h-px min-w-md flex-1', done ? 'bg-primary' : 'bg-line-outline')} />
            )}
          </li>
        )
      })}
    </ol>
  )
}
