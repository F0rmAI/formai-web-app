/**
 * Recognition settings and reporting contracts.
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

/** Inclusive local-date reporting interval. */
export interface ReportPeriod {
  /** First day, YYYY-MM-DD. */
  from: string
  /** Last day, YYYY-MM-DD. */
  to: string
}

/** Trainer report; deliberately carries no accuracy. */
export interface MachineUsage {
  /** Machine identifier. */
  machineId: string
  /** Display name. */
  machineName: string
  /** Muscle group. */
  muscleGroup: string
  /** Number of recognition events. */
  recognitions: number
  /** Number of opened guides. */
  guideViews: number
  /** Stability reported by the backend. */
  stability: 'STABLE' | 'UNSTABLE'
}

/** Accuracy of one machine, for administrators only. */
export interface MachineAccuracy {
  /** Machine identifier. */
  machineId: string
  /** Display name. */
  machineName: string
  /** Muscle group. */
  muscleGroup: string
  /** Recognition count. */
  recognitions: number
  /** Percentage from 0 to 100. */
  hitRate: number
  /** Correction count. */
  corrections: number
  /** Server-authoritative flag for rates below eighty percent. */
  improvementCandidate: boolean
  /** Optional recommended next action. */
  suggestedAction: string | null
}

/** Administrator accuracy board. */
export interface AccuracyBoard {
  /** Active model version, when present. */
  activeVersion: number | null
  /** Top-1 percentage. */
  topOneAccuracy: number | null
  /** Top-3 percentage. */
  topThreeAccuracy: number | null
  /** Number of published recognizable machines. */
  recognizableMachines: number
  /** Per-machine measurements. */
  machines: MachineAccuracy[]
}

/** Version registration payload. */
export interface RegisterVersionInput {
  /** Positive version number. */
  number: number
  /** Top-1 percentage. */
  topOneAccuracy: number
  /** Top-3 percentage. */
  topThreeAccuracy: number
  /** Training timestamp in ISO format. */
  trainedAt: string
}

/** Registered model version. */
export interface ModelVersion extends RegisterVersionInput {
  /** Backend version status. */
  status: string
}

/** Singleton recognition model settings. */
export interface RecognitionModel {
  /** Model identifier. */
  id: string
  /** Confidence from zero to one. */
  confidenceThreshold: number
  /** Active version number, if any. */
  activeVersion: number | null
  /** Registered versions. */
  versions: ModelVersion[]
}
