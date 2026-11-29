/**
 * Assignment prescription rendering checks.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { CurrentRoutine } from '@/types/client'
import { ClientRoutineCard } from './ClientRoutineCard'

const exercise = { exerciseId: 'e1', exerciseName: 'Press', sets: 3, reps: 10, restSeconds: 90 }
const routine: CurrentRoutine = {
  id: 'r1', name: 'Base', assignedSince: '3 nov', version: 2, trainingDays: ['MONDAY'], note: 'Calienta',
  sessions: [
    { order: 1, label: 'Día A', exercises: [exercise, { ...exercise, exerciseId: 'e2', exerciseName: 'Remo' }] },
    { order: 2, label: 'Día B', exercises: [exercise] },
  ],
  loads: [{ sessionOrder: 1, exerciseId: 'e1', targetLoadKg: 0 }, { sessionOrder: 2, exerciseId: 'e1', targetLoadKg: 40.5 }],
}
describe('ClientRoutineCard', () => {
  it('shows every exercise, matching loads by session and exercise and keeping routine rest', () => {
    render(<ClientRoutineCard routine={routine} onEdit={vi.fn()} onViewVersions={vi.fn()} onEditLoads={vi.fn()} onRetry={vi.fn()} />)
    expect(screen.getByText(/Press · 3 × 10 · 0 kg · 90 s/)).toBeInTheDocument()
    expect(screen.getByText(/Remo · 3 × 10 · Carga libre · 90 s/)).toBeInTheDocument()
    expect(screen.getByText(/Press · 3 × 10 · 40,5 kg · 90 s/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar cargas' })).toBeEnabled()
  })
  it('blocks editing and provides retry if routine loading failed', () => {
    render(<ClientRoutineCard routine={{ ...routine, version: null, sessions: [] }} onEdit={vi.fn()} onViewVersions={vi.fn()} onEditLoads={vi.fn()} onRetry={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Editar cargas' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Reintentar rutina' })).toBeInTheDocument()
  })
})
