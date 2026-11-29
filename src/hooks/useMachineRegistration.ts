/**
 * Registration and upload preview state for an administrator machine.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */
import { useEffect, useRef, useState } from 'react'
import { machinesService } from '@/services/machines.service'
import { exercisesService } from '@/services/exercises.service'
import type { GuideContent } from '@/types/machine'
import { machineInputError } from '@/utils/recognition'
import { useAsyncData } from './useAsyncData'
import { useAsyncAction } from './useAsyncAction'

/** Holds local files and validates measured video metadata before registering once. */
export function useMachineRegistration() {
  const [name, setName] = useState('')
  const [muscleGroup, setMuscleGroup] = useState('')
  const [photos, storePhotos] = useState<File[]>([])
  const [animation, storeAnimation] = useState<File | null>(null)
  const [duration, setDuration] = useState(0)
  const [content, setContent] = useState<GuideContent>({ keySteps: [], commonMistakes: [] })
  const [validation, setValidation] = useState<string | null>(null)
  const groups = useAsyncData(exercisesService.muscleGroups, 'No pudimos cargar los grupos musculares.')
  const creation = useAsyncAction(machinesService.register, 'No pudimos registrar la máquina.')
  const generation = useAsyncAction(machinesService.generateDraft, 'No pudimos generar el borrador.')
  const [registeredId, setRegisteredId] = useState<string | null>(null)
  const pending = useRef(false)
  const [photoUrls, setPhotoUrls] = useState<string[]>([])
  const [animationUrl, setAnimationUrl] = useState<string>()
  const allocated = useRef<{ photos: string[]; animation?: string }>({ photos: [] })
  useEffect(
    () => () => {
      allocated.current.photos.forEach((url) => URL.revokeObjectURL(url))
      if (allocated.current.animation) URL.revokeObjectURL(allocated.current.animation)
    },
    [],
  )
  function setPhotos(files: File[]) {
    allocated.current.photos.forEach((url) => URL.revokeObjectURL(url))
    const urls = files.map((file) => URL.createObjectURL(file))
    allocated.current.photos = urls
    storePhotos(files)
    setPhotoUrls(urls)
  }
  function setAnimation(file: File | null) {
    if (allocated.current.animation) URL.revokeObjectURL(allocated.current.animation)
    const url = file ? URL.createObjectURL(file) : undefined
    allocated.current.animation = url
    storeAnimation(file)
    setAnimationUrl(url)
    setDuration(0)
  }

  async function register(generateDraft = false) {
    if (pending.current) return null
    if (!animation) {
      setValidation('Agrega una animación MP4 de hasta 30 segundos.')
      return null
    }
    // A draft request may follow a successful registration without creating a duplicate machine.
    const input = {
      name: name.trim(),
      muscleGroup,
      referencePhotos: photos,
      animation,
      animationSeconds: Math.ceil(duration),
      ...content,
    }
    const error = machineInputError(input)
    setValidation(error)
    if (error) return null
    pending.current = true
    try {
      let id = registeredId
      if (!id) {
        const result = await creation.run(input)
        if (!result.ok) return null
        id = result.value.id
        setRegisteredId(id)
      }
      if (generateDraft) {
        const draft = await generation.run(id)
        return { id, draftError: draft.ok ? null : draft.error.message }
      }
      return { id, draftError: null }
    } finally {
      pending.current = false
    }
  }
  return {
    name,
    setName,
    muscleGroup,
    setMuscleGroup,
    photos,
    setPhotos,
    photoUrls,
    animation,
    setAnimation,
    animationUrl,
    duration,
    setDuration,
    content,
    setContent,
    register,
    registeredId,
    groups: groups.data ?? [],
    groupsError: groups.error,
    retryGroups: groups.refetch,
    isLoadingGroups: groups.isLoading,
    error: validation ?? creation.error?.message ?? null,
    draftError: generation.error?.message ?? null,
    isSaving: creation.isRunning || generation.isRunning,
  }
}
