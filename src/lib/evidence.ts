/** How well a suggested value is supported. */
export type Evidence = 'studies' | 'limited' | 'coach' | 'none'

export const EVIDENCE_TEXTS: Record<Evidence, string> = {
  studies: 'Supported by studies',
  limited: 'Limited evidence',
  coach: 'Coaching rule of thumb',
  none: 'No tested target',
}
