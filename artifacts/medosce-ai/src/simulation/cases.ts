import type { SimAction, SimCase, Criterion, Domain } from './types';

const checked = '2026-11-29';
const criterion = (id: string, label: string, domain: Domain, weight = 2, critical = false, deadline?: number): Criterion =>
  ({ id, label, domain, weight, critical, deadline, recommendation: `Review: ${label.toLowerCase()}.` });
const question = (id: string, group: string, label: string, response: string): SimAction =>
  ({ id, group, label, response, tab: 'ASK', criterion: id });
const exam = (id: string, group: string, label: string, response: string): SimAction =>
  ({ id, group, label, response, tab: 'EXAMINATION', criterion: id });
const procedure = (id: string, label: string, response: string, requires?: string[]): SimAction =>
  ({ id, label, response, requires, tab: 'PROCEDURES', group: 'Supported procedures', criterion: id });
const missingTests = (names: string[]): SimAction[] => names.map(name => ({
  id: `test-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`, label: name, tab: 'INVESTIGATIONS', group: 'Other tests',
  response: 'No result is supplied in this authored scenario. Consider whether this test would change immediate management.',
  result: { status: 'not-supplied', finding: 'unknown', significance: 'A request is not evidence of a normal or abnormal result.' },
}));

/** Original fictional teaching cases, not real patient data or a validated physiology model.
 * Existing OSCE themes inform the vignettes, but these versioned simulator
 * variants do not add results to the original OSCE or case-library scenarios.
 */
