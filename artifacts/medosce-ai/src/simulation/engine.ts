import { DOMAINS, type Domain, type EncounterEvent, type SimAttempt, type SimCase, type Vitals } from './types';

export function createSimulation(c: SimCase, id: string, now: number): SimAttempt {
  return {
    id, caseId: c.id, caseVersion: c.version, rubricVersion: 'clinsim-v1', startedAt: new Date(now).toISOString(),
    elapsed: 0, running: false, lastTick: now, covered: [], performed: [], penalties: [], differentials: [],
    events: [], readings: [{ at: 0, vitals: { ...c.initialVitals } }],
  };
}
const has = (a: SimAttempt, id: string) => a.performed.includes(id);
const clone = (a: SimAttempt): SimAttempt => structuredClone(a);
function event(a: SimAttempt, label: string, response: string, correct: boolean, kind: EncounterEvent['kind'], actionId?: string) {
  a.events.push({ id: a.events.length + 1, at: a.elapsed, label, response, correct, kind, actionId });
}
function cover(a: SimAttempt, id: string) { if (!a.covered.includes(id)) a.covered.push(id); }
function penalty(a: SimAttempt, key: string, label: string, domain: Domain, points = 5, critical = true) {
  if (!a.penalties.some(p => p.key === key)) a.penalties.push({ key, label, domain, points, critical });
}
export function isStabilised(c: SimCase, a: SimAttempt) {
  return a.treatmentAt !== undefined && a.elapsed - a.treatmentAt >= 30 &&
    c.recoveryRequires.every(id => has(a, id)) && !a.penalties.some(p => p.key.startsWith('med-') || p.key === 'stand' || p.key === 'discharge');
}
/** Educational deterministic response curves, not physiologic prediction. */
export function currentVitals(c: SimCase, a: SimAttempt): Vitals {
  // Initial treatment prevents further untreated progression in this simplified
  // model, but does not erase the deterioration already accrued.
  const untreatedSeconds = a.treatmentAt === undefined ? a.elapsed : Math.min(a.elapsed, a.treatmentAt);
  const timeRisk = Math.min(1, untreatedSeconds / (c.deadline * 2));
  const harm = Math.min(1, a.penalties.filter(p => p.key.startsWith('med-') || p.key === 'stand' || p.key === 'discharge').length * 0.4);
  const risk = Math.min(1, timeRisk + harm);
  const stable = isStabilised(c, a);
  const result = {} as Vitals;
  for (const key of Object.keys(c.initialVitals) as (keyof Vitals)[]) {
    let n = stable ? c.stableVitals[key] : c.initialVitals[key] + (c.deterioratedVitals[key] - c.initialVitals[key]) * risk;
    if (!stable && key === 'spo2' && has(a, 'oxygen')) n = Math.min(96, n + 3);
    result[key] = key === 'temperature' ? Math.round(n * 10) / 10 : Math.round(n);
  }
  return result;
}
export function patientStatus(c: SimCase, a: SimAttempt) {
  if (isStabilised(c, a)) return 'Stabilised for monitored specialist care';
  const v = currentVitals(c, a);
  if (v.sbp < 80 || v.spo2 < 85) return 'Critical deterioration — immediate expert help';
  if (a.elapsed >= c.deadline && !has(a, c.treatmentId)) return 'Deteriorating — time-critical treatment delayed';
  return 'Unstable — assessment and treatment required';
}

