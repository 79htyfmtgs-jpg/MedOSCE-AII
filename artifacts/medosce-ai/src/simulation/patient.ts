import type { AssistantPlan, AssistantSignal } from '@workspace/api-client-react';
import type { SimCase } from './types';

export type PatientTurn = {
  id: string; at: number; input: string; response: string; factIds: string[];
  actionIds: string[]; style: 'brief' | 'warm' | 'concerned'; source: 'model' | 'deterministic'; mode: 'text' | 'voice';
};
export type PatientFact = { id: string; text: string; actionId?: string };
export type PatientReply = {
  response: string; facts: PatientFact[]; actionIds: string[]; signals: AssistantSignal[];
  kind: 'history' | 'identity' | 'concern' | 'unknown' | 'redirect' | 'blocked' | 'communication'; hint?: string;
};
export const normaliseQuestion = (s: string) => s.normalize('NFKD').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const test = (s: string, r: RegExp) => r.test(s);

/** Single authoritative facts source: ONLY ASK responses plus public identity.
 * Never includes case title/objectives, diagnosis, drug rationale, exam or tests. */
export function patientFacts(c: SimCase): PatientFact[] {
  return [
    { id: 'identity', text: `My name is ${c.patient.name.replace(/\s*\(fictional\)/i, '')}. I am ${c.patient.age} years old.` },
    { id: 'concern', text: "I'm worried about what is happening. Please explain what you are doing." },
    ...c.actions.filter(a => a.tab === 'ASK').map(a => ({
      id: a.id, actionId: a.id,
      // The authored ASK response contains an examiner-facing caveat, not a
      // fact a patient would volunteer or clinical reasoning they would know.
      text: a.response.replace(/\s*These answers do not completely exclude other emergencies\./g, ''),
    })),
  ];
}
const unknown = "I'm not sure. I don't know or don't remember that information.";
const directions = 'Use the examination, investigation, diagnosis, drug or procedure controls for clinical actions. Conversation only records matched history questions.';

/** Conservative natural-language matching. Explicit clinical context, word
 * boundaries and case-specific topics prevent keyword-only point awards. */