export const SIM_CASES: SimCase[] = [
  {
    id: 'sim-acs', version: '1.0.0', title: 'Acute chest discomfort', specialty: 'Cardiology', difficulty: 'Intermediate', sourceStationId: 'chest-pain',
    patient: { name: 'Alex Morgan (fictional)', age: 55, sex: 'Male', weight: 82, complaint: 'Heavy central chest pressure for 30 minutes', background: 'History is elicited through ASK; do not assume an infarct subtype.', condition: 'Alert, anxious and clammy; urgent assessment required.' },
    objectives: ['Prioritise suspected acute coronary syndrome', 'Distinguish an investigation order from interpretation', 'Check antiplatelet contraindications and arrange monitored escalation'],
    initialVitals: { hr: 108, sbp: 146, dbp: 88, rr: 23, spo2: 96, temperature: 36.8 },
    stableVitals: { hr: 94, sbp: 132, dbp: 82, rr: 19, spo2: 96, temperature: 36.8 },
    deterioratedVitals: { hr: 132, sbp: 88, dbp: 58, rr: 30, spo2: 91, temperature: 36.8 },
    deadline: 600, duration: 1200, treatmentId: 'aspirin', recoveryRequires: ['aspirin', 'call-help', 'monitor', 'ecg', 'reassess'],
    criteria: [
      ...['complaint', 'onset', 'associated', 'past', 'medicines', 'allergies', 'family', 'social', 'risks', 'red-flags'].map(id => criterion(id, ({ complaint: 'Clarify presenting complaint', onset: 'Characterise onset and radiation', associated: 'Ask associated symptoms', past: 'Ask past medical history', medicines: 'Ask medication history', allergies: 'Check aspirin allergy and bleeding', family: 'Ask family history', social: 'Ask social history', risks: 'Assess cardiovascular risks', 'red-flags': 'Screen dissection and embolic red flags' } as Record<string,string>)[id]!, 'history')),
      criterion('general', 'Assess general appearance and perfusion', 'examination'), criterion('cardiorespiratory', 'Perform focused cardiovascular and respiratory examination', 'examination'),
      criterion('ecg', 'Request urgent 12-lead ECG', 'investigation', 3, true, 600), criterion('troponin', 'Request serial cardiac biomarkers', 'investigation'),
      criterion('interpret', 'Recognise diagnostic uncertainty without ECG or troponin results', 'interpretation', 3),
      criterion('differentials', 'Record a relevant differential diagnosis', 'diagnosis'), criterion('final', 'Support a working diagnosis with elicited evidence', 'diagnosis', 3),
      criterion('aspirin', 'Select appropriate aspirin loading dose after contraindication checks', 'treatment', 3, true),
      criterion('iv', 'Obtain consent and prepare IV access', 'procedure'), criterion('monitor', 'Apply ECG, BP and oxygen saturation monitoring', 'procedure', 3, true),
      criterion('call-help', 'Call urgent senior/cardiology help', 'safety', 3, true, 300), criterion('reassess', 'Reassess after intervention', 'safety'),
    ],
    actions: [
      question('complaint', 'Presenting complaint', 'What is troubling you most?', 'There is a heavy pressure in the middle of my chest.'),
      question('onset', 'History of presenting illness', 'When did the pain start and where does it spread?', 'It began at rest about half an hour ago and spreads to my left arm and jaw.'),
      question('associated', 'Associated symptoms', 'Any sweating, nausea or shortness of breath?', 'I feel sweaty and sick, and a little breathless.'),
      question('past', 'Past medical history', 'What medical conditions do you have?', 'I have high blood pressure and type 2 diabetes.'),
      question('medicines', 'Medication history', 'What medicines have you taken, including erectile-dysfunction medicines?', 'I take metformin and amlodipine. I have not taken aspirin today or any erectile-dysfunction medicines.'),
      question('allergies', 'Allergies', 'Any aspirin allergy, active bleeding or recent gastrointestinal bleeding?', 'No known aspirin allergy and no active or recent bleeding.'),
      question('family', 'Family history', 'Any heart disease in the family?', 'My father had a heart attack in his fifties.'),
      question('social', 'Social history', 'Do you smoke or drink alcohol?', 'I smoke daily. I drink occasionally.'),
      question('risks', 'Risk factors', 'Have you had diabetes, hypertension or previous heart problems?', 'I have diabetes and hypertension, but no previous diagnosed heart problem.'),
      question('red-flags', 'Red flags', 'Any tearing back pain, fainting, coughing blood or recent immobility?', 'No tearing pain, fainting or coughing blood, and no recent long journey or immobility. These answers do not completely exclude other emergencies.'),
      exam('general', 'General examination', 'Assess appearance, consciousness and peripheral perfusion', 'Clammy and anxious, alert, hands cool. Use current monitor readings for observations.'),
      exam('cardiorespiratory', 'Cardiovascular / respiratory', 'Examine heart, lungs, peripheral pulses and calves with consent', 'Heart sounds normal, chest clear, radial pulses equal and no calf tenderness in this fictional case.'),
      { id: 'ecg', tab: 'INVESTIGATIONS', group: 'Time-critical', label: 'Request 12-lead ECG', criterion: 'ecg', response: 'ECG requested urgently. No diagnostic 12-lead tracing is supplied; the bedside rhythm illustration cannot establish infarct type.', result: { status: 'not-supplied', finding: 'unknown', significance: 'Do not infer ST changes or rule out ACS without an actual tracing.' } },
      { id: 'troponin', tab: 'INVESTIGATIONS', group: 'Cardiac biomarkers', label: 'Request serial troponin', criterion: 'troponin', response: 'Serial troponin requested. No laboratory values are supplied.', result: { status: 'not-supplied', finding: 'unknown', significance: 'Use a local serial biomarker pathway; no infarction is proven by ordering the test.' } },
      { id: 'glucose', tab: 'INVESTIGATIONS', group: 'Bedside', label: 'Measure blood glucose', response: 'Authored fictional simulator result: capillary glucose 7.8 mmol/L.', result: { status: 'available', finding: 'abnormal', significance: 'Above the usual fasting range; meal timing is unknown. It neither confirms nor excludes ACS and is not hypoglycaemia.' } },
      { id: 'interpret', tab: 'INVESTIGATIONS', group: 'Interpretation', label: 'ECG and troponin results are unavailable; ACS remains suspected, not proven', criterion: 'interpret', requires: ['ecg', 'troponin'], response: 'Appropriate uncertainty recorded. Continue urgent assessment; neither a rhythm monitor nor missing results excludes ACS.' },
      { id: 'interpret-normal', tab: 'INVESTIGATIONS', group: 'Interpretation', label: 'Missing ECG and troponin results exclude ACS', unsafe: 'Falsely excluded ACS without results.', response: 'Unsafe interpretation. No results were supplied and ACS remains possible.' },
      ...missingTests(['CBC', 'Renal function', 'Liver function', 'Electrolytes', 'ABG', 'Chest X-ray', 'Ultrasound', 'CT']),
      procedure('call-help', 'Call senior/cardiology team for urgent assessment', 'Urgent senior and cardiology help requested; this is not proof of reperfusion or cure.'),
      procedure('monitor', 'Apply ECG, BP and oxygen saturation monitoring', 'Continuous simulated monitoring applied; repeated observations are needed.'),
      procedure('iv', 'Explain, obtain consent, check identity and use aseptic IV cannulation', 'Consent, identity and aseptic preparation recorded; IV access established.'),
      procedure('reassess', 'Reassess symptoms, perfusion and vital signs after treatment', 'Reassessment performed. Compare monitor history and continue specialist assessment.', ['aspirin']),
      { id: 'oxygen', tab: 'PROCEDURES', group: 'Supportive care', label: 'Titrate oxygen only if SpO₂ is below 94%; target 94–98%', response: 'Oxygen indication assessed against the current saturation. Routine oxygen is not needed at 94% or above.' },
      { id: 'discharge', tab: 'PROCEDURES', group: 'Disposition', label: 'Discharge with reassurance before emergency assessment', response: 'Unsafe discharge decision recorded. The suspected cardiac emergency still needs urgent assessment.', unsafe: 'Premature discharge of suspected ACS.' },
    ],
    medications: [{
      id: 'aspirin', label: 'Aspirin', doses: ['300 mg', '30 mg', '3000 mg'], routes: ['Oral, chewed', 'Intravenous'], frequencies: ['Once, loading dose', 'Every 5 minutes'],
      correct: { dose: '300 mg', route: 'Oral, chewed', frequency: 'Once, loading dose' }, criterion: 'aspirin', requires: ['allergies', 'red-flags'],
      rationale: 'NICE recommends a single 300 mg aspirin loading dose for suspected ACS unless clearly allergic. This scenario checks bleeding and competing emergencies first.',
      cautions: 'Known aspirin hypersensitivity or significant active bleeding requires senior-led alternatives. Consider aortic dissection and do not delay urgent transfer.',
      adverseEffects: 'Bleeding, gastrointestinal irritation and hypersensitivity.', interactions: 'Anticoagulants and other antiplatelets increase bleeding risk; review medication history.',
    }],
    diagnoses: ['Suspected acute coronary syndrome', 'Proven STEMI without test results', 'Reflux alone; no urgent assessment', 'Pulmonary embolism', 'Aortic dissection'],
    correctDiagnosis: 'Suspected acute coronary syndrome', differentialDiagnoses: ['Pulmonary embolism', 'Aortic dissection'],
    supporting: ['Central pressure radiating to arm and jaw', 'Sweating and nausea', 'Diabetes, hypertension and smoking'],
    contradictory: ['Absence of tearing pain does not fully exclude dissection', 'No diagnostic ECG or biomarker result is supplied'],
    completion: 'Score at least 70%, all critical actions on time, evidence-based working diagnosis, and monitored stabilisation with urgent specialist care. No claim of infarct cure.',
    references: [{ title: 'NICE CG95: recent-onset chest pain, immediate ACS management', url: 'https://www.nice.org.uk/guidance/cg95/chapter/recommendations', checked }],
  },
  {
    id: 'sim-anaphylaxis', version: '1.0.0', title: 'Rapid-onset allergic emergency', specialty: 'Emergency medicine', difficulty: 'Advanced', sourceStationId: 'anaphylaxis',
    patient: { name: 'Sam Taylor (fictional)', age: 28, sex: 'Female', weight: 65, complaint: 'Throat tightness and breathlessness after a meal', background: 'Ask for relevant history without delaying emergency care.', condition: 'Distressed, hoarse and flushed, with impaired breathing and circulation.' },
    objectives: ['Recognise anaphylaxis from ABC compromise', 'Prioritise IM adrenaline without waiting for tests', 'Reassess, provide supportive care and arrange ongoing observation'],
    initialVitals: { hr: 128, sbp: 84, dbp: 52, rr: 30, spo2: 90, temperature: 36.7 },
    stableVitals: { hr: 98, sbp: 108, dbp: 68, rr: 21, spo2: 96, temperature: 36.7 },
    deterioratedVitals: { hr: 148, sbp: 64, dbp: 38, rr: 36, spo2: 80, temperature: 36.7 },
    deadline: 120, duration: 1200, treatmentId: 'adrenaline', recoveryRequires: ['adrenaline', 'call-help', 'oxygen', 'position', 'fluids', 'reassess'],
    criteria: [
      ...['complaint', 'onset', 'associated', 'past', 'medicines', 'allergies', 'family', 'social', 'risks', 'red-flags'].map(id => criterion(id, ({ complaint: 'Clarify main complaint', onset: 'Identify trigger and rapid onset', associated: 'Ask about skin and gastrointestinal symptoms', past: 'Ask previous reactions and asthma', medicines: 'Check medications including beta-blockers', allergies: 'Ask known allergies', family: 'Ask relevant family history', social: 'Identify exposure setting and support', risks: 'Assess allergic and respiratory risk', 'red-flags': 'Recognise airway and circulatory red flags' } as Record<string,string>)[id]!, 'history')),
      criterion('abc', 'Perform focused airway, breathing and circulation assessment', 'examination', 3, true),
      criterion('skin', 'Examine skin and mucosa', 'examination'),
      criterion('tryptase', 'Plan timed tryptase after stabilisation, not before treatment', 'investigation'),
      criterion('interpret', 'Recognise anaphylaxis is a clinical diagnosis', 'interpretation', 3),
      criterion('differentials', 'Consider relevant alternative causes', 'diagnosis'), criterion('final', 'Identify anaphylaxis using elicited ABC findings', 'diagnosis', 3),
      criterion('adrenaline', 'Give correct adult IM adrenaline without delaying for tests', 'treatment', 4, true, 120),
      criterion('iv', 'Prepare safe IV access', 'procedure'), criterion('fluids', 'Give crystalloid with reassessment after IV access', 'procedure', 3),
      criterion('oxygen', 'Provide high-flow oxygen and monitor response', 'procedure', 3),
      criterion('position', 'Position safely and remove trigger when possible', 'safety', 2, true),
      criterion('call-help', 'Call resuscitation team immediately', 'safety', 3, true, 60),
      criterion('reassess', 'Reassess ABC and arrange observation', 'safety', 3, true),
    ],
    actions: [
      question('complaint', 'Presenting complaint', 'What is happening?', 'My throat feels tight and I cannot breathe properly.'),
      question('onset', 'History of presenting illness', 'When did it start and what happened just before?', 'It began within minutes after eating a restaurant meal.'),
      question('associated', 'Associated symptoms', 'Any rash, swelling, vomiting or abdominal discomfort?', 'I have itchy hives, swollen lips and stomach cramps.'),
      question('past', 'Past medical history', 'Any asthma or previous severe allergic reaction?', 'I have mild asthma. I have had hives after nuts but never felt this unwell.'),
      question('medicines', 'Medication history', 'Any regular medicines or beta-blockers?', 'I use an inhaler occasionally; I do not take beta-blockers or other regular tablets.'),
      question('allergies', 'Allergies', 'Any known allergies?', 'Nuts have caused hives before. The meal may have contained nuts.'),
      question('family', 'Family history', 'Any relevant family history?', 'My mother has hay fever; no other relevant family history that I know of.'),
      question('social', 'Social history', 'Where were you and is anyone with you?', 'I was at a restaurant with a friend who is here with me.'),
      question('risks', 'Risk factors', 'Have you needed emergency care for asthma or allergies?', 'No previous intensive care. I have not used an adrenaline auto-injector today.'),
      question('red-flags', 'Red flags', 'Any voice change, faintness or difficulty swallowing?', 'My voice is hoarse, swallowing feels difficult and I feel faint.'),
      exam('abc', 'General / cardiovascular / respiratory', 'Assess airway, breathing, circulation and consciousness immediately', 'Hoarse voice, wheeze, increased work of breathing, weak pulse and delayed capillary refill. Still responsive. Refer to live observations.'),
      exam('skin', 'Skin examination', 'Examine skin, lips and mucosa with consent', 'Widespread urticaria and lip swelling in this fictional case.'),
      { id: 'tryptase', tab: 'INVESTIGATIONS', group: 'After initial treatment', label: 'Plan timed mast-cell tryptase after emergency treatment', criterion: 'tryptase', requires: ['adrenaline'], response: 'Authored result status: sample accepted by the fictional laboratory; result pending. No concentration is provided.', result: { status: 'pending', finding: 'unknown', significance: 'Tryptase supports later assessment; do not wait for it or use it to rule out acute anaphylaxis.' } },
      { id: 'glucose', tab: 'INVESTIGATIONS', group: 'Bedside', label: 'Measure blood glucose', response: 'Authored fictional simulator result: capillary glucose 5.6 mmol/L.', result: { status: 'available', finding: 'normal', significance: 'Within the usual adult range; does not explain ABC compromise and must not delay treatment.' } },
      { id: 'interpret', tab: 'INVESTIGATIONS', group: 'Interpretation', label: 'Anaphylaxis is a clinical diagnosis; do not delay adrenaline for a test', criterion: 'interpret', requires: ['abc'], response: 'Appropriate interpretation: sudden ABC compromise after likely allergen exposure is sufficient for emergency action.' },
      ...missingTests(['ECG', 'CBC', 'Renal function', 'Liver function', 'Electrolytes', 'Cardiac biomarkers', 'ABG', 'Chest X-ray', 'Ultrasound', 'CT']),
      procedure('call-help', 'Call resuscitation team immediately', 'Resuscitation team called. Emergency support is coming; continue immediate treatment.'),
      procedure('position', 'Remove trigger; lie flat with legs elevated or supported sitting if breathing requires', 'Further exposure stopped; safe supported position used. Do not allow sudden standing or walking.'),
      procedure('oxygen', 'Give high-flow oxygen and monitor SpO₂', 'High-flow oxygen applied in the scenario. This supports oxygenation but does not replace IM adrenaline.'),
      procedure('iv', 'Check identity, explain, obtain appropriate consent and use aseptic IV access', 'Safe IV preparation and access recorded; do not delay IM adrenaline for access.'),
      procedure('fluids', 'Give 500 mL IV crystalloid bolus and reassess circulation', 'Adult crystalloid bolus given with reassessment; further fluids need response-guided clinical review.', ['iv']),
      procedure('reassess', 'Reassess ABC; repeat IM adrenaline after 5 minutes if ABC problems persist; arrange observation', 'ABC reassessment and ongoing hospital observation plan recorded. Persistent ABC compromise after two IM doses requires specialist refractory-anaphylaxis management.', ['adrenaline']),
      { id: 'stand', tab: 'PROCEDURES', group: 'Positioning', label: 'Ask patient to stand and walk to another room', unsafe: 'Unsafe standing during anaphylactic shock.', response: 'Sudden standing worsens venous return in anaphylaxis. Deterioration risk increased.' },
    ],
    medications: [{
      id: 'adrenaline', label: 'Adrenaline (epinephrine), 1 mg/mL', doses: ['500 micrograms (0.5 mL)', '50 micrograms (0.05 mL)', '5 mg (5 mL)'],
      routes: ['IM, anterolateral thigh', 'IV bolus'], frequencies: ['Initial dose; repeat after 5 minutes if ABC problems persist', 'Every 30 seconds'],
      correct: { dose: '500 micrograms (0.5 mL)', route: 'IM, anterolateral thigh', frequency: 'Initial dose; repeat after 5 minutes if ABC problems persist' },
      criterion: 'adrenaline', rationale: 'RCUK adult dose: 500 micrograms IM into the anterolateral thigh; repeat after 5 minutes if ABC problems persist. Do not delay for investigations.',
      cautions: 'No absolute contraindication to IM adrenaline in life-threatening anaphylaxis. IV adrenaline is for experienced specialists in an appropriate setting, not a routine IV bolus.',
      adverseEffects: 'Tremor, palpitations and tachycardia; dosing or route errors can cause severe hypertension and arrhythmia.',
      interactions: 'Beta-blockers can reduce treatment response; refractory cases need expert management. This case has no beta-blocker exposure.',
    }],
    diagnoses: ['Anaphylaxis', 'Isolated urticaria without ABC compromise', 'Panic attack only', 'Acute asthma', 'Vasovagal episode'],
    correctDiagnosis: 'Anaphylaxis', differentialDiagnoses: ['Acute asthma', 'Vasovagal episode'],
    supporting: ['Rapid onset after likely allergen', 'Hoarseness and wheeze with shock', 'Urticaria and lip swelling'],
    contradictory: ['Hypotension and mucosal swelling argue against isolated asthma or panic', 'Normal glucose does not remove the allergic emergency'],
    completion: 'Score at least 70%, immediate help, IM adrenaline within the educational 120-second priority window, safe positioning, reassessment, and stabilisation. Simulation thresholds are teaching choices, not guideline-derived biological deadlines.',
    references: [
      { title: 'RCUK 2025 special circumstances: anaphylaxis', url: 'https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/special-circumstances-guidelines', checked },
      { title: 'RCUK anaphylaxis algorithm: adult IM dose and fluid challenge (2021, still referenced by 2025 guidance)', url: 'https://www.resus.org.uk/sites/default/files/2021-04/Anaphylaxis%20algorithm%202021.pdf', checked },
    ],
  },
];
export const getSimCase = (id: string) => SIM_CASES.find(c => c.id === id);