export function advanceSimulation(c: SimCase, original: SimAttempt, seconds: number, completedAt = new Date(original.lastTick + Math.max(0, Number.isFinite(seconds) ? seconds : 0) * 1000).toISOString()): SimAttempt {
  if (original.result || !Number.isFinite(seconds) || seconds <= 0) return original;
  const a = clone(original);
  a.elapsed = Math.min(c.duration, a.elapsed + Math.floor(seconds));
  for (const criterion of c.criteria) {
    if (criterion.deadline !== undefined && a.elapsed > criterion.deadline && !a.covered.includes(criterion.id)) {
      const key = `delay-${criterion.id}`;
      if (!a.penalties.some(p => p.key === key)) {
        penalty(a, key, `Delayed critical action: ${criterion.label}`, criterion.domain, 3);
        event(a, 'Priority alert', `Educational time window missed: ${criterion.label}. Act now; late action still helps but does not erase this delay.`, false, 'system');
      }
    }
  }
  const nextReading = Math.floor(original.elapsed / 15) * 15 + 15;
  for (let at = nextReading; at <= a.elapsed; at += 15) a.readings.push({ at, vitals: currentVitals(c, { ...a, elapsed: at }) });
  if (a.elapsed >= c.duration) return finishSimulation(c, a, completedAt);
  return a;
}

export function performAction(c: SimCase, original: SimAttempt, id: string): SimAttempt {
  if (original.result || !original.running) return original;
  const action = c.actions.find(x => x.id === id);
  if (!action) throw new Error('This clinical action is not supported by the selected scenario.');
  if (has(original, id)) return original;
  const a = clone(original);
  if (action.requires?.some(req => !has(a, req))) {
    // Failed preparations are recorded and can be retried after their prerequisites.
    penalty(a, `sequence-${id}`, `Premature action: ${action.label}`, action.tab === 'PROCEDURES' ? 'procedure' : 'interpretation', 2, false);
    event(a, action.label, 'Not performed: complete the relevant clinical preparation or obtain the required evidence first.', false, 'action', id);
    return a;
  }
  a.performed.push(id);
  if (action.unsafe) penalty(a, id, action.unsafe, action.tab === 'INVESTIGATIONS' ? 'interpretation' : 'safety', 8);
  else if (action.criterion) cover(a, action.criterion);
  event(a, action.label, action.response, !action.unsafe, 'action', id);
  a.readings.push({ at: a.elapsed, vitals: currentVitals(c, a) });
  return a;
}

export function administerMedication(c: SimCase, original: SimAttempt, id: string, dose: string, route: string, frequency: string): SimAttempt {
  if (original.result || !original.running) return original;
  const med = c.medications.find(x => x.id === id);
  if (!med) throw new Error('Medication not supported by this scenario.');
  if (has(original, id)) return original;
  const a = clone(original);
  const correct = dose === med.correct.dose && route === med.correct.route && frequency === med.correct.frequency;
  const prepared = !med.requires?.some(req => !has(a, req));
  if (!correct || !prepared) {
    const why = !correct ? 'Incorrect dose, route or frequency.' : 'Safety checks were not completed before treatment.';
    penalty(a, `med-${id}-${dose}-${route}-${frequency}-${prepared}`, `${med.label}: ${why}`, 'treatment', 8);
    event(a, `${med.label}: ${dose}, ${route}, ${frequency}`, `${why} No appropriate-treatment credit. ${med.cautions}`, false, 'medication', id);
  } else {
    a.performed.push(id);
    a.treatmentAt = a.elapsed;
    cover(a, med.criterion);
    event(a, `${med.label}: ${dose}, ${route}, ${frequency}`, `Correct authored educational regimen recorded. ${med.rationale} Reassessment and supportive care are still required.`, true, 'medication', id);
  }
  a.readings.push({ at: a.elapsed, vitals: currentVitals(c, a) });
  return a;
}

