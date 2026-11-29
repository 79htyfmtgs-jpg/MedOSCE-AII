import type { AssistantPlan, AssistantSignal } from '@workspace/api-client-react';
import type { SimAttempt, SimCase } from './types';
import { patientReply } from './patient';

export type TutorCard = { id: 'well' | AssistantPlan['focus'][number]; title: string; text: string };
/** Read-only explanations, never a replacement score or additional rubric. */
export function educationalFeedback(c: SimCase, a: SimAttempt, plan?: AssistantPlan): { cards: TutorCard[]; signals: AssistantSignal[] } {
  if (!a.result || a.caseId !== c.id || a.caseVersion !== c.version) throw new Error('A matching frozen debrief is required for educational feedback.');
  const covered = new Set(a.covered);
  const missed = (domain: string) => c.criteria.filter(x=>x.domain === domain && !covered.has(x.id)).map(x=>x.label);
  const turns = a.conversation ?? [];
  const replies = turns.map((t,i)=>patientReply(c,t.input,turns.slice(0,i)));
  const polite = replies.filter(r=>r.signals.includes('polite')).length;
  const empathy = replies.filter(r=>r.signals.includes('empathy')).length;
  const hostile = replies.filter(r=>r.signals.includes('hostile')).length;
  const unsupported = replies.filter(r=>['unknown','blocked','redirect'].includes(r.kind)).length;
  const cards: TutorCard[] = [{ id: 'well', title: 'What you did well',
    text: a.result.completed.length ? `Recorded completed criteria: ${a.result.completed.join('; ')}. Preserve these strengths while prioritising time-critical care.` : 'No completed criteria were recorded. Begin with a focused assessment and the case-specific emergency priorities.' }];
  const signals: AssistantSignal[] = [];
  for (const [domain,title,signal] of [
    ['history','Missed history questions','missing-history'],
    ['examination','Missed examination steps','missing-examination'],
    ['investigation','Missed investigations','missing-investigation'],
  ] as const) {
    const list = missed(domain);
    if (list.length) { cards.push({ id: domain, title, text: `Not recorded: ${list.join('; ')}. Practise an ordered approach without delaying urgent treatment.` }); signals.push(signal); }
  }
  const reasoning = [...missed('interpretation'), ...missed('diagnosis'), ...a.penalties.filter(p=>['interpretation','diagnosis'].includes(p.domain)).map(p=>p.label)];
  cards.push({ id: 'reasoning', title: 'Clinical reasoning', text: reasoning.length ? `Review: ${[...new Set(reasoning)].join('; ')}. Use elicited evidence, consider alternatives and preserve uncertainty when test results are missing.` : 'Diagnostic and interpretation criteria were recorded. Continue distinguishing suspected diagnoses from proven findings.' });
  if (reasoning.length) signals.push('reasoning-error');
  cards.push({ id: 'safety', title: 'Safety and prioritisation', text: a.result.criticalErrors.length ? `The frozen assessment recorded: ${a.result.criticalErrors.join('; ')}. Review the referenced case guidance and practise the time-critical sequence.` : 'No critical safety errors were recorded by this rubric. This is not independent confirmation of clinical competence.' });
  if (a.result.criticalErrors.length) signals.push('safety-error');
  cards.push({ id: 'communication', title: 'Communication quality', text: turns.length ?
    `${turns.length} saved free-text/voice turns; ${polite} contained recognised courteous phrasing and ${empathy} contained recognised empathic phrasing. ${hostile} contained recognised disrespectful phrasing; ${unsupported} needed clarification or redirection. These are transparent phrase checks, not a validated communication rating. Ask one focused question, acknowledge concerns and explain next steps.` :
    'No free-text or voice questions were recorded. Communication quality cannot be inferred from selectable actions alone. Practise open questions, empathy and clear explanations.' });
  signals.push('communication', 'revision');
  cards.push({ id: 'revision', title: 'Opportunities and revision topics', text: `${c.objectives.join('; ')}. ${a.result.recommendations.join(' ')} Review the case references and seek supervised feedback.` });
  const priority = plan?.focus ?? [];
  return { cards: [cards[0]!, ...cards.slice(1).sort((a,b)=>(priority.includes(a.id as AssistantPlan['focus'][number]) ? priority.indexOf(a.id as AssistantPlan['focus'][number]) : 99) - (priority.includes(b.id as AssistantPlan['focus'][number]) ? priority.indexOf(b.id as AssistantPlan['focus'][number]) : 99))], signals };
}