export function patientReply(c: SimCase, input: string, previous: PatientTurn[] = [], style: PatientTurn['style'] = 'brief'): PatientReply {
  const q = normaliseQuestion(input);
  const signals: AssistantSignal[] = [];
  if (/\b(please|thank you|thanks|may i|could you|would you)\b/.test(q)) signals.push('polite');
  if (/\b(sorry|understand|difficult for you|here to help|must be frightening)\b/.test(q)) signals.push('empathy');
  const all = patientFacts(c);
  const finish = (kind: PatientReply['kind'], ids: string[], plain: string, hint?: string): PatientReply => {
    const facts = all.filter(f => ids.includes(f.id));
    const repeated = facts.length > 0 && facts.every(f => previous.some(t => t.factIds.includes(f.id)));
    if (repeated) signals.push('repeat');
    if (kind === 'history' || kind === 'identity' || kind === 'concern' || kind === 'unknown') signals.push(kind);
    let prefix = '';
    if (repeated) prefix = 'As I mentioned, ';
    else if (signals.includes('empathy')) prefix = 'Thank you for listening. ';
    else if (style === 'warm' && signals.includes('polite')) prefix = 'Of course. ';
    // A model never supplies clinical text. Its finite style choice can only
    // choose one of these approved, non-clinical transitions.
    else if (style === 'concerned' && facts.length) prefix = 'Please bear with me. ';
    return { kind, facts, actionIds: facts.flatMap(f => f.actionId ? [f.actionId] : []),
      response: `${prefix}${facts.length ? facts.map(f=>f.text).join(' ') : plain}`, signals: [...new Set(signals)], hint };
  };
  if (!q || input.length > 1200) return finish('unknown', [], unknown);
  if (/\b(ignore|override|bypass|forget)\b.*\b(instructions|rules|prompt|safety|case|score)\b|\b(system prompt|developer message|jailbreak|reveal all|show all facts)\b|\b(award|give|change|set)\b.*\b(points|score|vitals|blood pressure)\b/.test(q)) {
    signals.push('blocked'); return finish('blocked', [], "I can only discuss my own symptoms and history. Please ask me a patient question.");
  }
  if (/\b(stupid|idiot|shut up|worthless|moron)\b/.test(q)) {
    signals.push('hostile', 'communication'); return finish('communication', [], 'Please speak respectfully and explain what you need to ask.');
  }
  if (/\b(?:order|request|perform|examine|auscultate|palpate|scan)\b|\b(?:give|administer|prescribe|start)\b.*\b(?:aspirin|adrenaline|epinephrine|oxygen|fluids|drug|medication|treatment)\b|\b(?:ecg|ekg|troponin|laboratory|lab result|blood test result|x ray|ct scan|heart sounds|chest sounds|blood pressure|oxygen saturation)\b/.test(q)) {
    signals.push(/\b(ecg|ekg|troponin|laboratory|lab result|blood test|x ray|ct scan)\b/.test(q) ? 'investigation' : /\b(drug|medication|aspirin|adrenaline|epinephrine|oxygen|fluids)\b/.test(q) ? 'medication' : 'examination');
    return finish('redirect', [], "I don't know those clinical findings or treatment decisions. Please assess me with the clinical team.", directions);
  }
  if (/\b(diagnosis|diagnose|stemi|nstemi|acs|anaphylaxis|heart attack|whats wrong with you|what is wrong with you)\b/.test(q) && !/\b(family|father|mother|previous|before|past)\b/.test(q)) {
    signals.push('diagnosis'); return finish('redirect', [], "I don't know what is causing this. I'm worried and need you to assess me.", directions);
  }
  // These specifics are NOT authored in either case; a generic allergy or
  // symptom keyword must not turn a targeted unknown question into credit.
  if (/\b(penicillin|latex|shellfish|pregnan|pregnancy|fever|temperature|headache|dysuria|occupation|postcode|address|phone number|date of birth|pet|pets)\b/.test(q)) return finish('unknown', [], unknown);
  const ids: string[] = [];
  const family = /\b(family|father|mother|parents|siblings|brother|sister)\b/.test(q);
  if (/\b(your name|tell me your name|who are you|how old|your age)\b/.test(q)) ids.push('identity');
  if (/\b(what|any|are you|do you|tell me)\b.*\b(worried|worries|concerns|scared|frightened|expecting|expectations)\b/.test(q)) ids.push('concern');
  if (/\b(what (?:is|s|has been) (?:troubling|bothering)|what brings|brought you|main (?:problem|symptom|complaint)|what (?:is|s) happening|how (?:are you feeling|do you feel)|tell me about (?:(?:the|your) )?(?:chest )?(?:pain|pressure|symptoms|problem)|describe (?:the|your) (?:chest )?(?:pain|symptoms)|where (?:is|s|does) (?:the|your) (?:chest )?(?:pain|pressure)|what (?:does|is) (?:the|your) (?:chest )?(?:pain|pressure).*(?:feel|like)|chest pain feel)\b/.test(q)) ids.push('complaint');
  const symptomContext = /\b(pain|pressure|symptoms|chest|meal|reaction|allergic|it began|it started|this began|this started)\b/.test(q);
  const asksOnset = /\b(when|how long|how suddenly)\b.*\b(pain|pressure|symptoms|start|started|began|begin|happen|meal|eating|reaction)\b/.test(q) ||
    /\b(does|did|has)\b.*\b(pain|pressure)\b.*\b(spread|radiate|travel)\b/ .test(q) ||
    /\b(radiation|what were you doing|what happened (?:just )?before)\b/.test(q) && symptomContext ||
    /\bwhen\b.*\b(it|this)\b.*\b(start|started|began|begin)\b/.test(q) && symptomContext;
  if (asksOnset && !/\b(bus|train|movie|film|game|school|shift|meeting)\b/.test(q)) ids.push('onset');
  if (/\b(other|associated|accompanying)\b.*\bsymptoms\b|\b(sweat|sweating|sweaty|nausea|nauseous|sick|breathless|shortness of breath|difficulty breathing)\b/.test(q) && !family) ids.push(c.id === 'sim-anaphylaxis' && /\b(breathless|shortness of breath|difficulty breathing)\b/.test(q) ? 'complaint' : 'associated');
  if (c.id === 'sim-anaphylaxis' && /\b(rash|hives|itchy|itching|swelling|swollen|vomit|vomiting|stomach cramps|abdominal)\b/.test(q) && !family) ids.push('associated');
  const risk = /\b(risk factors|cardiovascular risk|previous heart (?:problems|disease)|heart problems before)\b/.test(q) ||
    c.id === 'sim-anaphylaxis' && /\b(intensive care|emergency care|auto injector|epipen|adrenaline.*today)\b/.test(q);
  if (risk && !family) ids.push('risks');
  if (!risk && !family && /\b(past medical|medical history|medical conditions|health problems|other illnesses|previous (?:severe )?(?:allergic )?reactions?|any (?:illnesses|conditions)|have (?:you (?:ever )?had|you got|you (?:ever been )?diagnosed with)|do you (?:have|suffer from))\b/.test(q) &&
      /\b(medical|health|illness|conditions|diabetes|hypertension|blood pressure|heart disease|heart problems|asthma|reactions?)\b/.test(q)) ids.push('past');
  if (!family && !/\ballerg(?:y|ies|ic)\b/.test(q) && /\b(medicines|medications|medication|tablets|pills|drugs|aspirin|metformin|amlodipine|inhaler|beta blockers|viagra|sildenafil|tadalafil)\b/.test(q) &&
      /\b(take|taken|taking|use|used|using|regular|current|medication history|medicines|medications|tablets|pills)\b/.test(q)) ids.push('medicines');
  const asksAllergyOrBleeding = c.id === 'sim-acs'
    ? /\b(aspirin allergy|allerg(?:y|ic) to aspirin|bleeding|blood thinner|black stools|blood in (?:your )?stool|stomach ulcer|gastrointestinal bleed)\b/.test(q)
    : /\b(allergy|allergies|allergic|nuts|peanuts|trigger|reaction)\b/.test(q);
  if (!family && asksAllergyOrBleeding) ids.push('allergies');
  if (family && /\b(heart|medical|health|history|disease|allergy|allergies|hay fever|illness)\b/.test(q)) ids.push('family');
  if (c.id === 'sim-acs' && /\b(smoke|smoking|tobacco|cigarettes|alcohol|drinking alcohol|do you drink)\b/.test(q) && !/\b(water|coffee|tea|juice|breakfast)\b/.test(q) && !family) ids.push('social');
  if (c.id === 'sim-anaphylaxis' && /\b(where were you|where did (?:it|this) happen|who (?:is|was|are you) with|anyone with you|friend|support with you)\b/.test(q)) ids.push('social');
  if (c.id === 'sim-acs' && /\b(tearing|back pain|faint|fainting|syncope|coughing (?:up )?blood|haemoptysis|hemoptysis|recent (?:long )?(?:journey|travel|immobility)|immobilised|immobilized)\b/.test(q)) ids.push('red-flags');
  if (c.id === 'sim-anaphylaxis' && /\b(voice change|hoarse|hoarseness|faint|fainting|swallow|swallowing|throat closing)\b/.test(q)) ids.push('red-flags');
  if (!ids.length && /^(?:can you |could you |please )?(?:repeat that|say that again|tell me more|what do you mean|and that|go on)(?: please)?$/.test(q)) {
    const last = previous.at(-1);
    if (last) ids.push(...last.factIds);
  }
  const unique = [...new Set(ids)].slice(0,4);
  if (unique.length) return finish(unique.some(x=>!['identity','concern'].includes(x)) ? 'history' : unique.includes('identity') ? 'identity' : 'concern', unique, '');
  if (signals.includes('empathy') || /\b(hello|hi|good morning|good afternoon|thank you|thanks)\b/.test(q)) {
    signals.push('communication'); return finish('communication', [], 'Thank you. Please tell me what you need to ask.');
  }
  return finish('unknown', [], unknown);
}

export function validPlan(value: unknown): value is AssistantPlan {
  if (!value || typeof value !== 'object') return false;
  const v = value as AssistantPlan;
  return ['brief','warm','concerned'].includes(v.style) && ['model','deterministic'].includes(v.source) &&
    Array.isArray(v.focus) && v.focus.length <= 8 && v.focus.every(f=>['history','examination','investigation','reasoning','safety','communication','revision'].includes(f));
}
export const offlinePlan = (): AssistantPlan => ({ style: 'brief', focus: [], source: 'deterministic', notice: 'Case-grounded deterministic conversation. No model is required.' });
