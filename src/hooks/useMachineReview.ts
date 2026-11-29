/**
 * Administrator guide review, generation, discard and publication.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useCallback, useRef, useState } from 'react'
import { machinesService } from '@/services/machines.service'
import type { GuideContent, GuideDraft } from '@/types/machine'
import { guideError } from '@/utils/recognition'
import { useAsyncData } from './useAsyncData'
import { useAsyncAction } from './useAsyncAction'

/** Drafts contain text only: supervision must be chosen explicitly during review. */
function draftContent(draft: GuideDraft): GuideContent {
  return {
    keySteps: draft.suggestedSteps.map((text) => ({ text, requiresSupervision: false })),
    commonMistakes: draft.suggestedMistakes,
  }
}

/** Loads one machine; mount keyed by its id so edits never carry to another machine. */
export function useMachineReview(id: string) {
  const load = useCallback((signal: AbortSignal) => machinesService.get(id, signal), [id])
  const machine = useAsyncData(load, 'No pudimos cargar esta guía.')
  const [edited, setEdited] = useState<GuideContent | null>(null)
  const [validation, setValidation] = useState<string | null>(null)
  const pending = useRef(false)
  const publication = useAsyncAction(
    useCallback(
      async (content: GuideContent) => {
        await machinesService.saveGuide(id, content)
        await machinesService.publish(id)
      },
      [id],
    ),
    'No pudimos publicar la guía.',
  )
  const generation = useAsyncAction(machinesService.generateDraft, 'No pudimos generar el borrador.')
  const discard = useAsyncAction(machinesService.discardDraft, 'No pudimos descartar el borrador.')
  const draft = machine.data?.guideDraft
  const guide = machine.data?.usageGuide
  const content =
    edited ??
    (draft
      ? draftContent(draft)
      : { keySteps: guide?.keySteps ?? [], commonMistakes: guide?.commonMistakes ?? [] })
  async function generateDraft() {
    if (pending.current) return
    pending.current = true
    try {
      const result = await generation.run(id)
      if (result.ok) {
        setEdited(draftContent(result.value))
        machine.refetch()
      }
      return result
    } finally {
      pending.current = false
    }
  }
  async function discardDraft() {
    if (pending.current) return
    pending.current = true
    try {
      const result = await discard.run(id)
      if (result.ok) {
        setEdited(null)
        machine.refetch()
      }
    } finally {
      pending.current = false
    }
  }
  async function publish() {
    if (pending.current || machine.isLoading || machine.error || machine.data?.status !== 'IN_REVIEW')
      return null
    const error = guideError(content)
    setValidation(error)
    if (error) return null
    pending.current = true
    try {
      return await publication.run(content)
    } finally {
      pending.current = false
    }
  }
  return {
    ...machine,
    machine: machine.data,
    content,
    setContent: setEdited,
    generateDraft,
    discardDraft,
    publish,
    isSaving: publication.isRunning || generation.isRunning || discard.isRunning,
    actionError:
      validation ?? publication.error?.message ?? generation.error?.message ?? discard.error?.message ?? null,
  }
}
