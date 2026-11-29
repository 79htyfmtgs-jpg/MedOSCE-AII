import type {
  PracticeMessage,
  PracticeResults,
  PracticeSession,
  Station,
  StationChecklistItem,
  AssessmentCriterion as ApiAssessmentCriterion,
  ClinicalAction,
  ClinicalAssessment,
} from '@workspace/api-client-react';

/** Optional contract fields keep historical snapshots readable without regrading. */
export type RubricVersion = 'legacy-v1' | 'clinical-v2';

export type AssessmentCriterion = ApiAssessmentCriterion;
export type AssessmentAction = ClinicalAction;
export type StationAssessment = ClinicalAssessment;
export type StationX = Station;
export type SessionX = PracticeSession & { usedActionIds?: string[] };
export type ResultsX = PracticeResults;

export type { PracticeMessage, StationChecklistItem };

export const STAGES = [
  { id: 'introduction', label: 'Introduction' },
  { id: 'history', label: 'History' },
  { id: 'examination', label: 'Examination' },
  { id: 'investigations', label: 'Investigations' },
  { id: 'interpretation', label: 'Interpretation' },
  { id: 'differential', label: 'Differential' },
  { id: 'diagnosis', label: 'Diagnosis' },
  { id: 'management', label: 'Management' },
] as const;

export type StageId = (typeof STAGES)[number]['id'];

export function criteriaFor(station: StationX, version: RubricVersion = 'clinical-v2'): AssessmentCriterion[] {
  if (version === 'clinical-v2' && station.assessment?.criteria?.length) return station.assessment.criteria;
  return station.checklist.map((c) => ({ ...c, weight: 1, critical: false }));
}
