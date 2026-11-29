/**
 * Recognition and accuracy display regressions for counts and decimal percentages.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { UsageTable } from './UsageTable'
import { AccuracyTable } from './AccuracyTable'

const counts = [
  [0, '0 reconocimientos', '0 reproducciones', '0 correcciones'],
  [1, '1 reconocimiento', '1 reproducción', '1 corrección'],
  [2, '2 reconocimientos', '2 reproducciones', '2 correcciones'],
] as const

describe('recognition display', () => {
  it.each(counts)('uses matching trainer-report nouns for %i events', (count, recognitions, views) => {
    render(
      <UsageTable
        rows={[
          {
            machineId: 'm1',
            machineName: 'Prensa',
            muscleGroup: 'Cuádriceps',
            recognitions: count,
            guideViews: count,
            stability: 'STABLE',
          },
        ]}
        onFlag={vi.fn()}
        isFlagging={false}
      />,
    )
    expect(screen.getByText(recognitions)).toBeInTheDocument()
    expect(screen.getByText(views)).toBeInTheDocument()
  })
  it.each(counts)(
    'uses matching accuracy-board nouns for %i events',
    (count, recognitions, _views, corrections) => {
      render(
        <AccuracyTable
          rows={[
            {
              machineId: 'm1',
              machineName: 'Prensa',
              muscleGroup: 'Cuádriceps',
              recognitions: count,
              corrections: count,
              hitRate: 71.8,
              improvementCandidate: true,
              suggestedAction: null,
            },
          ]}
        />,
      )
      expect(screen.getByText(recognitions)).toBeInTheDocument()
      expect(screen.getByText(corrections)).toBeInTheDocument()
      expect(screen.getByText('71,8 %')).toBeInTheDocument()
    },
  )
})