export function recordDiagnosis(c: SimCase, original: SimAttempt, value: string, kind: 'provisional' | 'differential' | 'final'): SimAttempt {
  if (original.result || !original.running) return original;
  if (!c.diagnoses.includes(value)) throw new Error('Diagnosis not supported by this scenario.');
  const a = clone(original);
  const key = `${kind}-${value}`;
  if (has(a, key)) return original;
  a.performed.push(key);
  if (kind === 'differential') {
    if (!a.differentials.includes(value)) a.differentials.push(value);
    if (c.differentialDiagnoses.includes(value)) cover(a, 'differentials');
    else penalty(a, `differential-${value}`, `Unsupported differential: ${value}`, 'diagnosis', 2, false);
  } else if (kind === 'provisional') a.provisional = value;
  else {
    const history = a.covered.filter(id => c.criteria.some(x => x.id === id && x.domain === 'history')).length;
    const examination = a.covered.some(id => c.criteria.some(x => x.id === id && x.domain === 'examination'));
    if (value === c.correctDiagnosis && history >= 2 && examination && has(a, 'interpret')) {
      a.finalDiagnosis = value; cover(a, 'final');
    } else if (value === c.correctDiagnosis) {
      // Can re-submit after gathering evidence: random correct guess is not a diagnosis credit.
      a.performed = a.performed.filter(x => x !== key);
      penalty(a, 'premature-final', 'Final diagnosis asserted before eliciting supporting evidence and interpretation.', 'diagnosis', 3, false);
      event(a, `Final diagnosis: ${value}`, 'Diagnosis not accepted for scoring yet. Elicit at least two history domains, an examination and interpret the relevant available or missing results.', false, 'diagnosis');
      return a;
    } else {
      a.finalDiagnosis = value;
      a.covered = a.covered.filter(x => x !== 'final');
      penalty(a, key, `Incorrect final diagnosis: ${value}`, 'diagnosis', 8);
    }
  }
  event(a, `${kind}: ${value}`, kind === 'final' ? 'Diagnostic decision recorded against the scenario evidence.' : 'Diagnostic hypothesis recorded; this does not treat the patient.', kind === 'provisional' || (kind === 'differential' ? c.differentialDiagnoses.includes(value) : value === c.correctDiagnosis), 'diagnosis');
  return a;
}

export function finishSimulation(c: SimCase, original: SimAttempt, completedAt: string): SimAttempt {
  if (original.result) return original;
  const a = clone(original);
  const missed = c.criteria.filter(x => !a.covered.includes(x.id));
  const criticalErrors = [...missed.filter(x => x.critical).map(x => `Missed: ${x.label}`), ...a.penalties.filter(p => p.critical).map(p => p.label)];
  const domains = (Object.keys(DOMAINS) as Domain[]).map(domain => {
    const criteria = c.criteria.filter(x => x.domain === domain);
    const maxWeight = criteria.reduce((s,x) => s + x.weight, 0);
    const earned = criteria.filter(x => a.covered.includes(x.id)).reduce((s,x) => s + x.weight, 0);
    const deduction = a.penalties.filter(x => x.domain === domain).reduce((s,x) => s + x.points, 0);
    return { domain, label: DOMAINS[domain].label, max: DOMAINS[domain].max, score: Math.max(0, Math.round(DOMAINS[domain].max * earned / (maxWeight || 1)) - deduction) };
  });
  const score = domains.reduce((s,x) => s + x.score, 0);
  const stable = isStabilised(c,a);
  a.running = false;
  a.result = {
    score, passed: score >= 70 && criticalErrors.length === 0 && stable && a.finalDiagnosis === c.correctDiagnosis,
    outcome: patientStatus(c,a), completedAt, caseVersion: a.caseVersion, rubricVersion: 'clinsim-v1', domains,
    completed: c.criteria.filter(x => a.covered.includes(x.id)).map(x => x.label), missed: missed.map(x => x.label),
    criticalErrors, recommendations: [...new Set([...missed.map(x => x.recommendation), ...a.penalties.map(p => `Review: ${p.label}`)])],
    reasoning: a.covered.includes('final') ? 'Working diagnosis supported by elicited history, examination and interpretation; treatment and outcome scored separately.' : 'Insufficient evidence or incorrect diagnostic conclusion; review the actual elicited findings before committing.',
    initialVitals: { ...c.initialVitals }, finalVitals: currentVitals(c,a),
  };
  return a;
}
