/**
 * Reporting interval selector.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { SelectField } from '@/components/ui'

/** Interval selector props. */
export interface PeriodSelectProps {
  /** Number of inclusive calendar days. */
  value: string
  /** Reports a new interval. */
  onChange: (value: string) => void
}

/** Selects seven days, four weeks or twelve weeks. */
export function PeriodSelect({ value, onChange }: PeriodSelectProps) {
  return (
    <SelectField
      label="Periodo"
      value={value}
      onChange={onChange}
      icon="calendar_month"
      options={[
        { value: '7', label: 'Últimos 7 días' },
        { value: '28', label: 'Últimas 4 semanas' },
        { value: '84', label: 'Últimas 12 semanas' },
      ]}
    />
  )
}
