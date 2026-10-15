export type StationLibraryStatus = "preserved" | "implemented" | "planned";
export type StationLibraryCategory =
  | "communication"
  | "history"
  | "reasoning"
  | "examination";

export type PublicChecklistItem = {
  id: string;
  label: string;
  hint: string;
  category: StationLibraryCategory;
};

type StationPlanDetails = {
  subjectGroup: string;
  clinicalSetting: string;
  learningObjectives: string[];
  patientScenario: string;
  expectedHistoryResponses: string[];
  examinationTasks: string[];
  relevantInvestigations: string[];
  criticalSafetyActions: string[];
  scoringRubric: string;
  targetedFeedback: string[];
};

type ActiveStationBlueprint = StationPlanDetails & {
  id: string;
  status: "preserved" | "implemented";
};

type PlannedStationBlueprint = StationPlanDetails & {
  id: string;
  status: "planned";
  subject: string;
  title: string;
  shortTitle: string;
  icon: string;
  durationMinutes: number;
  level: string;
  brief: string;
  checklist: PublicChecklistItem[];
};

export type StationLibraryBlueprint =
  | ActiveStationBlueprint
  | PlannedStationBlueprint;

export type RuntimeStationForLibrary = {
  id: string;
  subject: string;
  title: string;
  shortTitle: string;
  icon: string;
  durationMinutes: number;
  level: string;
  brief: string;
  checklist: Array<PublicChecklistItem & { keys?: string[] }>;
  replyRules: Array<{ text: string }>;
};

export type StationLibraryItem = StationPlanDetails & {
  id: string;
  subject: string;
  title: string;
  shortTitle: string;
  icon: string;
  durationMinutes: number;
  level: string;
  brief: string;
  status: StationLibraryStatus;
  checklist: PublicChecklistItem[];
  reviewStatus: "requires_qualified_clinician_review";
};

const rubric =
  "Four domains are each worth up to 25 points. Domain points come only from unique covered checklist items; repeated questions do not add credit.";

