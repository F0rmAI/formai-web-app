/**
 * Machine catalog and usage guide contracts.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

/** Lifecycle of an administrator-managed machine. */
export type MachineStatus = 'IN_REVIEW' | 'PUBLISHED' | 'RETIRED'

/** One reviewed instruction in a usage guide. */
export interface GuideStep {
  /** Instruction shown to the client. */
  text: string
  /** Whether a trainer must supervise this step. */
  requiresSupervision: boolean
}

/** Editable content of a usage guide. */
export interface GuideContent {
  /** At most four instructions. */
  keySteps: GuideStep[]
  /** At most two mistakes. */
  commonMistakes: string[]
}

/** Unpublished AI suggestions, always reviewed by an administrator. */
export interface GuideDraft {
  /** Suggested steps. */
  suggestedSteps: string[]
  /** Suggested mistakes. */
  suggestedMistakes: string[]
  /** Server generation timestamp. */
  generatedAt: string
}

/** Stability exposed by the recognizable-machine and usage resources. */
export type MachineStability = 'STABLE' | 'UNSTABLE'

/** Published machine available for linking. */
export interface RecognizableMachine {
  /** Machine identifier. */
  machineId: string
  /** Display name. */
  name: string
  /** Muscle group. */
  muscleGroup: string
  /** Recognition stability reported by the backend. */
  stability: MachineStability
}

/** Reviewed or unpublished usage guide returned by the server. */
export interface UsageGuide extends GuideContent {
  /** Identifier of the machine this guide belongs to. */
  machineId: string
  /** Animation media URL, resolved by the service against the API origin. */
  animationUrl: string
  /** Whole animation seconds. */
  animationSeconds: number
  /** Whether an administrator reviewed this guide. */
  reviewed: boolean
  /** Review timestamp, or null before review. */
  reviewedAt: string | null
}

/** Machine returned by the administrator catalog. */
export interface Machine {
  /** Machine identifier. */
  id: string
  /** Display name. */
  name: string
  /** Muscle group. */
  muscleGroup: string
  /** Catalog lifecycle. */
  status: MachineStatus
  /** Reference photo URLs. */
  referencePhotoUrls: string[]
  /** Current guide content. */
  usageGuide: UsageGuide
  /** Unpublished generated suggestions. */
  guideDraft: GuideDraft | null
  /** Retirement timestamp. */
  retiredAt: string | null
}

/** Multipart registration input. */
export interface RegisterMachineInput extends GuideContent {
  /** Machine name. */
  name: string
  /** Standard muscle group. */
  muscleGroup: string
  /** Measured media duration, at most thirty seconds. */
  animationSeconds: number
  /** At least eight JPEG files. */
  referencePhotos: File[]
  /** MP4 guide animation. */
  animation: File
}
