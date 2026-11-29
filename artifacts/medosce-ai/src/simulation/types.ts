export const DOMAINS = {
  history: { label: 'History-taking', max: 12 },
  examination: { label: 'Physical examination', max: 12 },
  investigation: { label: 'Investigation selection', max: 12 },
  interpretation: { label: 'Investigation interpretation', max: 12 },
  diagnosis: { label: 'Diagnosis', max: 14 },
  treatment: { label: 'Medication and treatment', max: 18 },
  procedure: { label: 'Procedures', max: 10 },
  safety: { label: 'Safety and prioritisation', max: 10 },
} as const;
export type Domain = keyof typeof DOMAINS;
export type Tab = 'ASK' | 'EXAMINATION' | 'INVESTIGATIONS' | 'DIAGNOSIS' | 'DRUGS' | 'PROCEDURES';
export type Vitals = { hr: number; sbp: number; dbp: number; rr: number; spo2: number; temperature: number };
export type Criterion = { id: string; label: string; domain: Domain; weight: number; critical?: boolean; deadline?: number; recommendation: string };
export type SimAction = {
  id: string; tab: Tab; group: string; label: string; response: string;
  criterion?: string; requires?: string[]; unsafe?: string;
  result?: { status: 'available' | 'pending' | 'not-supplied'; finding: 'normal' | 'abnormal' | 'unknown'; significance: string };
};
export type Medication = {
  id: string; label: string; doses: string[]; routes: string[]; frequencies: string[];
  correct: { dose: string; route: string; frequency: string };
  criterion: string; requires?: string[]; rationale: string; cautions: string; adverseEffects: string; interactions: string;
};
export type SimCase = {
  id: string; version: string; title: string; specialty: string; difficulty: string; sourceStationId: string;
  patient: { name: string; age: number; sex: string; weight: number; complaint: string; background: string; condition: string };
  objectives: string[]; initialVitals: Vitals; stableVitals: Vitals; deterioratedVitals: Vitals;
  deadline: number; duration: number; treatmentId: string; recoveryRequires: string[];
  actions: SimAction[]; medications: Medication[]; criteria: Criterion[];
  diagnoses: string[]; correctDiagnosis: string; differentialDiagnoses: string[];
  supporting: string[]; contradictory: string[]; completion: string;
  references: { title: string; url: string; checked: string }[];
};
export type EncounterEvent = { id: number; at: number; label: string; response: string; kind: 'action' | 'medication' | 'diagnosis' | 'system'; correct: boolean; actionId?: string };
export type SimResult = {
  score: number; passed: boolean; outcome: string; completedAt: string; caseVersion: string; rubricVersion: 'clinsim-v1';
  domains: { domain: Domain; label: string; score: number; max: number }[];
  completed: string[]; missed: string[]; criticalErrors: string[]; recommendations: string[];
  reasoning: string; initialVitals: Vitals; finalVitals: Vitals;
};
export type SimAttempt = {
  id: string; caseId: string; caseVersion: string; rubricVersion: 'clinsim-v1'; startedAt: string;
  elapsed: number; running: boolean; lastTick: number; covered: string[]; performed: string[];
  penalties: { key: string; label: string; domain: Domain; points: number; critical: boolean }[];
  treatmentAt?: number; provisional?: string; finalDiagnosis?: string; differentials: string[];
  events: EncounterEvent[]; readings: { at: number; vitals: Vitals }[]; result?: SimResult;
  /** Optional for backwards compatibility; absent in historical attempts. */
  conversation?: import('./patient').PatientTurn[];
};
