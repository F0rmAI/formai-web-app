/**
 * Registration form for measured model versions.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useState } from 'react'
import { Button, Callout, TextField } from '@/components/ui'
import type { RegisterVersionInput } from '@/types/recognition'
import { parseDecimal } from '@/utils/recognition'

/** Version form props. */
export interface VersionFormProps {
  /** Blocks submission while the request is pending. */
  isSubmitting: boolean
  /** Sends validated measurements with their actual training date. */
  onSubmit: (input: RegisterVersionInput) => void
}

/** Requires real measurements; does not invent the training timestamp. */
export function VersionForm({ isSubmitting, onSubmit }: VersionFormProps) {
  const [number, setNumber] = useState('')
  const [topOne, setTopOne] = useState('')
  const [topThree, setTopThree] = useState('')
  const [trainedAt, setTrainedAt] = useState('')
  const [error, setError] = useState<string | null>(null)
  return (
    <form
      className="flex flex-col gap-xl"
      onSubmit={(event) => {
        event.preventDefault()
        const n = parseDecimal(number),
          one = parseDecimal(topOne),
          three = parseDecimal(topThree)
        const date = new Date(trainedAt)
        if (
          !Number.isSafeInteger(n) ||
          n < 1 ||
          !Number.isFinite(one) ||
          !Number.isFinite(three) ||
          one < 0 ||
          three < one ||
          three > 100 ||
          !trainedAt ||
          !Number.isFinite(date.getTime())
        ) {
          setError(
            'Ingresa una versión entera positiva, porcentajes entre 0 y 100 (Top-3 ≥ Top-1) y la fecha de entrenamiento.',
          )
          return
        }
        setError(null)
        if (!isSubmitting)
          onSubmit({ number: n, topOneAccuracy: one, topThreeAccuracy: three, trainedAt: date.toISOString() })
      }}
    >
      <div className="grid grid-cols-1 gap-xl md:grid-cols-3">
        <TextField
          label="Número de versión"
          inputMode="numeric"
          value={number}
          onChange={(event) => setNumber(event.target.value)}
        />
        <TextField
          label="Top-1 (%)"
          inputMode="decimal"
          value={topOne}
          onChange={(event) => setTopOne(event.target.value)}
        />
        <TextField
          label="Top-3 (%)"
          inputMode="decimal"
          value={topThree}
          onChange={(event) => setTopThree(event.target.value)}
        />
      </div>
      <TextField
        label="Fecha de entrenamiento"
        type="datetime-local"
        value={trainedAt}
        onChange={(event) => setTrainedAt(event.target.value)}
      />
      {error && <Callout title={error} tone="warning" />}
      <Button label="Registrar versión" variant="secondary" type="submit" size="md" loading={isSubmitting} />
    </form>
  )
}