const activeBlueprints: ActiveStationBlueprint[] = [
  {
    id: "chest-pain",
    status: "preserved",
    subjectGroup: "Internal medicine",
    clinicalSetting: "Urgent primary-care assessment",
    learningObjectives: [
      "Structure a focused chest-pain history.",
      "Recognize potentially urgent features and explain immediate assessment.",
    ],
    patientScenario:
      "A 55-year-old patient presents with new central chest discomfort and cardiovascular risk factors.",
    expectedHistoryResponses: [],
    examinationTasks: ["Explain consent, observations, and a focused cardiovascular examination."],
    relevantInvestigations: ["Urgent ECG and locally appropriate acute chest-pain assessment."],
    criticalSafetyActions: ["Escalate suspected acute coronary syndrome promptly; do not reassure from history alone."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "asthma",
    status: "preserved",
    subjectGroup: "Internal medicine",
    clinicalSetting: "Primary-care respiratory review",
    learningObjectives: [
      "Characterize episodic wheeze and breathlessness.",
      "Assess control, triggers, treatment use, and acute warning signs.",
    ],
    patientScenario:
      "A 22-year-old patient describes recurrent wheeze and breathlessness, especially at night.",
    expectedHistoryResponses: [],
    examinationTasks: ["Describe respiratory observations and a focused chest examination when appropriate."],
    relevantInvestigations: ["Consider objective lung-function testing when clinically stable and appropriate."],
    criticalSafetyActions: ["Identify severe breathlessness, impaired speech, or rapidly worsening symptoms as urgent."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "stable-angina",
    status: "preserved",
    subjectGroup: "Internal medicine",
    clinicalSetting: "Outpatient cardiovascular assessment",
    learningObjectives: [
      "Assess exertional chest discomfort and its pattern.",
      "Discuss cardiovascular risk, investigations, escalation, and safety-netting.",
    ],
    patientScenario:
      "A 62-year-old patient reports predictable chest tightness while walking uphill that settles with rest.",
    expectedHistoryResponses: [],
    examinationTasks: ["Explain vital signs and a focused cardiovascular examination."],
    relevantInvestigations: ["Discuss ECG and locally appropriate cardiovascular investigations."],
    criticalSafetyActions: ["Escalate new rest pain or a changing symptom pattern urgently."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "abdominal-pain",
    status: "preserved",
    subjectGroup: "Surgery",
    clinicalSetting: "Urgent general-surgery assessment",
    learningObjectives: [
      "Take a systematic history for right-sided abdominal pain.",
      "Identify red flags and explain a proportionate examination and investigation plan.",
    ],
    patientScenario:
      "A 34-year-old patient has right-sided abdominal pain that began near the umbilicus and is worsening.",
    expectedHistoryResponses: [],
    examinationTasks: ["Explain consent, observations, and a focused abdominal examination."],
    relevantInvestigations: ["Consider urine, blood tests, and imaging according to clinical findings."],
    criticalSafetyActions: ["Escalate collapse, peritonism, severe progression, or possible pregnancy promptly."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "diabetes-counselling",
    status: "preserved",
    subjectGroup: "Internal medicine",
    clinicalSetting: "Primary-care diabetes review",
    learningObjectives: [
      "Explore the patient's ideas, concerns, and understanding of type 2 diabetes.",
      "Agree practical self-management, safety, and follow-up priorities.",
    ],
    patientScenario:
      "A patient with newly diagnosed type 2 diabetes is worried that injections will be needed immediately.",
    expectedHistoryResponses: [],
    examinationTasks: ["Describe routine foot, eye, kidney, and cardiovascular-risk review."],
    relevantInvestigations: ["Discuss HbA1c and locally recommended diabetes monitoring."],
    criticalSafetyActions: ["Explain when symptoms or acute illness require clinical advice."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "antenatal-examination",
    status: "preserved",
    subjectGroup: "Obstetrics and gynecology",
    clinicalSetting: "Routine antenatal clinic",
    learningObjectives: [
      "Review gestation, pregnancy wellbeing, and relevant obstetric history.",
      "Explain consent, focused antenatal examination, and safety-net advice.",
    ],
    patientScenario:
      "A patient at 28 weeks attends a routine antenatal review and asks what the examination involves.",
    expectedHistoryResponses: [],
    examinationTasks: ["Explain observations and abdominal/fetal assessment with consent."],
    relevantInvestigations: ["Discuss urine and other routine checks according to local antenatal guidance."],
    criticalSafetyActions: ["Escalate reduced fetal movement, bleeding, severe headache, or visual symptoms."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "copd-exacerbation",
    status: "implemented",
    subjectGroup: "Internal medicine",
    clinicalSetting: "Urgent respiratory assessment",
    learningObjectives: [
      "Characterize an acute change in breathlessness, cough, and sputum.",
      "Assess severity and explain focused examination, investigations, and escalation.",
    ],
    patientScenario:
      "A 68-year-old with COPD reports three days of worsening breathlessness and increased sputum.",
    expectedHistoryResponses: [],
    examinationTasks: ["Assess observations, oxygen saturation, work of breathing, and chest findings."],
    relevantInvestigations: ["Consider blood gas, chest imaging, ECG, and tests guided by severity."],
    criticalSafetyActions: ["Escalate hypoxia, exhaustion, confusion, or inability to speak safely."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "acute-kidney-injury",
    status: "implemented",
    subjectGroup: "Internal medicine",
    clinicalSetting: "Acute medical assessment",
    learningObjectives: [
      "Explore reduced urine output, fluid loss, medicines, and kidney history.",
      "Identify urgent complications and describe a safe initial assessment.",
    ],
    patientScenario:
      "A 73-year-old reports markedly reduced urine after several days of vomiting and poor intake.",
    expectedHistoryResponses: [],
    examinationTasks: ["Assess observations, hydration, volume status, and signs of fluid overload."],
    relevantInvestigations: ["Consider renal blood tests, electrolytes, urinalysis, and imaging when indicated."],
    criticalSafetyActions: ["Escalate anuria, pulmonary oedema, confusion, or suspected severe electrolyte disturbance."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "acute-ischaemic-stroke",
    status: "implemented",
    subjectGroup: "Internal medicine",
    clinicalSetting: "Emergency stroke assessment",
    learningObjectives: [
      "Establish symptom onset or last-known-well time and focused neurological symptoms.",
      "Describe urgent examination, brain imaging, and stroke-team escalation.",
    ],
    patientScenario:
      "A 71-year-old developed sudden right-arm weakness and difficulty speaking earlier today.",
    expectedHistoryResponses: [],
    examinationTasks: ["Assess airway, observations, glucose, and a focused neurological examination."],
    relevantInvestigations: ["Urgent brain imaging and locally directed stroke investigations."],
    criticalSafetyActions: ["Activate the local stroke pathway promptly; do not delay escalation for a complete history."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "iron-deficiency-anaemia",
    status: "implemented",
    subjectGroup: "Internal medicine",
    clinicalSetting: "General medical outpatient clinic",
    learningObjectives: [
      "Explore fatigue, exertional symptoms, diet, and possible blood loss.",
      "Explain examination and investigation of suspected iron-deficiency anaemia.",
    ],
    patientScenario:
      "A 46-year-old reports months of fatigue and reduced exercise tolerance.",
    expectedHistoryResponses: [],
    examinationTasks: ["Assess observations, pallor, and a focused examination based on symptoms."],
    relevantInvestigations: ["Consider full blood count, iron studies, and cause-directed investigation."],
    criticalSafetyActions: ["Escalate severe breathlessness, syncope, chest pain, or ongoing significant bleeding."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "postoperative-wound-infection",
    status: "implemented",
    subjectGroup: "Surgery",
    clinicalSetting: "Postoperative surgical review",
    learningObjectives: [
      "Assess wound changes, timing, systemic symptoms, and operative context.",
      "Recognize possible systemic infection and describe a focused assessment.",
    ],
    patientScenario:
      "A patient returns several days after abdominal surgery with a painful, increasingly red wound.",
    expectedHistoryResponses: [],
    examinationTasks: ["Assess observations and inspect the wound with consent and appropriate privacy."],
    relevantInvestigations: ["Consider blood tests, wound sampling, and imaging when findings warrant."],
    criticalSafetyActions: ["Escalate systemic illness, rapidly spreading redness, wound breakdown, or severe pain."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "breast-lump-assessment",
    status: "implemented",
    subjectGroup: "Surgery",
    clinicalSetting: "Breast clinic",
    learningObjectives: [
      "Characterize a breast lump and ask about associated breast symptoms.",
      "Explain respectful examination, triple assessment, and timely follow-up.",
    ],
    patientScenario:
      "A 39-year-old has noticed a new, painless breast lump and is worried about cancer.",
    expectedHistoryResponses: [],
    examinationTasks: ["Offer a chaperone and explain breast and regional-node examination before consent."],
    relevantInvestigations: ["Explain age-appropriate imaging and tissue sampling as part of triple assessment."],
    criticalSafetyActions: ["Ensure a new persistent lump receives timely specialist assessment."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "febrile-child",
    status: "implemented",
    subjectGroup: "Pediatrics",
    clinicalSetting: "Urgent pediatric assessment",
    learningObjectives: [
      "Assess fever, intake, urine output, activity, and age-specific risk.",
      "Recognize serious-illness features and describe a proportionate examination.",
    ],
    patientScenario:
      "A caregiver brings a 2-year-old with fever since yesterday and reduced appetite.",
    expectedHistoryResponses: [],
    examinationTasks: ["Assess age-appropriate observations, hydration, perfusion, breathing, and responsiveness."],
    relevantInvestigations: ["Choose tests based on age, appearance, and suspected source; avoid routine testing without indication."],
    criticalSafetyActions: ["Escalate reduced responsiveness, non-blanching rash, respiratory distress, or poor perfusion."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "bronchiolitis",
    status: "implemented",
    subjectGroup: "Pediatrics",
    clinicalSetting: "Pediatric urgent-care assessment",
    learningObjectives: [
      "Assess infant respiratory symptoms, feeding, hydration, and risk factors.",
      "Recognize respiratory compromise and explain supportive assessment.",
    ],
    patientScenario:
      "A caregiver reports that a 5-month-old has a coryzal illness, cough, and noisy breathing.",
    expectedHistoryResponses: [],
    examinationTasks: ["Assess respiratory effort, oxygen saturation, hydration, feeding, and apnea history."],
    relevantInvestigations: ["Explain that diagnosis is usually clinical and tests are selective."],
    criticalSafetyActions: ["Escalate apnea, cyanosis, severe work of breathing, or inability to maintain hydration."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "early-pregnancy-bleeding",
    status: "implemented",
    subjectGroup: "Obstetrics and gynecology",
    clinicalSetting: "Early-pregnancy assessment unit",
    learningObjectives: [
      "Assess bleeding, pain, gestation, and risk factors in early pregnancy.",
      "Recognize possible ectopic pregnancy and explain urgent assessment.",
    ],
    patientScenario:
      "A patient with a positive home pregnancy test reports vaginal bleeding and one-sided lower abdominal pain.",
    expectedHistoryResponses: [],
    examinationTasks: ["Assess stability and explain any abdominal or pelvic examination with consent and a chaperone."],
    relevantInvestigations: ["Consider pregnancy testing, blood group, serial hCG, and ultrasound according to local pathway."],
    criticalSafetyActions: ["Escalate collapse, shoulder-tip pain, severe pain, or haemodynamic instability immediately."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
  {
    id: "anaphylaxis",
    status: "implemented",
    subjectGroup: "Emergency medicine and resuscitation",
    clinicalSetting: "Emergency department resuscitation area",
    learningObjectives: [
      "Recognize a rapid multisystem allergic reaction and assess airway, breathing, and circulation.",
      "State immediate escalation and explain that investigations must not delay emergency care.",
    ],
    patientScenario:
      "A 26-year-old develops widespread hives, lip swelling, wheeze, and dizziness shortly after eating.",
    expectedHistoryResponses: [],
    examinationTasks: ["Perform an immediate ABC assessment and continuous observations."],
    relevantInvestigations: ["Do not delay emergency treatment for tests; consider later tryptase sampling when indicated."],
    criticalSafetyActions: ["Call for emergency help and follow the current local anaphylaxis protocol immediately."],
    scoringRubric: rubric,
    targetedFeedback: [],
  },
];

type PlannedSeed = [
  id: string,
  subjectGroup: string,
  title: string,
  level: string,
  durationMinutes: number,
  clinicalSetting: string,
  patientScenario: string,
  expectedHistoryResponses: string,
  examinationTasks: string,
  relevantInvestigations: string,
  criticalSafetyActions: string,
  checklist: string,
];

const plannedSeedRows: PlannedSeed[] = [
  // Internal medicine: 12 proposed, in addition to 8 preserved/implemented.
  ["heart-failure-review", "Internal medicine", "Heart failure review", "Intermediate", 8, "Cardiology outpatient clinic", "A 70-year-old with known heart failure reports increasing ankle swelling and reduced walking distance.", "More breathless lying flat; weight has risen; asks whether tablets are working.", "Assess observations, oedema, jugular venous pressure, and lung findings.", "ECG, renal function, natriuretic peptide, and echocardiography as clinically indicated.", "Escalate acute pulmonary oedema, hypoxia, chest pain, or syncope.", "communication:Agree agenda and concerns|history:Characterize breathlessness, orthopnoea, oedema, and weight change|history:Review medicines, adherence, fluid intake, and recent illness|reasoning:Identify decompensation and urgent red flags|examination:Describe focused volume-status and respiratory examination|examination:Plan appropriate cardiac tests and follow-up"],
  ["hypertension-review", "Internal medicine", "Hypertension review", "Foundation", 7, "Primary-care review", "A 52-year-old has repeated elevated blood-pressure readings and feels well.", "Home readings vary; no chest pain, focal deficit, or visual loss; family history of stroke.", "Repeat correctly measured blood pressure and consider cardiovascular examination.", "Confirm readings outside clinic and assess renal function and cardiovascular risk per local guidance.", "Escalate severe readings with acute neurological, cardiac, or visual symptoms.", "communication:Explain the purpose of review and invite concerns|history:Clarify readings, symptoms, and measurement context|history:Review medicines, family history, smoking, and cardiovascular risks|reasoning:Recognize symptoms requiring urgent assessment|examination:Explain repeat blood-pressure and focused examination|examination:Discuss confirmatory measurements and risk assessment"],
  ["atrial-fibrillation-review", "Internal medicine", "Atrial fibrillation review", "Intermediate", 8, "Cardiology clinic", "A 66-year-old with atrial fibrillation asks about intermittent palpitations and stroke prevention.", "Episodes last minutes; no collapse; takes an anticoagulant but missed doses.", "Assess pulse, observations, cardiovascular signs, and signs of bleeding.", "ECG and stroke/bleeding risk assessment with current local guidance.", "Escalate chest pain, syncope, severe breathlessness, or stroke symptoms.", "communication:Confirm the patient's main concern and consent|history:Characterize palpitations and associated symptoms|history:Review anticoagulation adherence, bleeding, and comorbidities|reasoning:Identify instability and stroke warning signs|examination:Describe pulse and cardiovascular assessment|examination:Explain ECG and individualized anticoagulation review"],
  ["chronic-kidney-disease-review", "Internal medicine", "Chronic kidney disease review", "Intermediate", 8, "Renal outpatient clinic", "A 61-year-old with chronic kidney disease attends for routine monitoring and medication review.", "Reports stable urine output; uses occasional over-the-counter pain tablets; no swelling.", "Assess blood pressure, oedema, hydration, and cardiovascular risk.", "Trend eGFR, urine albumin, electrolytes, and medication safety according to local guidance.", "Escalate acute decline, oliguria, pulmonary oedema, or severe electrolyte symptoms.", "communication:Explore the patient's understanding and priorities|history:Review kidney symptoms and recent change|history:Check medicines, NSAID exposure, diabetes, and blood pressure|reasoning:Recognize progression and acute complications|examination:Describe blood-pressure and fluid-status assessment|examination:Plan renal monitoring and medication review"],
  ["rheumatoid-arthritis-review", "Internal medicine", "Inflammatory arthritis review", "Intermediate", 8, "Rheumatology clinic", "A 44-year-old with inflammatory arthritis reports morning stiffness and painful swollen hands.", "Stiffness lasts over an hour; function is reduced; taking disease-modifying medicine.", "Examine affected joints, function, and extra-articular symptoms with consent.", "Inflammatory markers and treatment monitoring as directed by the shared-care plan.", "Escalate a hot acutely swollen joint, fever on immunosuppression, or eye pain.", "communication:Ask about function and treatment goals|history:Characterize joint distribution, stiffness, and flare pattern|history:Review medicines, monitoring, infection symptoms, and comorbidity|reasoning:Identify flare and immunosuppression-related red flags|examination:Describe a focused joint and function examination|examination:Plan appropriate monitoring and specialist follow-up"],
  ["gout-flare", "Internal medicine", "Acute gout assessment", "Foundation", 7, "Urgent primary-care clinic", "A 58-year-old has a suddenly painful red first metatarsophalangeal joint.", "Pain began overnight; prior similar episode; no injury; has chronic kidney disease.", "Assess the joint, temperature, skin integrity, and signs of systemic illness.", "Consider serum urate after the flare and aspiration when diagnosis is uncertain or infection possible.", "Treat a possible septic joint as urgent; do not assume every red joint is gout.", "communication:Clarify pain impact and expectations|history:Characterize onset, joint, prior attacks, and triggers|history:Review kidney disease, medicines, and infection risks|reasoning:Distinguish gout from urgent septic arthritis features|examination:Explain focused joint examination|examination:Discuss appropriate diagnostic tests and follow-up"],
  ["community-acquired-pneumonia", "Internal medicine", "Community-acquired pneumonia", "Intermediate", 8, "Acute medical assessment", "A 63-year-old presents with cough, fever, and breathlessness after several days of illness.", "Productive cough and pleuritic discomfort; reduced intake; no confusion at baseline.", "Assess observations, oxygenation, hydration, work of breathing, and chest signs.", "Consider chest imaging, blood tests, and microbiology based on severity and local guidance.", "Escalate hypoxia, hypotension, confusion, or rapidly increasing respiratory effort.", "communication:Establish the patient's concerns and consent|history:Characterize cough, fever, breathlessness, and duration|history:Review comorbidities, intake, allergies, and recent antibiotics|reasoning:Assess severity and signs of sepsis|examination:Describe respiratory observations and chest examination|examination:Plan severity-appropriate investigations and disposition"],
  ["cellulitis-assessment", "Internal medicine", "Cellulitis assessment", "Foundation", 7, "Same-day medical clinic", "A 57-year-old has a warm, tender area of spreading redness around a lower-leg skin break.", "Redness enlarged over two days; has diabetes; no rigors but feels unwell.", "Assess observations, extent of skin change, limb perfusion, and possible entry point.", "Consider blood tests or imaging when systemic illness, deep infection, or another diagnosis is suspected.", "Escalate sepsis, rapidly progressive change, pain out of proportion, or compromised perfusion.", "communication:Explain examination and agree the patient's priorities|history:Clarify onset, spread, pain, and systemic symptoms|history:Review skin breaks, diabetes, allergies, and prior episodes|reasoning:Identify sepsis and deep-infection warning signs|examination:Describe skin, limb, and vital-sign assessment|examination:Plan tests and review based on severity"],
  ["syncope-assessment", "Internal medicine", "Transient loss of consciousness", "Intermediate", 8, "Acute medical clinic", "A 73-year-old briefly lost consciousness while standing and recovered spontaneously.", "No prolonged confusion; recalls light-headedness; takes antihypertensives; no witnessed convulsion.", "Assess observations, postural symptoms, cardiovascular and neurological findings.", "ECG and targeted tests guided by history and examination.", "Escalate exertional syncope, abnormal ECG, injury, chest pain, or persistent neurological deficit.", "communication:Obtain the patient's account and consent|history:Reconstruct event, posture, prodrome, and recovery|history:Ask about medicines, cardiac history, and witness observations|reasoning:Identify cardiac and neurological red flags|examination:Describe cardiovascular and neurological assessment|examination:Plan ECG and focused investigations"],
  ["migraine-assessment", "Internal medicine", "Recurrent headache assessment", "Foundation", 7, "Primary-care clinic", "A 28-year-old reports recurrent headaches with nausea and sensitivity to light.", "Episodes are similar; no thunderclap onset; no weakness, fever, or recent head injury.", "Perform observations and a focused neurological examination when appropriate.", "Consider investigation only where history or examination suggests secondary headache.", "Escalate sudden severe onset, focal deficit, meningism, pregnancy-related concern, or altered consciousness.", "communication:Explore how headaches affect the patient's life|history:Characterize onset, duration, associated symptoms, and pattern|history:Review triggers, medicines, pregnancy possibility, and red flags|reasoning:Distinguish a recurrent pattern from secondary-headache warning signs|examination:Explain focused neurological examination|examination:Discuss proportionate investigation and safety-netting"],
  ["macrocytic-anaemia", "Internal medicine", "Macrocytosis review", "Intermediate", 8, "General medical clinic", "A 64-year-old is referred after a blood count showed macrocytosis.", "Reports tiredness and tingling feet; diet is limited; drinks alcohol most evenings.", "Assess pallor, gait, vibration sense, and signs of chronic disease.", "Review blood count, B12/folate, liver tests, thyroid function, and other directed tests.", "Escalate progressive neurological symptoms or severe symptomatic anaemia.", "communication:Explain the abnormal result without alarm|history:Ask about fatigue and neurological symptoms|history:Review diet, alcohol, medicines, and relevant conditions|reasoning:Identify neurological and severe-anaemia red flags|examination:Describe neurological and general examination|examination:Plan cause-directed blood tests and follow-up"],
  ["thyroid-function-review", "Internal medicine", "Thyroid symptoms review", "Foundation", 7, "Endocrine outpatient clinic", "A 36-year-old reports palpitations, heat intolerance, and recent weight change.", "Symptoms developed over weeks; no neck pain; takes no thyroid medication.", "Assess pulse, tremor, weight trend, eyes, and thyroid region as appropriate.", "Thyroid function tests and ECG when indicated by symptoms.", "Escalate marked tachycardia, fever, confusion, chest pain, or heart failure signs.", "communication:Ask what change is most concerning|history:Characterize weight, temperature, bowel, and cardiac symptoms|history:Review medicines, pregnancy context, and thyroid history|reasoning:Recognize severe thyrotoxicosis warning signs|examination:Describe pulse, tremor, eye, and thyroid assessment|examination:Plan thyroid tests and appropriate review"],
  // Surgery: 12 proposed, in addition to 3 preserved/implemented.
  ["biliary-colic", "Surgery", "Biliary colic assessment", "Foundation", 7, "General-surgery clinic", "A 41-year-old has episodic right-upper-quadrant pain after meals.", "Pain lasts hours and may radiate to the back; no jaundice or fever.", "Assess observations and explain abdominal examination.", "Consider liver tests and ultrasound according to presentation.", "Escalate fever, jaundice, persistent pain, or sepsis features.", "communication:Establish the patient's concern and consent|history:Characterize right-upper-quadrant pain and triggers|history:Ask about fever, jaundice, vomiting, and prior episodes|reasoning:Identify possible cholecystitis or obstruction red flags|examination:Describe abdominal examination|examination:Discuss liver tests and ultrasound"],
  ["acute-pancreatitis", "Surgery", "Acute pancreatitis assessment", "Intermediate", 8, "Emergency general-surgery unit", "A 47-year-old presents with severe epigastric pain radiating to the back and vomiting.", "Pain is persistent; prior gallstones; alcohol history requires sensitive exploration.", "Assess observations, hydration, abdominal tenderness, and systemic illness.", "Lipase, blood tests, and imaging guided by diagnosis and severity.", "Escalate shock, hypoxia, confusion, or organ dysfunction urgently.", "communication:Explain urgent assessment and obtain consent|history:Characterize pain, vomiting, and onset|history:Review gallstones, alcohol, medicines, and prior episodes|reasoning:Recognize severe disease and organ-dysfunction warning signs|examination:Describe observations and abdominal assessment|examination:Plan diagnostic tests and escalation"],
  ["bowel-obstruction", "Surgery", "Bowel obstruction assessment", "Intermediate", 8, "Emergency surgical assessment", "A 69-year-old has abdominal distension, colicky pain, vomiting, and no recent stool.", "No flatus; previous abdominal surgery; increasing thirst and reduced urine.", "Assess hydration, distension, bowel sounds, tenderness, and observations.", "Consider blood tests and urgent abdominal imaging per local pathway.", "Escalate peritonism, persistent severe pain, shock, or suspected strangulation.", "communication:Explain the need for prompt assessment|history:Ask about pain, vomiting, distension, stool, and flatus|history:Review previous operations, hernias, and medicines|reasoning:Identify strangulation and perforation signs|examination:Describe abdominal and hernia examination|examination:Plan imaging, blood tests, and surgical review"],
  ["urinary-retention", "Surgery", "Acute urinary retention", "Intermediate", 8, "Urgent urology assessment", "A 76-year-old cannot pass urine and has painful lower-abdominal fullness.", "Symptoms began overnight; has weak stream for months; no saddle numbness.", "Assess observations, bladder distension, and focused neurological signs.", "Bladder scan, urinalysis, renal function, and cause-directed tests.", "Escalate sepsis, renal impairment, saddle anaesthesia, or new leg weakness.", "communication:Explain a sensitive assessment and obtain permission|history:Clarify onset, voiding symptoms, pain, and urine changes|history:Review prostate, medicines, infection, and neurological symptoms|reasoning:Recognize cauda-equina and sepsis warning signs|examination:Describe bladder and focused neurological examination|examination:Plan bladder scan and appropriate tests"],
  ["inguinal-hernia", "Surgery", "Groin lump assessment", "Foundation", 7, "General-surgery clinic", "A 55-year-old notices a groin bulge that becomes more prominent on standing.", "Bulge reduces when lying down; mild ache; no vomiting or bowel obstruction symptoms.", "Explain consent and chaperone; examine groin standing and supine if appropriate.", "Imaging only if diagnosis is uncertain or complications are suspected.", "Urgently escalate an irreducible painful lump, vomiting, or skin discoloration.", "communication:Discuss privacy, consent, and chaperone preference|history:Characterize lump, reducibility, and discomfort|history:Ask about obstruction symptoms and prior surgery|reasoning:Identify incarceration and strangulation warning signs|examination:Describe focused groin examination|examination:Plan imaging or surgical referral when appropriate"],
  ["rectal-bleeding", "Surgery", "Rectal bleeding assessment", "Intermediate", 8, "Colorectal clinic", "A 59-year-old has noticed intermittent blood in the stool and a recent change in bowel habit.", "Blood is mixed with stool; some fatigue; no collapse; family history of bowel cancer.", "Assess observations, pallor, abdomen, and examination consent/chaperone.", "Blood count and urgent colorectal investigation according to local pathway.", "Escalate heavy bleeding, haemodynamic symptoms, severe pain, or obstruction.", "communication:Ask permission to discuss a sensitive symptom|history:Characterize bleeding, stool, and bowel-habit change|history:Review weight, fatigue, family history, and medicines|reasoning:Recognize significant bleeding and cancer warning features|examination:Explain abdominal and rectal examination options|examination:Plan blood tests and timely referral"],
  ["diabetic-foot-ulcer", "Surgery", "Diabetic foot ulcer review", "Intermediate", 8, "Multidisciplinary diabetic-foot clinic", "A 67-year-old with diabetes has a painless plantar ulcer noticed during dressing change.", "Ulcer has persisted for weeks; reduced sensation; no fever; footwear rubs the area.", "Assess wound, perfusion, sensation, deformity, and infection signs.", "Consider vascular assessment, imaging, and microbiology if clinically indicated.", "Urgently escalate systemic infection, ischaemia, deep infection, or exposed bone.", "communication:Explore self-care and agree a nonjudgmental plan|history:Ask duration, discharge, pain, and previous ulceration|history:Review diabetes, footwear, smoking, and vascular history|reasoning:Identify infection and limb-threat red flags|examination:Describe neurovascular and wound assessment|examination:Plan multidisciplinary review and appropriate tests"],
  ["skin-lesion-assessment", "Surgery", "Changing skin lesion", "Foundation", 7, "Minor-surgery assessment clinic", "A 48-year-old is concerned about a mole that has changed over several months.", "Reports enlargement and colour variation; no bleeding; sun exposure history.", "Inspect lesion and surrounding skin with consent and adequate lighting.", "Dermoscopic or histological assessment through the local lesion pathway.", "Expedite assessment for concerning change or suspected melanoma.", "communication:Explore the patient's concern and consent|history:Clarify change in size, shape, colour, and symptoms|history:Ask about sun exposure, prior lesions, and family history|reasoning:Recognize features needing urgent specialist review|examination:Describe focused skin examination|examination:Plan appropriate lesion assessment and referral"],
  ["acute-scrotal-pain", "Surgery", "Acute scrotal pain", "Advanced", 8, "Emergency urology assessment", "A 16-year-old presents with sudden unilateral scrotal pain and nausea.", "Pain began two hours ago; no urinary symptoms; no trauma.", "Assess observations and explain a focused genital examination with chaperone.", "Urgent ultrasound only if it will not delay specialist assessment.", "Possible torsion is time-critical; obtain immediate surgical/urology review.", "communication:Explain urgency and offer a chaperone|history:Clarify sudden onset, side, nausea, and prior episodes|history:Ask about urinary symptoms, trauma, and sexual health sensitively|reasoning:Identify torsion and infection red flags|examination:Describe consented scrotal and abdominal examination|examination:Arrange urgent specialist assessment and targeted tests"],
  ["postoperative-pain", "Surgery", "Postoperative pain review", "Foundation", 7, "Postoperative ward review", "A patient on day two after surgery reports pain that is worse than expected.", "Pain is increasing; analgesia helps briefly; has not passed much urine.", "Assess observations, wound, mobility, abdomen, and sedation status.", "Target tests to suspected complication rather than routine panels.", "Escalate sudden severe pain, instability, respiratory depression, or peritonism.", "communication:Validate pain and explain the review|history:Characterize pain and response to analgesia|history:Ask about breathing, mobility, urine, bowel function, and nausea|reasoning:Identify postoperative complication and medication risks|examination:Describe focused observations and surgical examination|examination:Plan cause-directed tests and review"],
  ["burns-assessment", "Surgery", "Burn injury assessment", "Intermediate", 8, "Emergency department", "A 32-year-old has a scald to the forearm from hot liquid at home.", "Injury occurred an hour ago; no smoke exposure; tetanus status uncertain.", "Assess burn size, depth, location, circulation, and pain after consent.", "Use burn-size estimation and tests guided by inhalation or associated injury concerns.", "Escalate airway exposure, circumferential injury, major burns, or neurovascular compromise.", "communication:Establish mechanism and provide clear explanation|history:Ask time, cause, cooling, and associated injury|history:Review inhalation exposure, tetanus, and medical risks|reasoning:Recognize major-burn and inhalation red flags|examination:Describe burn and neurovascular assessment|examination:Plan referral and investigations by severity"],
  ["anal-fissure-haemorrhoid", "Surgery", "Anal pain and bleeding", "Foundation", 7, "Colorectal outpatient clinic", "A 33-year-old reports sharp pain during bowel movements and a small amount of bright blood.", "Constipation preceded symptoms; no weight loss; no fever or abdominal pain.", "Explain consent/chaperone and inspect only with permission.", "Further investigation based on examination, age, and alarm features.", "Escalate heavy bleeding, systemic illness, or unexplained persistent symptoms.", "communication:Discuss a sensitive symptom respectfully|history:Characterize pain and bleeding with bowel movements|history:Ask about stool pattern, diet, medicines, and alarm features|reasoning:Identify features inconsistent with a benign cause|examination:Explain perianal inspection and consent|examination:Plan cause-appropriate review and investigations"],
  // Pediatrics: 10 proposed, in addition to 2 implemented.
  ["newborn-jaundice", "Pediatrics", "Newborn jaundice review", "Intermediate", 8, "Postnatal newborn clinic", "A 4-day-old infant appears more yellow and is feeding less than yesterday.", "Born at term; fewer wet nappies; no fever; caregiver is worried about sleepiness.", "Assess feeding, hydration, alertness, and jaundice extent using local protocol.", "Measure bilirubin and investigate cause according to age-specific pathway.", "Urgently escalate poor feeding, lethargy, rapidly rising jaundice, or illness.", "communication:Listen to caregiver concerns and explain the plan|history:Ask onset, feeding, output, and progression of jaundice|history:Review gestation, birth, blood-group risk, and family history|reasoning:Recognize neonatal illness and bilirubin red flags|examination:Describe newborn hydration and jaundice assessment|examination:Plan age-specific bilirubin testing and follow-up"],
  ["pediatric-asthma", "Pediatrics", "Childhood asthma review", "Intermediate", 8, "Pediatric respiratory clinic", "A 9-year-old has recurrent wheeze during exercise and at night.", "Uses reliever most days; missed school; spacer technique is uncertain.", "Assess work of breathing, growth, observations, and inhaler technique.", "Consider objective lung-function testing when age and clinical state permit.", "Escalate severe breathlessness, exhaustion, cyanosis, or poor response to reliever.", "communication:Speak directly to the child and caregiver|history:Characterize wheeze, night symptoms, and activity limits|history:Review triggers, inhalers, adherence, and prior admissions|reasoning:Assess control and acute danger signs|examination:Describe respiratory exam and inhaler-technique review|examination:Plan age-appropriate lung-function assessment"],
  ["pediatric-gastroenteritis", "Pediatrics", "Child with vomiting and diarrhea", "Foundation", 7, "Pediatric urgent-care unit", "A 3-year-old has had vomiting and watery diarrhea since yesterday.", "Taking small sips; fewer wet nappies; no blood in stool; alert between episodes.", "Assess hydration, perfusion, weight, abdominal signs, and observations.", "Use urine or blood tests only when severity or diagnosis warrants.", "Escalate shock, bilious vomiting, blood, severe pain, or reduced responsiveness.", "communication:Engage caregiver and child at an age-appropriate level|history:Clarify vomiting, stool, fluid intake, and urine output|history:Ask about fever, blood, sick contacts, and comorbidities|reasoning:Recognize dehydration and alternative-diagnosis red flags|examination:Describe hydration and abdominal examination|examination:Plan oral-fluid support and selective tests"],
  ["failure-to-thrive", "Pediatrics", "Poor weight gain review", "Intermediate", 8, "Community pediatric clinic", "A caregiver is concerned that an infant has not gained weight as expected.", "Feeds are frequent but tiring; recent weight records show crossing centiles downward.", "Plot growth, observe feeding when appropriate, and assess development and hydration.", "Target tests to history/exam; arrange serial growth and specialist review when needed.", "Escalate dehydration, safeguarding concerns, or significant developmental regression.", "communication:Ask about caregiver concerns without blame|history:Review feeding pattern, intake, vomiting, and growth trajectory|history:Ask development, family context, and barriers to feeding|reasoning:Identify medical and safeguarding warning signs|examination:Describe growth, hydration, and developmental assessment|examination:Plan tailored investigations and close follow-up"],
  ["vaccination-counselling", "Pediatrics", "Childhood immunization counselling", "Foundation", 7, "Primary-care immunization clinic", "A parent is unsure whether their child should receive scheduled vaccines.", "Child is well; parent read conflicting claims online and asks about side effects.", "Review the child's health and prior reactions; no physical examination is routinely needed if well.", "Check the current local immunization schedule and documented vaccine history.", "Identify true contraindications and arrange urgent care for a severe prior reaction.", "communication:Explore concerns and respond without judgment|history:Clarify prior doses, reactions, and current illness|history:Review relevant allergies and medical conditions|reasoning:Address misinformation and contraindication concerns accurately|examination:Explain when examination is or is not needed|examination:Plan schedule review and follow-up"],
  ["adolescent-mental-health", "Pediatrics", "Adolescent wellbeing review", "Intermediate", 8, "Adolescent health clinic", "A 15-year-old has become withdrawn and stopped attending school regularly.", "Reports sleep change and low mood; asks to speak privately; no disclosed self-harm yet.", "Assess general wellbeing and mental state in a private, safe setting.", "Use validated local screening and arrange appropriate assessment; no routine tests without indication.", "Ask directly about self-harm, suicide, abuse, and immediate safety; escalate imminent risk.", "communication:Explain confidentiality and its safety limits|history:Explore mood, sleep, school, relationships, and substance use|history:Ask sensitively about self-harm and support network|reasoning:Assess immediate risk and safeguarding needs|examination:Describe mental-state and safety assessment|examination:Plan collaborative support and follow-up"],
  ["pediatric-seizure", "Pediatrics", "Child after a first seizure", "Intermediate", 8, "Pediatric emergency follow-up", "A 7-year-old had a brief witnessed episode of shaking and is now back to baseline.", "Episode lasted about one minute; fever absent; no previous events; caregiver has a phone video.", "Assess recovery, development, neurological status, and injury.", "Choose glucose, ECG, EEG, or imaging only according to clinical assessment and local pathway.", "Escalate ongoing seizure, prolonged recovery, focal deficit, injury, or meningism.", "communication:Reassure while acknowledging caregiver fear|history:Reconstruct event, duration, movements, and recovery|history:Ask fever, development, family history, and medicines|reasoning:Identify urgent seizure and alternate-cause red flags|examination:Describe neurological and injury assessment|examination:Plan selective investigations and safety advice"],
  ["pediatric-growth-review", "Pediatrics", "Short stature and growth review", "Foundation", 7, "Community pediatric clinic", "A 10-year-old is referred because height is below the expected centile.", "Growth has tracked consistently; parent had late puberty; school performance is unchanged.", "Plot height and weight and assess proportions and pubertal stage with consent.", "Review growth velocity and consider targeted endocrine tests if indicated.", "Escalate growth faltering with systemic symptoms or developmental regression.", "communication:Involve the child and caregiver in an age-appropriate way|history:Review growth pattern, birth, nutrition, and chronic symptoms|history:Ask family heights, puberty timing, and development|reasoning:Distinguish stable familial pattern from concerning growth faltering|examination:Describe growth-chart and focused examination|examination:Plan monitoring and targeted tests"],
  ["pediatric-murmur", "Pediatrics", "Child with a heart murmur", "Intermediate", 8, "Pediatric cardiology clinic", "A 6-year-old is referred after a murmur was heard at a routine check.", "Runs without symptoms; no syncope; family history includes congenital heart disease.", "Assess growth, pulses, oxygenation if indicated, and focused cardiovascular signs.", "ECG or echocardiography according to murmur features and specialist pathway.", "Escalate cyanosis, exertional syncope, heart-failure signs, or abnormal pulses.", "communication:Explain uncertainty and invite parent questions|history:Ask exercise tolerance, breathlessness, and fainting|history:Review growth, birth history, and family cardiac disease|reasoning:Identify symptomatic or concerning murmur features|examination:Describe pulse and cardiovascular examination|examination:Plan referral and targeted cardiac tests"],
  ["neonatal-infection", "Pediatrics", "Unwell newborn assessment", "Advanced", 8, "Neonatal emergency assessment", "A 12-day-old infant is feeding poorly and feels unusually sleepy.", "Fewer feeds and wet nappies; temperature may be low; caregiver noticed reduced responsiveness.", "Assess airway, breathing, circulation, temperature, perfusion, and glucose promptly.", "Urgent cultures and blood/urine testing under the neonatal sepsis pathway.", "Treat as time-critical illness and escalate immediately to neonatal/pediatric team.", "communication:Explain urgency clearly to the caregiver|history:Clarify feeding, temperature, urine, and behavioral change|history:Review birth, maternal infection risk, and prior treatment|reasoning:Recognize neonatal sepsis and instability|examination:Describe immediate ABC and perfusion assessment|examination:Plan urgent sepsis investigations and escalation"],
  // Obstetrics and gynecology: 10 proposed, in addition to 2 preserved/implemented.
  ["antenatal-hypertension", "Obstetrics and gynecology", "Raised blood pressure in pregnancy", "Advanced", 8, "Maternity assessment unit", "A patient at 31 weeks has a raised blood-pressure reading and a new headache.", "No prior hypertension; reports flashing lights and swelling; fetal movements seem usual.", "Repeat observations and assess neurological symptoms, oedema, and fetal wellbeing.", "Urine protein and maternal/fetal assessment according to local pre-eclampsia pathway.", "Escalate severe headache, visual symptoms, epigastric pain, or reduced fetal movement.", "communication:Explain the need for prompt maternity assessment|history:Clarify gestation, headache, vision, and pain|history:Review prior pregnancy hypertension and fetal movements|reasoning:Recognize pre-eclampsia warning signs|examination:Describe maternal observations and focused examination|examination:Plan urine and maternity assessment per local guidance"],
  ["normal-labour-review", "Obstetrics and gynecology", "Labour triage assessment", "Intermediate", 8, "Maternity triage", "A term patient reports regular contractions and wonders whether labour has started.", "Contractions are increasing; waters intact; fetal movements normal; no bleeding.", "Assess maternal observations and fetal wellbeing; explain vaginal examination and consent.", "Fetal monitoring and other tests according to symptoms and local pathway.", "Escalate bleeding, reduced fetal movement, fever, severe pain, or maternal instability.", "communication:Support the patient's preferences and obtain consent|history:Ask contraction pattern, fluid loss, and bleeding|history:Review gestation, fetal movements, and birth plan|reasoning:Identify maternal and fetal warning signs|examination:Explain maternal and fetal assessment|examination:Plan monitoring and review with maternity team"],
  ["postpartum-contraception", "Obstetrics and gynecology", "Postpartum contraception discussion", "Foundation", 7, "Postnatal follow-up clinic", "A patient six weeks after birth asks about contraception while breastfeeding.", "No current method; wants to avoid pregnancy for several years; no thromboembolism history.", "No routine physical examination is needed unless symptoms or method choice require it.", "Review pregnancy status and eligibility criteria using current local contraceptive guidance.", "Assess postpartum red flags and contraindications before advising a method.", "communication:Explore preferences and support shared decision-making|history:Ask breastfeeding, pregnancy plans, and prior method experience|history:Review medical risks and postpartum complications|reasoning:Identify contraindications and urgent postpartum symptoms|examination:Explain when examination is needed for a chosen method|examination:Plan an informed method choice and follow-up"],
  ["abnormal-uterine-bleeding", "Obstetrics and gynecology", "Abnormal uterine bleeding", "Intermediate", 8, "Gynecology outpatient clinic", "A 42-year-old reports increasingly heavy and irregular menstrual bleeding.", "Bleeding lasts over a week; fatigue; pregnancy is possible; no acute collapse.", "Assess observations, pallor, and explain pelvic examination with consent/chaperone.", "Pregnancy test, blood count, and ultrasound or sampling guided by age and local pathway.", "Escalate haemodynamic symptoms, pregnancy-related pain, or very heavy ongoing bleeding.", "communication:Discuss sensitive symptoms and consent|history:Characterize bleeding, cycle, and impact|history:Review pregnancy possibility, medicines, and cancer risks|reasoning:Identify anaemia and urgent bleeding red flags|examination:Explain abdominal and pelvic examination options|examination:Plan appropriate blood tests and imaging"],
  ["pelvic-inflammatory-disease", "Obstetrics and gynecology", "Pelvic pain and possible PID", "Intermediate", 8, "Sexual-health clinic", "A 24-year-old has lower abdominal pain, fever, and new vaginal discharge.", "Pain began four days ago; new partner; pregnancy test not yet done.", "Assess observations and explain abdominal/pelvic examination with consent and chaperone.", "Pregnancy testing, STI tests, and other investigations based on severity.", "Escalate pregnancy, severe illness, peritonism, or possible tubo-ovarian abscess.", "communication:Provide privacy and nonjudgmental consent|history:Characterize pelvic pain, discharge, and fever|history:Ask sexual and pregnancy history sensitively|reasoning:Recognize ectopic pregnancy and severe infection red flags|examination:Explain focused abdominal and pelvic examination|examination:Plan pregnancy and infection testing"],
  ["cervical-screening-counselling", "Obstetrics and gynecology", "Cervical screening discussion", "Foundation", 7, "Primary-care women's health clinic", "A 30-year-old is due cervical screening but feels anxious about the procedure.", "No symptoms; prior screening was painful; asks whether screening is a diagnostic cancer test.", "Explain the speculum examination and allow the patient to stop at any time.", "Use the current local screening interval and pathway; investigate symptoms separately.", "Do not use screening as a substitute for assessment of postcoital bleeding or persistent symptoms.", "communication:Explore anxiety and preserve patient control|history:Clarify prior screening and current symptoms|history:Review eligibility and relevant history|reasoning:Distinguish screening from diagnostic investigation|examination:Explain speculum examination and consent|examination:Plan screening or symptom-led referral"],
  ["menopause-counselling", "Obstetrics and gynecology", "Menopause symptom consultation", "Foundation", 7, "Primary-care women's health clinic", "A 51-year-old reports hot flushes, sleep disruption, and asks about treatment options.", "Periods have become irregular; no unexplained bleeding; family history informs her concerns.", "Examination is guided by symptoms, risk factors, and chosen treatment discussion.", "Consider tests only when diagnosis is uncertain or symptoms suggest another cause.", "Urgently assess postmenopausal bleeding and major thrombotic or cardiovascular symptoms.", "communication:Explore goals and treatment preferences|history:Ask menstrual pattern and symptom impact|history:Review medical risks, medicines, and unexplained bleeding|reasoning:Identify symptoms needing investigation|examination:Explain any examination relevant to the plan|examination:Discuss options and follow-up using local guidance"],
  ["postpartum-mood-review", "Obstetrics and gynecology", "Postpartum low mood review", "Intermediate", 8, "Postnatal mental-health clinic", "A patient eight weeks after birth feels persistently low and disconnected.", "Sleep is poor; support is limited; no self-harm disclosed; bonding feels difficult.", "Assess mental state, function, support, and parent/infant safety.", "Use locally validated assessment; tests only if history suggests physical contributors.", "Ask directly about suicide, psychosis, and immediate safety; escalate risk promptly.", "communication:Listen without blame and explain confidentiality|history:Explore mood, anxiety, sleep, and bonding|history:Ask about support, self-harm, and safety|reasoning:Recognize postpartum psychosis and suicide red flags|examination:Describe mental-state and parent/infant safety review|examination:Plan support, referral, and close follow-up"],
  ["contraception-counselling", "Obstetrics and gynecology", "Contraception options consultation", "Foundation", 7, "Primary-care contraception clinic", "A 19-year-old requests contraception and wants to compare methods.", "Prefers a long-acting method; migraines with aura; asks about STI protection.", "Examination depends on chosen method and symptoms; explain before any procedure.", "Pregnancy testing and method-specific assessment according to current guidance.", "Consider coercion, safeguarding, pregnancy risk, and contraindications confidentially.", "communication:Provide confidential, nonjudgmental choice|history:Clarify priorities, pregnancy risk, and STI concerns|history:Review migraine, medicines, and relevant medical history|reasoning:Identify method contraindications and safeguarding needs|examination:Explain method-specific examination requirements|examination:Plan informed choice and follow-up"],
  ["endometriosis-assessment", "Obstetrics and gynecology", "Chronic pelvic pain review", "Intermediate", 8, "Gynecology clinic", "A 29-year-old has cyclical pelvic pain that affects work and intimacy.", "Pain worsens around periods; deep dyspareunia; prior treatment offered limited relief.", "Explain abdominal/pelvic examination options with consent and chaperone.", "Pregnancy test and ultrasound; further evaluation guided by symptoms and local pathway.", "Escalate acute severe pain, pregnancy possibility, fever, or heavy bleeding.", "communication:Ask about impact and patient goals sensitively|history:Characterize cyclical pain and associated symptoms|history:Review fertility goals, sexual symptoms, and prior treatment|reasoning:Identify acute alternative diagnoses and red flags|examination:Explain consented pelvic examination|examination:Plan imaging, referral, and symptom follow-up"],
  // Emergency medicine and resuscitation: 9 proposed, in addition to 1 implemented.
  ["sepsis-assessment", "Emergency medicine and resuscitation", "Adult sepsis assessment", "Advanced", 8, "Emergency department", "A 72-year-old with a urinary infection is now confused, febrile, and weak.", "Reduced intake and urine; rigors; family reports new confusion.", "Perform immediate ABC assessment, observations, perfusion, and source examination.", "Cultures, blood tests, lactate, urine tests, and imaging guided by local sepsis pathway.", "Escalate suspected sepsis with organ dysfunction immediately; do not delay care for history completion.", "communication:Explain urgent assessment to patient and family|history:Clarify infection symptoms, onset, and intake|history:Review comorbidities, medicines, and recent procedures|reasoning:Recognize organ dysfunction and shock|examination:Describe ABC, observations, perfusion, and source search|examination:Plan immediate pathway-based investigations and escalation"],
  ["major-trauma-primary-survey", "Emergency medicine and resuscitation", "Major trauma primary survey", "Advanced", 8, "Emergency resuscitation bay", "A 35-year-old arrives after a high-speed collision with chest and abdominal pain.", "Extrication was prolonged; possible loss of consciousness; mechanism is high risk.", "Use structured ABCDE with cervical-spine precautions and team roles.", "Bedside imaging and trauma CT according to stability and local protocol.", "Call trauma team; treat immediate threats before detailed history or imaging.", "communication:Use closed-loop team communication|history:Obtain mechanism and key prehospital facts when safe|history:Check allergies, medicines, and anticoagulation|reasoning:Prioritize life-threatening injuries|examination:Perform structured primary survey|examination:Plan imaging and secondary survey by stability"],
  ["hypoglycaemia-emergency", "Emergency medicine and resuscitation", "Acute hypoglycaemia", "Intermediate", 7, "Emergency department", "A person with diabetes is sweaty, confused, and unable to explain what happened.", "Uses insulin; missed a meal; no clear witness account; glucose is low on arrival.", "Assess ABC, consciousness, glucose, and injury risk.", "Repeat glucose and investigate cause after immediate stabilization.", "Treat according to local emergency protocol; do not give oral intake if unsafe to swallow.", "communication:Reassure and involve a support person|history:Clarify diabetes treatment, meals, and episode|history:Review recurrence, alcohol, illness, and medication changes|reasoning:Recognize impaired consciousness and aspiration risk|examination:Describe ABC and glucose reassessment|examination:Plan cause review and recurrence prevention"],
  ["poisoning-overdose", "Emergency medicine and resuscitation", "Possible overdose assessment", "Advanced", 8, "Emergency department", "A 23-year-old is drowsy after taking an unknown number of tablets.", "Timing is uncertain; a friend found packaging; intent is not yet discussed.", "Assess ABC, observations, consciousness, and toxidrome clues.", "ECG, glucose, and targeted toxicology tests guided by likely agent and local protocol.", "Protect airway and safety; contact poison service/toxicology and mental-health support as indicated.", "communication:Use calm nonjudgmental language|history:Clarify substance, amount, timing, and co-ingestants|history:Ask intent and immediate self-harm risk when safe|reasoning:Identify airway, cardiac, and self-harm red flags|examination:Describe ABC and focused toxidrome assessment|examination:Plan ECG and agent-directed investigations"],
  ["status-epilepticus", "Emergency medicine and resuscitation", "Prolonged seizure emergency", "Advanced", 8, "Emergency resuscitation area", "A 29-year-old has ongoing generalized convulsions witnessed by a partner.", "Seizure has lasted several minutes; epilepsy history uncertain; no recovery between episodes.", "Assess ABC, injury, glucose, and timing while protecting the patient.", "Investigate cause after stabilization using local seizure pathway.", "Call for emergency help and follow current local status-seizure protocol immediately.", "communication:Coordinate the team and update family|history:Obtain seizure duration and prior events from witness|history:Check medicines, pregnancy possibility, illness, and substances|reasoning:Recognize ongoing seizure and reversible causes|examination:Describe immediate ABC and glucose assessment|examination:Plan cause-directed investigations after stabilization"],
  ["acute-heart-failure", "Emergency medicine and resuscitation", "Acute breathlessness with fluid overload", "Advanced", 8, "Emergency department", "A 78-year-old is severely breathless with bilateral leg swelling and difficulty lying flat.", "Symptoms worsened overnight; known heart failure; missed recent medicines.", "Assess ABC, oxygenation, observations, perfusion, and lung findings.", "ECG, chest imaging, blood tests, and bedside assessment according to pathway.", "Escalate hypoxia, shock, chest pain, or rapidly worsening respiratory distress.", "communication:Explain urgent assessment and obtain focused consent|history:Clarify breathlessness, orthopnoea, and onset|history:Review heart disease, medicines, salt/fluid change, and infection|reasoning:Identify pulmonary oedema and shock|examination:Describe respiratory and volume-status assessment|examination:Plan immediate tests and escalation"],
  ["acute-agitation", "Emergency medicine and resuscitation", "Acute agitation safety assessment", "Advanced", 8, "Emergency department", "A 33-year-old is highly agitated, shouting, and refusing assessment.", "Bystanders report unusual behavior; stimulant use possible; no known history available.", "Use de-escalation, safe distance, observations, and medical-cause assessment.", "Glucose, ECG, and targeted investigations according to clinical state.", "Protect patient and staff; summon help and follow local restraint/sedation policy only if necessary.", "communication:Use calm verbal de-escalation|history:Gather onset, substances, illness, and collateral safely|history:Ask about medication, mental-health history, and risk|reasoning:Identify delirium, intoxication, and immediate danger|examination:Describe safe observations and medical assessment|examination:Plan targeted tests and specialist support"],
  ["acute-asthma-emergency", "Emergency medicine and resuscitation", "Severe acute asthma", "Advanced", 8, "Emergency department resuscitation area", "A 19-year-old with asthma arrives very breathless and can speak only a few words.", "Reliever inhaler gave little relief; prior intensive-care admission; no fever.", "Assess ABC, work of breathing, oxygenation, speech, and peak flow if safe.", "Use serial clinical assessment; tests must not delay urgent treatment.", "Escalate immediately for exhaustion, silent chest, cyanosis, or deteriorating consciousness.", "communication:Call for help and explain urgent actions|history:Clarify onset, trigger, inhaler use, and response|history:Ask prior severe attacks and current medicines|reasoning:Recognize life-threatening asthma features|examination:Describe immediate respiratory assessment|examination:Plan monitoring and selective investigations without delay"],
  ["heat-illness", "Emergency medicine and resuscitation", "Heat illness assessment", "Intermediate", 7, "Emergency department", "A 27-year-old runner collapses after exercising in hot weather.", "Confused and hot; drank little; no known chronic illness.", "Assess ABC, temperature, mental state, hydration, and exertional injury.", "Glucose, renal/electrolyte tests, and ECG based on severity.", "Treat suspected heat stroke as an emergency and cool/escalate per local protocol.", "communication:Explain immediate assessment to companions|history:Clarify heat exposure, exertion, fluids, and onset|history:Review medicines, illness, and prior episodes|reasoning:Identify heat stroke and organ-injury red flags|examination:Describe temperature and neurological assessment|examination:Plan urgent monitoring and tests"],
  // Community medicine / PSM: 8 proposed.
  ["smoking-cessation", "Community medicine / PSM", "Smoking cessation consultation", "Foundation", 7, "Community primary-care clinic", "A 45-year-old smoker is considering quitting after a family member became ill.", "Smokes ten cigarettes daily; prior quit attempt lasted two weeks; prefers gradual support.", "No examination is routinely needed unless symptoms or comorbidity indicate.", "Assess dependence and offer evidence-based support available locally.", "Assess chest symptoms and provide urgent assessment if red flags are present.", "communication:Ask permission to discuss smoking without judgment|history:Explore smoking pattern and motivation|history:Review prior attempts, triggers, and household exposure|reasoning:Identify respiratory red flags and dependence needs|examination:Explain when examination is appropriate|examination:Agree support and follow-up"],
  ["adult-immunization-review", "Community medicine / PSM", "Adult vaccination review", "Foundation", 7, "Community health clinic", "A 67-year-old asks which vaccines are due before visiting family abroad.", "Has diabetes; unsure of previous vaccines; no severe vaccine reaction known.", "Review health status and contraindications; physical examination is not routine.", "Check records and current national/local vaccine schedule.", "Identify severe allergy history and time-sensitive travel risks.", "communication:Explore travel and vaccine concerns|history:Clarify destination, dates, and prior doses|history:Review medical conditions, medicines, and allergies|reasoning:Identify contraindications and travel-health risks|examination:Explain why examination is usually not required|examination:Plan record check and locally recommended vaccines"],
  ["tb-contact-assessment", "Community medicine / PSM", "Tuberculosis contact assessment", "Intermediate", 8, "Community TB clinic", "A household contact of a person with pulmonary TB asks whether they need testing.", "No cough or weight loss; shared a small home; immunosuppression status needs review.", "Assess symptoms, weight, and signs of active disease using infection-control precautions.", "Use local contact-screening pathway for chest imaging and infection testing.", "Isolate and urgently assess possible infectious active TB according to local rules.", "communication:Explain confidentiality and contact tracing|history:Clarify exposure duration and symptoms|history:Review immunity, prior TB, and household contacts|reasoning:Distinguish latent infection from possible active disease|examination:Describe symptom and focused clinical assessment|examination:Plan screening under local TB protocol"],
  ["hypertension-screening", "Community medicine / PSM", "Community blood-pressure screening", "Foundation", 6, "Community screening event", "A 54-year-old has an elevated blood-pressure reading at a community screening table.", "Feels well; first elevated reading; drank coffee shortly before measurement.", "Repeat measurement with correct cuff and rest; no full examination at screening.", "Arrange confirmatory home or ambulatory readings per local pathway.", "Identify acute neurological or cardiac symptoms requiring immediate escalation.", "communication:Explain screening is not a diagnosis|history:Ask symptoms and context of reading|history:Review known hypertension and current medicines|reasoning:Identify emergency symptoms|examination:Repeat blood pressure correctly|examination:Arrange confirmatory measurement and follow-up"],
  ["maternal-nutrition-counselling", "Community medicine / PSM", "Maternal nutrition counselling", "Foundation", 7, "Community antenatal outreach", "A pregnant person asks about food safety and nutrition on a limited budget.", "Early pregnancy; nausea affects intake; follows a vegetarian diet.", "Assess weight trend and nutritional status respectfully.", "Use antenatal screening and tests only according to local guidance.", "Identify severe vomiting, dehydration, food insecurity, or safeguarding needs.", "communication:Use culturally respectful and nonjudgmental language|history:Ask diet pattern, nausea, and food access|history:Review supplements, allergies, and pregnancy context|reasoning:Identify dehydration and nutrition-risk concerns|examination:Explain weight and nutrition review|examination:Plan tailored advice and referral"],
  ["outbreak-investigation", "Community medicine / PSM", "Community gastroenteritis cluster", "Intermediate", 8, "Public-health response team", "Several residents at a care home develop vomiting and diarrhea over one day.", "Cases share a dining area; onset times vary; one resident is severely dehydrated.", "Assess severity in affected individuals and use infection-control precautions.", "Coordinate stool sampling and exposure mapping with public-health guidance.", "Isolate suspected infectious cases and escalate severe illness promptly.", "communication:Coordinate clear staff and resident communication|history:Build case definition and timeline|history:Map shared food, water, contacts, and vulnerable residents|reasoning:Identify source and severe-case risks|examination:Assess affected residents for dehydration|examination:Plan sampling and control measures with public health"],
  ["school-health-asthma", "Community medicine / PSM", "School asthma action planning", "Foundation", 7, "School health service", "A school nurse asks how to support a pupil with asthma during sports.", "Pupil has a prescribed reliever; staff are unsure about storage and emergency contacts.", "No examination unless the pupil is symptomatic; review inhaler access and technique.", "Review the clinician-provided asthma plan and current medication list.", "Ensure staff know emergency escalation and do not restrict activity without reason.", "communication:Include pupil, caregiver, and school staff|history:Clarify symptoms, triggers, and activity needs|history:Review medicines, plan, and emergency contacts|reasoning:Identify poor control and urgent symptoms|examination:Explain when assessment is needed|examination:Agree an accessible school action plan"],
  ["occupational-respiratory-health", "Community medicine / PSM", "Work-related respiratory symptoms", "Intermediate", 8, "Occupational-health clinic", "A 39-year-old bakery worker has recurring wheeze during shifts that improves on days off.", "Symptoms began after a new job; flour exposure; no prior asthma diagnosis.", "Assess respiratory status and document exposure timing.", "Consider spirometry and serial peak-flow at/away from work using local occupational pathway.", "Escalate severe respiratory symptoms and consider workplace exposure control.", "communication:Explore workplace impact and confidentiality|history:Link symptoms to tasks, shifts, and time away|history:Review PPE, smoking, allergies, and prior disease|reasoning:Identify severe asthma and workplace hazard concerns|examination:Describe respiratory assessment|examination:Plan objective testing and occupational referral"],
  // Orthopedics and traumatology: 6 proposed.
  ["knee-injury", "Orthopedics and traumatology", "Acute knee injury", "Intermediate", 8, "Urgent musculoskeletal clinic", "A 24-year-old twisted a knee during football and heard a pop.", "Rapid swelling; difficulty bearing weight; no previous injury.", "Assess gait, swelling, range, neurovascular status, and ligament stability when safe.", "Use decision rules for radiography and consider imaging/referral by findings.", "Escalate open injury, neurovascular compromise, or suspected fracture.", "communication:Explain examination and pain-limited movement|history:Clarify mechanism, swelling, and weight-bearing|history:Ask previous injury, function, and analgesia|reasoning:Identify fracture and neurovascular red flags|examination:Describe knee and distal neurovascular exam|examination:Plan radiography or specialist review"],
  ["ankle-fracture", "Orthopedics and traumatology", "Ankle injury assessment", "Foundation", 7, "Emergency musculoskeletal clinic", "A 31-year-old rolled an ankle stepping off a curb and cannot walk comfortably.", "Immediate swelling; pain over the lateral malleolus; no numbness.", "Assess skin, tenderness, range, weight-bearing, and distal circulation/sensation.", "Apply local imaging decision rule and obtain radiographs if indicated.", "Escalate deformity, open injury, or neurovascular deficit.", "communication:Clarify pain and functional goals|history:Ask mechanism, weight-bearing, and timing|history:Review previous injury and numbness|reasoning:Identify fracture and limb-threat signs|examination:Describe ankle and neurovascular assessment|examination:Plan imaging using local decision rule"],
  ["low-back-pain-red-flags", "Orthopedics and traumatology", "Low-back pain with red-flag screen", "Intermediate", 8, "Primary-care musculoskeletal clinic", "A 58-year-old reports new low-back pain after lifting at work.", "Pain radiates to one leg; no bladder change reported; history of cancer needs checking.", "Assess gait, lower-limb power/sensation, and spinal findings with consent.", "Imaging is guided by red flags and neurological findings, not routine uncomplicated pain.", "Urgently escalate saddle numbness, bladder/bowel dysfunction, progressive weakness, or cancer/infection concern.", "communication:Validate pain and explain the focused screen|history:Characterize pain, radiation, and function|history:Ask trauma, cancer, infection, steroid, and bladder/bowel history|reasoning:Identify cauda-equina and serious pathology red flags|examination:Describe focused neurological examination|examination:Plan urgent imaging only when indicated"],
  ["shoulder-dislocation", "Orthopedics and traumatology", "Shoulder injury assessment", "Intermediate", 8, "Emergency orthopedics clinic", "A 20-year-old fell onto an outstretched arm and cannot move the shoulder.", "Visible change in contour; severe pain; fingers feel normal.", "Assess deformity, skin, distal pulses, sensation, and safe range.", "Obtain appropriate radiographs before and after reduction per local protocol.", "Escalate neurovascular compromise, open injury, or associated fracture.", "communication:Explain pain-sensitive examination and consent|history:Clarify mechanism, prior dislocation, and symptoms|history:Ask numbness, weakness, and dominant arm|reasoning:Identify fracture and neurovascular risk|examination:Describe shoulder and distal neurovascular exam|examination:Plan radiographs and specialist management"],
  ["older-adult-hip-fracture", "Orthopedics and traumatology", "Possible hip fracture in an older adult", "Advanced", 8, "Emergency department", "An 82-year-old fell at home and cannot stand because of hip pain.", "Leg appears shortened; takes anticoagulant; unsure whether head was struck.", "Assess ABC, pain, limb position, distal perfusion, and possible head injury.", "Hip/pelvis imaging and anticoagulation-related tests per local pathway.", "Provide timely analgesia and escalate associated head injury or instability.", "communication:Address pain and involve support person|history:Clarify fall, mobility, and inability to weight bear|history:Review anticoagulants, head strike, and baseline function|reasoning:Identify fracture and head-injury red flags|examination:Describe focused limb and neurovascular assessment|examination:Plan imaging and frailty-aware care"],
  ["sciatica-assessment", "Orthopedics and traumatology", "Radicular leg pain", "Foundation", 7, "Primary-care musculoskeletal clinic", "A 42-year-old reports shooting pain from the lower back down the back of one leg.", "Pain worsens with coughing; no fever; no saddle symptoms; sleep is affected.", "Assess gait, lower-limb power/reflexes/sensation, and functional impact.", "Avoid routine early imaging without red flags; investigate if findings change management.", "Escalate cauda-equina symptoms, progressive deficit, fever, trauma, or malignancy risk.", "communication:Discuss function and realistic concerns|history:Characterize back and leg pain|history:Screen bladder, bowel, saddle, fever, trauma, and cancer risks|reasoning:Identify urgent spinal red flags|examination:Describe focused neurological exam|examination:Plan conservative review and safety-netting"],
  // Psychiatry: 5 proposed.
  ["depression-risk-assessment", "Psychiatry", "Depression and safety review", "Intermediate", 8, "Community mental-health clinic", "A 35-year-old reports persistent low mood, loss of interest, and difficulty functioning.", "Symptoms for six weeks; poor sleep; asks for help; suicide risk not yet assessed.", "Conduct mental-state and direct safety assessment in a private setting.", "Physical tests only if history suggests a medical contributor.", "Ask directly about suicidal thoughts, plans, means, and immediate safety; escalate imminent risk.", "communication:Listen empathically and explain confidentiality limits|history:Explore mood, interest, sleep, appetite, and function|history:Ask about self-harm, suicide, supports, and past episodes|reasoning:Assess immediate risk and protective factors|examination:Describe mental-state examination|examination:Plan collaborative safety and follow-up"],
  ["generalized-anxiety-review", "Psychiatry", "Anxiety and panic review", "Foundation", 7, "Primary-care mental-health clinic", "A 27-year-old has frequent worry and occasional episodes of racing heart and fear.", "Worry spans work and family; avoids public transport; no exertional chest pain.", "Assess mental state and relevant physical symptoms; observations if indicated.", "Investigations are guided by physical symptoms and differential diagnosis.", "Escalate suicide risk, severe functional decline, or symptoms suggesting acute medical illness.", "communication:Normalize discussion and ask permission|history:Explore worry, panic symptoms, triggers, and duration|history:Review sleep, substances, function, and safety|reasoning:Distinguish anxiety from medical emergencies and risk|examination:Describe focused mental and physical assessment|examination:Plan support and review"],
  ["mania-assessment", "Psychiatry", "Possible manic episode", "Advanced", 8, "Urgent mental-health clinic", "A 30-year-old has slept very little for a week and is spending unusually large sums.", "Feels unusually energetic; speech is rapid; family reports risky behavior.", "Assess mental state, capacity, immediate risk, hydration, and physical causes.", "Use targeted investigations for medical or substance contributors.", "Escalate dangerous behavior, psychosis, inability to care for self, or suicide risk.", "communication:Use calm respectful language and involve consented support|history:Clarify sleep, mood, energy, and duration|history:Ask spending, risk, substances, medicines, and prior episodes|reasoning:Assess safety, psychosis, and capacity concerns|examination:Describe mental-state and physical assessment|examination:Plan urgent specialist review and targeted tests"],
  ["first-episode-psychosis", "Psychiatry", "First episode of psychosis", "Advanced", 8, "Early-intervention mental-health service", "A 21-year-old believes neighbors are sending coded messages and has stopped attending college.", "Hearing a voice at night; recent sleep loss; cannabis use; no prior assessment.", "Assess mental state, physical health, cognition, and immediate safety.", "Exclude medical/substance contributors with locally appropriate tests.", "Escalate command hallucinations, self-neglect, violence risk, or suicidal intent.", "communication:Build trust without affirming delusions|history:Explore experiences, onset, distress, and function|history:Review substances, medicines, sleep, and support|reasoning:Assess risk, capacity, and medical causes|examination:Describe mental-state and physical assessment|examination:Plan urgent specialist assessment"],
  ["alcohol-use-review", "Psychiatry", "Alcohol use and readiness to change", "Foundation", 7, "Community addiction clinic", "A 50-year-old is worried about drinking most evenings and has missed work.", "Drinks more than intended; morning tremor after stopping; no prior withdrawal seizure.", "Assess observations and signs of intoxication, withdrawal, and physical harm.", "Use validated screening and liver tests based on assessment and local pathway.", "Do not advise abrupt unsupervised cessation when dependence/withdrawal risk is possible.", "communication:Use nonjudgmental language and ask permission|history:Quantify alcohol pattern and consequences|history:Ask withdrawal symptoms, seizures, medicines, and support|reasoning:Identify severe withdrawal and safeguarding risk|examination:Describe observations and focused physical review|examination:Plan safe referral and follow-up"],
  // Ophthalmology: 3 proposed.
  ["acute-red-eye", "Ophthalmology", "Acute painful red eye", "Intermediate", 8, "Urgent eye clinic", "A 46-year-old has a painful red eye with blurred vision and light sensitivity.", "Symptoms began today; wears contact lenses; no trauma reported.", "Assess visual acuity, pupils, eye movement, and eye appearance without pressure if injury suspected.", "Use fluorescein or intraocular pressure assessment only when appropriate and trained.", "Urgently refer painful red eye with visual loss, contact-lens risk, trauma, or photophobia.", "communication:Explain eye assessment and obtain consent|history:Clarify onset, pain, vision, and photophobia|history:Ask contact lenses, trauma, discharge, and headache|reasoning:Identify sight-threatening red flags|examination:Describe visual acuity and focused eye exam|examination:Plan urgent ophthalmology review"],
  ["sudden-vision-loss", "Ophthalmology", "Sudden visual loss", "Advanced", 8, "Emergency eye service", "A 68-year-old suddenly lost vision in one eye while reading.", "Painless loss; curtain-like shadow; vascular risks; no eye trauma.", "Assess visual acuity, pupils, fields, and neurological status.", "Urgent ophthalmic assessment and imaging/testing directed by suspected cause.", "Treat sudden vision loss as time-critical; escalate possible stroke or retinal emergency.", "communication:Explain urgency and maintain patient safety|history:Clarify onset, eye, pattern, and associated symptoms|history:Review vascular risks, headache, and neurological symptoms|reasoning:Identify retinal and stroke red flags|examination:Describe acuity, pupils, and fields|examination:Arrange urgent ophthalmic/neurological pathway"],
  ["diabetic-retinopathy-review", "Ophthalmology", "Diabetic eye screening discussion", "Foundation", 7, "Diabetic eye-screening service", "A 56-year-old with diabetes missed retinal screening and asks whether vision checks are necessary.", "Vision seems unchanged; last screening was two years ago; HbA1c has been elevated.", "Review visual symptoms and screening history; examination follows screening protocol.", "Arrange retinal screening and eye examination according to local program.", "Urgently assess new floaters, curtain, sudden vision loss, or painful eye.", "communication:Explain screening before symptoms appear|history:Ask vision changes and prior screening|history:Review diabetes duration, control, and barriers|reasoning:Recognize acute visual red flags|examination:Describe screening examination|examination:Plan timely retinal screening and follow-up"],
  // ENT: 3 proposed.
  ["sore-throat-assessment", "ENT", "Sore throat and swallowing difficulty", "Foundation", 7, "Primary-care urgent clinic", "A 37-year-old has a severe sore throat and pain when swallowing for two days.", "Fever and tender neck; can swallow fluids; no drooling or voice change.", "Assess airway, hydration, oral cavity, and neck nodes.", "Use tests only when indicated by clinical criteria and local guidance.", "Escalate airway compromise, drooling, trismus, stridor, or inability to swallow.", "communication:Explain throat assessment and consent|history:Ask onset, fever, swallowing, and voice change|history:Review exposure, medicines, and immune status|reasoning:Identify deep-neck and airway red flags|examination:Describe oral and neck examination|examination:Plan selective tests and safety-netting"],
  ["acute-otitis-media", "ENT", "Child with ear pain", "Foundation", 7, "Primary-care clinic", "A caregiver brings a 4-year-old with ear pain and fever since last night.", "Pain followed a cold; no discharge; child is drinking and alert.", "Assess temperature, general condition, and perform otoscopy if trained and consented.", "No routine investigations for uncomplicated presentation.", "Escalate mastoid swelling, severe systemic illness, facial weakness, or young infant.", "communication:Engage caregiver and child calmly|history:Characterize ear pain, fever, and duration|history:Ask discharge, hearing change, prior episodes, and medicines|reasoning:Identify complications and high-risk age|examination:Describe otoscopy and general assessment|examination:Plan symptom care and review"],
  ["hearing-loss-assessment", "ENT", "Gradual hearing loss", "Foundation", 7, "Audiology/ENT clinic", "A 72-year-old reports gradual hearing difficulty, especially in noisy rooms.", "No sudden onset; no vertigo; uses cotton buds; family notices television volume.", "Inspect ears and perform basic hearing assessment when trained.", "Audiometry and further tests based on conductive/sensorineural pattern.", "Urgently assess sudden hearing loss, facial weakness, or neurological symptoms.", "communication:Face the patient and check understanding|history:Clarify onset, laterality, tinnitus, and vertigo|history:Ask noise exposure, infection, and medicine risks|reasoning:Recognize sudden or neurological red flags|examination:Describe ear and hearing assessment|examination:Plan audiology and ENT referral"],
  // Neurology: 3 proposed.
  ["first-seizure-adult", "Neurology", "First seizure in an adult", "Intermediate", 8, "Neurology outpatient clinic", "A 26-year-old had a first witnessed convulsive episode and is now fully recovered.", "Witness reports stiffening and rhythmic jerks; sleep-deprived; no fever or head injury.", "Assess neurological status, injury, and recovery; obtain witness history.", "ECG, glucose, EEG, or imaging according to clinical findings and local pathway.", "Escalate ongoing seizure, focal deficit, persistent confusion, or serious injury.", "communication:Address driving and safety concerns sensitively|history:Reconstruct event and recovery from witness|history:Review sleep, substances, medicines, and family history|reasoning:Identify urgent alternative causes and recurrence risks|examination:Describe neurological and injury assessment|examination:Plan appropriate investigations and safety advice"],
  ["parkinsons-review", "Neurology", "Parkinsonism review", "Intermediate", 8, "Movement-disorders clinic", "A 69-year-old reports slower walking, smaller handwriting, and occasional tremor.", "Symptoms developed gradually; one near-fall; no abrupt weakness or speech change.", "Assess gait, tremor, tone, bradykinesia, falls, and orthostatic symptoms.", "Diagnosis is clinical; imaging or tests are directed by atypical features.", "Escalate acute focal deficit, repeated falls, or medication-related confusion.", "communication:Explore function and priorities|history:Clarify motor and nonmotor symptom progression|history:Review falls, medicines, mood, sleep, and daily activities|reasoning:Identify atypical or acute neurological red flags|examination:Describe focused movement and gait assessment|examination:Plan specialist review and safety support"],
  ["peripheral-neuropathy", "Neurology", "Distal sensory neuropathy", "Intermediate", 8, "Neurology/diabetes clinic", "A 60-year-old reports gradually increasing numbness and burning in both feet.", "Symptoms are worse at night; diabetes for years; no sudden weakness or back pain.", "Assess sensation, power, reflexes, gait, and foot integrity.", "Consider glucose control, B12, renal, thyroid, and other tests guided by history.", "Escalate acute weakness, saddle symptoms, rapidly progressive deficit, or infected ulcer.", "communication:Ask how symptoms affect sleep and mobility|history:Characterize distribution and progression|history:Review diabetes, alcohol, medicines, and nutrition|reasoning:Identify spinal and limb-threat red flags|examination:Describe neurological and foot examination|examination:Plan cause-directed tests and foot-safety review"],
  // Communication, ethics and integrated clinical skills: 3 proposed.
  ["informed-refusal", "Communication, ethics and integrated clinical skills", "Informed refusal of treatment", "Intermediate", 8, "Acute medical ward", "A patient with a suspected infection declines a recommended procedure because of fear.", "Understands some risks; asks for more time; capacity has not yet been assessed.", "Assess understanding and decision-making capacity for this specific choice.", "No additional test is needed solely to obtain consent; investigate the underlying illness as indicated.", "Respect a capacitous refusal; escalate immediate danger and follow local policy if capacity is impaired.", "communication:Explore reasons and explain options without coercion|history:Clarify understanding, values, and information needs|history:Review communication barriers and support preferences|reasoning:Assess capacity and best-interest duties when relevant|examination:Explain procedure risks and alternatives clearly|examination:Document decision and safety-net plan"],
  ["breaking-bad-news", "Communication, ethics and integrated clinical skills", "Discussing a serious diagnosis", "Intermediate", 8, "Outpatient consultation room", "A patient attends to discuss a biopsy result that confirms a serious diagnosis.", "Patient came alone; asks directly whether the result is cancer; emotional response is unknown.", "No physical examination is required for the communication task.", "Explain further staging tests only after checking understanding and readiness.", "Check immediate support and safety; avoid unsupported prognostic certainty.", "communication:Establish preferences and give a warning shot|history:Check prior understanding and information needs|history:Explore support, concerns, and coping|reasoning:Respond to emotion and avoid premature certainty|examination:Summarize results in plain language|examination:Agree next steps and support"],
  ["capacity-best-interest", "Communication, ethics and integrated clinical skills", "Capacity and best-interest discussion", "Advanced", 8, "Medical ward family meeting", "An older patient with delirium is refusing essential assessment while family disagree.", "Attention fluctuates; hearing impairment; family requests treatment despite refusal.", "Assess communication barriers and decision-specific capacity at the relevant time.", "Investigations are chosen for the acute cause; capacity itself is assessed clinically.", "Use least restrictive options and follow local law/policy; do not equate disagreement with incapacity.", "communication:Include patient and family respectfully|history:Clarify patient's values and prior wishes|history:Review fluctuation, communication needs, and supports|reasoning:Assess decision-specific capacity and immediate risk|examination:Explain how to support understanding and assess capacity|examination:Plan documented, proportionate next steps"],
];

function splitList(value: string): string[] {
  return value.split("|").map((part) => part.trim()).filter(Boolean);
}

function makeChecklist(id: string, value: string): PublicChecklistItem[] {
  const categories: StationLibraryCategory[] = [
    "communication",
    "history",
    "history",
    "reasoning",
    "examination",
    "examination",
  ];
  return splitList(value).map((label, index) => ({
    id: `${id}-${index + 1}`,
    label,
    hint: label,
    category: categories[index] ?? "reasoning",
  }));
}

function planned(seed: PlannedSeed): PlannedStationBlueprint {
  const [
    id,
    subjectGroup,
    title,
    level,
    durationMinutes,
    clinicalSetting,
    patientScenario,
    expectedHistory,
    examination,
    investigations,
    safety,
    checklistText,
  ] = seed;
  const checklist = makeChecklist(id, checklistText);
  return {
    id,
    status: "planned",
    subject: subjectGroup,
    subjectGroup,
    title,
    shortTitle: title,
    icon: "stethoscope",
    durationMinutes,
    level,
    brief: patientScenario,
    clinicalSetting,
    learningObjectives: checklist.map((item) => `Demonstrate ${item.label.toLowerCase()}.`),
    patientScenario,
    expectedHistoryResponses: splitList(expectedHistory),
    examinationTasks: splitList(examination),
    relevantInvestigations: splitList(investigations),
    criticalSafetyActions: splitList(safety),
    checklist,
    scoringRubric: rubric,
    targetedFeedback: checklist.map((item) => `If missed, practise: ${item.label.toLowerCase()}.`),
  };
}

export const stationLibraryBlueprints: StationLibraryBlueprint[] = [
  ...activeBlueprints,
  ...plannedSeedRows.map(planned),
];

export function assertStationLibraryIntegrity(activeStations: RuntimeStationForLibrary[]): void {
  const ids = stationLibraryBlueprints.map((item) => item.id);
  if (ids.length !== 100 || new Set(ids).size !== ids.length) {
    throw new Error(`Station library must contain 100 unique IDs; found ${ids.length}.`);
  }
  const activeIds = new Set(activeStations.map((item) => item.id));
  for (const blueprint of stationLibraryBlueprints) {
    if (blueprint.status === "planned" && activeIds.has(blueprint.id)) {
      throw new Error(`Planned station ${blueprint.id} must not have a runnable scenario.`);
    }
    if (blueprint.status !== "planned" && !activeIds.has(blueprint.id)) {
      throw new Error(`Runnable station ${blueprint.id} is missing its scenario.`);
    }
  }
}

export function buildStationLibrary(
  activeStations: RuntimeStationForLibrary[],
): StationLibraryItem[] {
  assertStationLibraryIntegrity(activeStations);
  const activeById = new Map(activeStations.map((station) => [station.id, station]));

  return stationLibraryBlueprints.map((blueprint) => {
    if (blueprint.status === "planned") {
      return {
        ...blueprint,
        reviewStatus: "requires_qualified_clinician_review",
      };
    }

    const station = activeById.get(blueprint.id);
    if (!station) {
      throw new Error(`Runnable station ${blueprint.id} is missing from the runtime registry.`);
    }
    return {
      id: station.id,
      subject: station.subject,
      subjectGroup: blueprint.subjectGroup,
      title: station.title,
      shortTitle: station.shortTitle,
      icon: station.icon,
      durationMinutes: station.durationMinutes,
      level: station.level,
      brief: station.brief,
      status: blueprint.status,
      clinicalSetting: blueprint.clinicalSetting,
      learningObjectives: blueprint.learningObjectives,
      patientScenario: blueprint.patientScenario,
      expectedHistoryResponses: station.replyRules.map((rule) => rule.text),
      examinationTasks: blueprint.examinationTasks,
      relevantInvestigations: blueprint.relevantInvestigations,
      criticalSafetyActions: blueprint.criticalSafetyActions,
      checklist: station.checklist.map(({ id, label, hint, category }) => ({
        id,
        label,
        hint,
        category,
      })),
      scoringRubric: blueprint.scoringRubric,
      targetedFeedback: station.checklist.map(
        (item) => `If missed, practise: ${item.hint.toLowerCase()}.`,
      ),
      reviewStatus: "requires_qualified_clinician_review",
    };
  });
}
