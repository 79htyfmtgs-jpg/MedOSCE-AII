import { randomUUID } from "node:crypto";
import { buildStationLibrary } from "./station-library";
import { stationChecklistIntents } from "./station-intents";
import { assessmentFor, evaluateClinical } from "./clinical-assessment";

type ScoreCategory = "communication" | "history" | "reasoning" | "examination";

type ChecklistItem = {
  id: string;
  label: string;
  hint: string;
  category: ScoreCategory;
  keys: string[];
};

export type Station = {
  id: string;
  subject: string;
  title: string;
  shortTitle: string;
  icon: string;
  durationMinutes: number;
  level: string;
  brief: string;
  patientOpening: string;
  checklist: ChecklistItem[];
  replyRules: Array<{ keys: string[]; text: string }>;
  fallbackReply: string;
};

export type PracticeMessage = {
  id: string;
  role: "patient" | "learner";
  content: string;
  createdAt: Date;
};

export type PracticeSessionState = {
  id: string;
  station: Station;
  startedAt: Date;
  aiMode: "practice";
  messages: PracticeMessage[];
  coveredChecklistIds: Set<string>;
  rubricVersion: "legacy-v1" | "clinical-v2";
  performedActions: Set<string>;
  completedResult?: ReturnType<typeof buildCompletedSession>;
};

type PublicChecklistItem = Omit<ChecklistItem, "keys">;
type PublicStation = Omit<Station, "replyRules" | "fallbackReply" | "checklist"> & {
  checklist: PublicChecklistItem[];
  assessment: ReturnType<typeof assessmentFor>;
};

const check = (
  id: string,
  label: string,
  hint: string,
  category: ScoreCategory,
  keys: string[],
): ChecklistItem => ({ id, label, hint, category, keys });

const stations: Station[] = [
  {
    id: "chest-pain",
    subject: "Medicine",
    title: "Chest pain history",
    shortTitle: "Chest pain",
    icon: "heart-pulse",
    durationMinutes: 8,
    level: "Intermediate",
    brief:
      "A 55-year-old patient presents with chest discomfort. Take a focused history, identify red flags, and explain your next steps.",
    patientOpening:
      "Good morning, doctor. I've been having chest pain since this morning.",
    checklist: [
      check("identity", "Introduces self and confirms identity", "Name, role, patient name, consent", "communication", ["name", "introduce", "consent", "permission"]),
      check("onset", "Clarifies pain onset, site, and duration", "When it began, where it is, how long it lasts", "history", ["when did", "onset", "start", "begin", "where", "site", "location", "how long", "duration"]),
      check("character", "Characterizes pain and radiation", "Quality, severity, radiation, aggravating factors", "history", ["describe", "what is it like", "character", "nature", "radiat", "spread", "travel", "anywhere", "pressure", "tight", "severity", "scale", "how bad"]),
      check("associated", "Asks about associated symptoms", "Breathlessness, sweating, nausea, palpitations", "history", ["other symptom", "associated", "breath", "sweat", "nausea", "vomit", "dizziness", "palpitation"]),
      check("risk", "Reviews cardiovascular background and risk factors", "Smoking, diabetes, hypertension, family history, medicines, and allergies", "reasoning", ["smok", "diabet", "hypertension", "blood pressure", "cholesterol", "family", "risk", "heart disease"]),
      check("plan", "Explains examination and next steps", "Summary, examination, ECG, urgent plan", "examination", ["summar", "next", "ecg", "electrocardiogram", "investigation", "examination", "examine", "chest exam", "emergency", "plan"]),
    ],
    replyRules: [
      {
        keys: ["where is the pain", "where exactly", "what part", "location", "site", "where"],
        text: "It is in the center of my chest, behind the breastbone. I can point to the area with one finger.",
      },
      {
        keys: ["when did it start", "how did it start", "come on", "sudden", "onset", "started", "begin"],
        text: "It began about two hours ago while I was walking briskly. It came on over a minute rather than all at once.",
      },
      {
        keys: ["describe", "how would you describe", "what is it like", "what does it feel like", "character", "nature", "pressure", "tight", "how severe", "how bad", "severity", "scale", "out of ten"],
        text: "It feels like a heavy pressure or tight band, about 7 out of 10. It is not a sharp or stabbing pain.",
      },
      {
        keys: ["does it travel", "where does it travel", "does it spread", "where does it go", "travel", "go to", "move to", "radiat", "spread", "arm", "jaw", "back"],
        text: "It sometimes travels into my left arm and shoulder. It does not go through to my back.",
      },
      {
        keys: ["how long", "how long does it last", "duration", "last", "how often", "frequency", "timing", "episode", "constant", "come and go"],
        text: "Each episode lasts about 10 to 15 minutes. I have had two episodes today, and it settles when I stop walking.",
      },
      {
        keys: ["what brings it on", "what makes it worse", "what makes it better", "aggravat", "reliev", "improv", "worse or better", "activity", "exercise", "walking", "stairs", "rest"],
        text: "Walking quickly or climbing stairs brings it on. Resting makes it settle within about five minutes; eating and taking a deep breath do not change it.",
      },
      {
        keys: ["anything else", "other symptom", "associated", "short of breath", "breathless", "sweat", "nausea", "vomit", "dizzy", "palpitation", "faint"],
        text: "I become short of breath and sweaty, with mild nausea. I have not fainted and I do not notice palpitations.",
      },
      {
        keys: ["past medical", "medical history", "any illnesses", "health problems", "previous conditions", "medical problem"],
        text: "I have high blood pressure and type 2 diabetes. I have never had a heart attack or stroke.",
      },
      {
        keys: ["medication", "medications", "medicines", "tablets", "drugs", "allerg", "taking", "prescribed"],
        text: "I take amlodipine, metformin, and a cholesterol tablet. I do not have any known drug allergies.",
      },
      {
        keys: ["smok", "diabet", "hypertension", "blood pressure", "family history", "risk factor", "cholesterol", "heart disease", "heart attack in the family"],
        text: "I have high blood pressure and type 2 diabetes. I stopped smoking five years ago after about 20 pack-years. My father had a heart attack in his late fifties, and my cholesterol has been high.",
      },
      {
        keys: ["perform an ecg", "would like to perform an ecg", "electrocardiogram", "heart tracing", "ecg required", "ecg"],
        text: "An ECG sounds reasonable. I understand that it records the heart's electrical activity, and I am happy for you to arrange it.",
      },
      {
        keys: ["chest examination", "chest exam", "examine your chest", "examine my chest", "listen to your chest", "auscultate", "examination"],
        text: "Of course. I am happy for you to examine my chest; please explain what you are going to do first.",
      },
      { keys: ["summar", "next", "ecg", "investigation", "examination", "emergency", "plan"], text: "Thank you, doctor. What do you think is happening, and what will you do next?" },
    ],
    fallbackReply: "I am not sure, doctor. Could you ask me a more specific question about the pain?",
  },
  {
    id: "asthma",
    subject: "Medicine",
    title: "Asthma history",
    shortTitle: "Asthma",
    icon: "wind",
    durationMinutes: 8,
    level: "Foundation",
    brief:
      "A 22-year-old patient presents with recurrent episodes of wheezing and breathlessness. Take a focused respiratory history.",
    patientOpening: "Doctor, I have been getting attacks of breathlessness and wheezing.",
    checklist: [
      check("identity", "Introduces self and confirms identity", "Name, role, consent, patient concerns", "communication", ["name", "introduce", "consent", "permission"]),
      check("pattern", "Clarifies onset and pattern of symptoms", "Frequency, duration, day/night variation", "history", ["when", "onset", "duration", "night", "morning", "pattern", "frequency"]),
      check("symptoms", "Asks about wheezing, cough, and tightness", "Core respiratory symptoms and impact", "history", ["wheez", "cough", "tight", "symptom", "breath"]),
      check("triggers", "Identifies triggers", "Dust, pollen, exercise, cold air, smoke", "history", ["trigger", "dust", "pollen", "exercise", "cold", "smoke", "allerg"]),
      check("severity", "Assesses severity and emergency symptoms", "Sleep, speech, admissions, acute red flags", "reasoning", ["severe", "hospital", "emergency", "speak", "sleep", "attack"]),
      check("treatment", "Checks treatment and inhaler technique", "Reliever, preventer, technique, adherence", "examination", ["inhaler", "medication", "salbutamol", "steroid", "treatment", "technique", "examine", "plan"]),
    ],
    replyRules: [
      { keys: ["when", "onset", "duration", "night", "morning", "pattern", "frequency"], text: "It has happened several times over the last six months, especially at night." },
      { keys: ["wheez", "cough", "tight", "symptom", "breath"], text: "I wheeze, cough, and feel tight in my chest during attacks." },
      { keys: ["trigger", "dust", "pollen", "exercise", "cold", "smoke", "allerg"], text: "Dust and cold air seem to make it worse." },
      { keys: ["severe", "hospital", "emergency", "speak", "sleep", "attack"], text: "I sometimes wake at night, but I have never been admitted to hospital." },
      { keys: ["inhaler", "medication", "salbutamol", "steroid", "treatment", "technique"], text: "I use a blue inhaler occasionally, but I am not sure how to use it properly." },
      { keys: ["summar", "plan", "examination", "spirometry", "next"], text: "What tests do I need, and how can I prevent these attacks?" },
    ],
    fallbackReply: "I am not sure, doctor. Could you ask me about what happens during one of the attacks?",
  },
  {
    id: "stable-angina",
    subject: "Medicine",
    title: "Stable angina assessment",
    shortTitle: "Stable angina",
    icon: "activity",
    durationMinutes: 8,
    level: "Intermediate",
    brief:
      "A 62-year-old patient reports predictable chest tightness when walking uphill. Explore the symptoms, cardiovascular risk, and safety-net plan.",
    patientOpening: "I get a tight feeling in my chest whenever I walk up the hill near my house.",
    checklist: [
      check("identity", "Introduces self, confirms identity, and gains consent", "Set the agenda and make the patient comfortable", "communication", ["name", "introduce", "consent", "permission", "agenda"]),
      check("symptom-analysis", "Uses a structured pain analysis", "Site, character, severity, onset, duration, triggers, relief", "history", ["where", "site", "character", "pressure", "severity", "when", "duration", "trigger", "reliev"]),
      check("associated", "Screens for associated and red-flag symptoms", "Breathlessness, syncope, palpitations, rest pain", "history", ["breath", "faint", "syncope", "palpitation", "rest", "sweat", "nausea"]),
      check("risk", "Explores cardiovascular risk factors and medications", "Smoking, diabetes, lipids, family history, adherence", "history", ["smok", "diabet", "cholesterol", "family", "blood pressure", "medication", "tablet"]),
      check("reasoning", "Explains the likely diagnosis and investigations", "Differentials, ECG, bloods, referral, safety net", "reasoning", ["diagnos", "differential", "ecg", "investigat", "refer", "risk", "plan"]),
      check("examination", "Explains focused examination and immediate escalation", "Vitals, cardiovascular exam, urgent advice for rest pain", "examination", ["examin", "vital", "blood pressure", "pulse", "heart", "urgent", "emergency"]),
    ],
    replyRules: [
      { keys: ["where", "site", "location"], text: "It is behind my breastbone and sometimes feels a little to the left." },
      { keys: ["when", "duration", "walk", "exercise", "hill", "effort", "reliev"], text: "It starts after about ten minutes of brisk walking and settles within five minutes of resting." },
      { keys: ["character", "pressure", "tight", "severity"], text: "It feels like a tight band, about 5 out of 10." },
      { keys: ["breath", "faint", "syncope", "palpitation", "rest", "sweat", "nausea"], text: "I become a little breathless, but I have never fainted and it has not happened at rest." },
      { keys: ["smok", "diabet", "cholesterol", "family", "blood pressure", "medication", "tablet"], text: "I have high blood pressure and high cholesterol. My father had a heart attack, and I take two tablets." },
      { keys: ["diagnos", "differential", "ecg", "investigat", "refer", "plan", "examin"], text: "That sounds worrying. What tests will I need, and what should I do if it happens while I am resting?" },
    ],
    fallbackReply: "It usually happens with activity. Could you ask me what makes it better or worse?",
  },
  {
    id: "abdominal-pain",
    subject: "Surgery",
    title: "Abdominal pain history",
    shortTitle: "Abdominal pain",
    icon: "stethoscope",
    durationMinutes: 8,
    level: "Foundation",
    brief:
      "A 34-year-old patient presents with right-sided abdominal pain. Take a systematic history and identify features needing urgent assessment.",
    patientOpening: "Doctor, I have had a painful ache on the right side of my tummy since yesterday.",
    checklist: [
      check("identity", "Introduces self, confirms identity, and gains consent", "Use a calm, patient-centred opening", "communication", ["name", "introduce", "consent", "permission"]),
      check("pain", "Characterizes the pain systematically", "Site, onset, character, radiation, severity, timing", "history", ["where", "site", "when", "onset", "character", "radiat", "severity", "scale"]),
      check("associated", "Asks about gastrointestinal and urinary symptoms", "Vomiting, bowel habit, appetite, urine, fever", "history", ["vomit", "nausea", "bowel", "stool", "diarr", "constipat", "urine", "fever", "appetite"]),
      check("red-flags", "Screens for red flags and relevant reproductive history", "Bleeding, pregnancy possibility, collapse, severe progression", "reasoning", ["bleed", "pregnan", "collapse", "faint", "worse", "severe", "red flag"]),
      check("background", "Reviews medical, surgical, drug, and allergy history", "Previous operations, medicines, allergies", "history", ["medical", "surgery", "operation", "medication", "allerg", "past"]),
      check("examination", "Explains examination, tests, and safety-netting", "Vitals, abdominal exam, urine, bloods, imaging, escalation", "examination", ["examin", "abdomen", "palpat", "vital", "urine", "blood", "scan", "urgent", "plan"]),
    ],
    replyRules: [
      { keys: ["where", "site", "right"], text: "It started around my belly button but is now more painful on the lower right." },
      { keys: ["when", "onset", "yesterday", "duration"], text: "It began yesterday afternoon and has gradually become more constant." },
      { keys: ["character", "sharp", "severity", "scale", "radiat"], text: "It is a sharp pain, about 6 out of 10, and it hurts more when I move." },
      { keys: ["vomit", "nausea", "bowel", "stool", "diarr", "constipat", "urine", "fever", "appetite"], text: "I feel nauseated and have not wanted to eat. I have not vomited, and my urine seems normal." },
      { keys: ["bleed", "pregnan", "collapse", "faint", "worse", "severe", "red flag"], text: "I have not collapsed or noticed bleeding. The pain is definitely getting worse." },
      { keys: ["examin", "abdomen", "palpat", "vital", "urine", "blood", "scan", "urgent", "plan"], text: "Will you need to examine my abdomen? I am worried it might be something serious." },
    ],
    fallbackReply: "The pain is difficult to describe. Could you ask me where it started and whether it has moved?",
  },
  {
    id: "diabetes-counselling",
    subject: "Endocrinology",
    title: "Diabetes counselling",
    shortTitle: "Diabetes counselling",
    icon: "brain",
    durationMinutes: 8,
    level: "Foundation",
    brief:
      "A patient with newly diagnosed type 2 diabetes wants to understand what the diagnosis means and what they can do next.",
    patientOpening: "I was told I have type 2 diabetes, and I am frightened that I will need injections straight away.",
    checklist: [
      check("opening", "Builds rapport and explores the patient's ideas and concerns", "Acknowledge emotion and ask what matters to them", "communication", ["introduce", "concern", "worry", "understand", "ideas", "expect", "permission"]),
      check("understanding", "Checks understanding and explains the diagnosis clearly", "Use plain language and shared decision-making", "history", ["understand", "diagnos", "mean", "sugar", "glucose", "question"]),
      check("lifestyle", "Discusses diet, activity, weight, and realistic goals", "Agree small, specific changes without blame", "history", ["diet", "food", "eat", "exercise", "activity", "weight", "goal", "walk"]),
      check("medication", "Covers medicines, monitoring, and adherence", "Tablets, glucose checks, side effects, follow-up", "history", ["metformin", "tablet", "medication", "monitor", "glucose", "hba1c", "follow"]),
      check("safety", "Explains hypo/hyperglycaemia and sick-day safety", "Symptoms, treatment, driving, when to seek help", "reasoning", ["hypo", "hyper", "thirst", "urine", "sick", "emergency", "warning", "safety"]),
      check("review", "Explains complication screening and review plan", "Feet, eyes, blood pressure, kidneys, cardiovascular risk", "examination", ["foot", "eye", "retina", "kidney", "blood pressure", "examin", "review", "plan"]),
    ],
    replyRules: [
      { keys: ["concern", "worry", "fright", "injection", "expect"], text: "I am worried that I have caused this and that I will immediately need insulin." },
      { keys: ["understand", "diagnos", "mean", "sugar", "glucose", "question"], text: "I understand that my blood sugar is high, but I do not really know what that means day to day." },
      { keys: ["diet", "food", "eat", "exercise", "activity", "weight", "goal", "walk"], text: "I eat a lot of takeaways and I do very little exercise because I work at a desk." },
      { keys: ["metformin", "tablet", "medication", "monitor", "glucose", "hba1c", "follow"], text: "I have been prescribed metformin but I have not started it yet. I have not used a glucose meter before." },
      { keys: ["hypo", "hyper", "thirst", "urine", "sick", "emergency", "warning", "safety"], text: "What symptoms should make me concerned, especially if I become unwell with a stomach bug?" },
      { keys: ["foot", "eye", "retina", "kidney", "blood pressure", "examin", "review", "plan"], text: "Will I need checks for my eyes and feet, and how often should I come back?" },
    ],
    fallbackReply: "I am still trying to understand it. Could you explain what the diagnosis means for my daily life?",
  },
  {
    id: "antenatal-examination",
    subject: "Obstetrics",
    title: "Antenatal examination",
    shortTitle: "Antenatal examination",
    icon: "baby",
    durationMinutes: 8,
    level: "Intermediate",
    brief:
      "A pregnant patient at 28 weeks attends for a routine review. Take a brief antenatal history, explain the examination, and give safety-net advice.",
    patientOpening: "Doctor, I am 28 weeks pregnant and I am here for my routine check-up.",
    checklist: [
      check("consent", "Introduces self, confirms identity, consent, and chaperone preference", "Explain what you will do before touching the patient", "communication", ["name", "introduce", "consent", "chaperone", "permission", "comfortable"]),
      check("gestation", "Confirms gestation, dates, and current pregnancy concerns", "LMP, due date, fetal movements, bleeding, pain", "history", ["weeks", "gestation", "lmp", "due date", "movement", "bleed", "pain", "symptom"]),
      check("obstetric", "Reviews obstetric, medical, and medication history", "Previous pregnancies, hypertension, diabetes, medicines", "history", ["previous", "pregnan", "delivery", "miscarriage", "medical", "diabet", "hypertension", "medication"]),
      check("danger-signs", "Checks danger signs and wellbeing", "Headache, visual symptoms, swelling, reduced movements", "reasoning", ["headache", "vision", "visual", "swelling", "movement", "danger", "urgent"]),
      check("examination", "Explains the antenatal examination technique", "Vitals, urine, abdomen, fundal height, lie, presentation, fetal heart", "examination", ["examin", "blood pressure", "urine", "abdomen", "fundal", "lie", "presentation", "fetal heart"]),
      check("plan", "Summarizes findings and explains follow-up", "Tests, supplements, vaccinations, return and escalation advice", "reasoning", ["summar", "follow", "iron", "folic", "vaccine", "return", "plan", "emergency"]),
    ],
    replyRules: [
      { keys: ["weeks", "gestation", "lmp", "due date"], text: "I am 28 weeks according to my dating scan, and my due date is in about three months." },
      { keys: ["movement", "bleed", "pain", "symptom"], text: "The baby is moving normally. I have had no bleeding or severe abdominal pain." },
      { keys: ["previous", "pregnan", "delivery", "miscarriage", "medical", "diabet", "hypertension", "medication"], text: "This is my second pregnancy. My first birth was straightforward, and I have no major medical problems." },
      { keys: ["headache", "vision", "visual", "swelling", "danger", "urgent"], text: "I have not had headaches or blurred vision. My ankles are a little swollen in the evening." },
      { keys: ["examin", "blood pressure", "urine", "abdomen", "fundal", "lie", "presentation", "fetal heart"], text: "What will you check during the examination? Will you be able to hear the baby's heartbeat?" },
      { keys: ["summar", "follow", "iron", "folic", "vaccine", "return", "plan", "emergency"], text: "When should I come back, and which symptoms should make me seek help sooner?" },
    ],
    fallbackReply: "Everything has felt mostly normal. Could you ask me about my pregnancy dates or the baby's movements?",
  },
  {
    id: "copd-exacerbation",
    subject: "Internal Medicine",
    title: "Acute COPD exacerbation",
    shortTitle: "COPD flare",
    icon: "wind",
    durationMinutes: 8,
    level: "Intermediate",
    brief:
      "A 68-year-old with COPD reports several days of worsening breathlessness and increased sputum. Assess severity and explain the next steps.",
    patientOpening: "I have been more breathless and coughing up more phlegm for the last few days.",
    checklist: [
      check("opening", "Introduces self, confirms identity, and gains consent", "Name, role, consent, and the patient's main concern", "communication", ["introduce", "consent"]),
      check("course", "Characterizes the respiratory symptom change", "Onset, breathlessness, cough, sputum volume, and colour", "history", ["breathlessness", "sputum"]),
      check("associated", "Screens for associated symptoms and possible triggers", "Fever, chest pain, haemoptysis, infection, and exposures", "history", ["fever", "chest pain"]),
      check("severity", "Assesses severity, prior exacerbations, and baseline support", "Speech, oxygen use, admissions, and previous severe episodes", "reasoning", ["oxygen", "admission"]),
      check("examination", "Explains focused respiratory examination", "Observations, oxygen saturation, work of breathing, and chest exam", "examination", ["examination", "oxygen saturation"]),
      check("investigations", "Explains appropriate investigations and escalation", "Blood gas, chest imaging, ECG, and severity-guided tests", "examination", ["blood gas", "chest x-ray"]),
    ],
    replyRules: [
      { keys: ["my name is", "introduce myself", "what worries you", "consent"], text: "Thank you for asking. I am worried because I am much more short of breath than usual." },
      { keys: ["how many days", "how long", "when did it start", "breathlessness", "short of breath", "cough", "sputum", "phlegm"], text: "It has been getting worse over three days. I am coughing more and bringing up thicker yellow phlegm." },
      { keys: ["fever", "chest pain", "blood in your sputum", "coughing blood", "infection"], text: "I felt a little feverish yesterday. I have no chest pain and have not coughed up blood." },
      { keys: ["oxygen", "previous flare", "previous exacerbation", "admission", "hospital", "intensive care"], text: "I use inhalers at home. I was admitted once last year, but I do not use home oxygen." },
      { keys: ["examine your chest", "listen to your lungs", "respiratory examination", "oxygen saturation", "check your breathing"], text: "Yes, you can examine my breathing and listen to my chest. Please explain what you are checking." },
      { keys: ["blood gas", "chest x ray", "chest x-ray", "ecg", "blood tests", "investigations"], text: "I understand you may check my oxygen and do tests such as a blood gas or chest X-ray if needed." },
    ],
    fallbackReply: "I am not sure. Could you ask me about my breathing, cough, or phlegm?",
  },
  {
    id: "acute-kidney-injury",
    subject: "Internal Medicine",
    title: "Acute kidney injury assessment",
    shortTitle: "Acute kidney injury",
    icon: "activity",
    durationMinutes: 8,
    level: "Intermediate",
    brief:
      "A 73-year-old reports reduced urine output after several days of vomiting and poor intake. Explore the cause and urgent risks.",
    patientOpening: "I have hardly passed any urine since I became unwell with vomiting.",
    checklist: [
      check("opening", "Introduces self and establishes the patient's main concern", "Name, role, consent, and agenda", "communication", ["introduce", "consent"]),
      check("urine-course", "Characterizes urine output and fluid-loss history", "Urine amount, timing, vomiting, diarrhea, and intake", "history", ["urine output", "vomiting"]),
      check("context", "Reviews kidney history, medicines, and recent illness", "Kidney disease, NSAIDs, prescribed medicines, and contrast exposure", "history", ["kidney history", "medication"]),
      check("red-flags", "Screens for urgent complications", "Confusion, breathlessness, swelling, inability to pass urine", "reasoning", ["confusion", "swelling"]),
      check("examination", "Explains focused examination", "Observations, hydration, volume status, and fluid overload", "examination", ["hydration", "volume status"]),
      check("investigations", "Explains renal investigations and escalation", "Renal blood tests, electrolytes, urine tests, and imaging when indicated", "examination", ["creatinine", "urinalysis"]),
    ],
    replyRules: [
      { keys: ["my name is", "introduce myself", "consent", "what concerns you"], text: "Thank you. I am worried because I am barely passing urine." },
      { keys: ["urine output", "how much urine", "passing urine", "vomiting", "diarrhea", "diarrhoea", "fluid intake"], text: "I have passed only a small amount since yesterday. I have vomited several times and have not managed to drink much." },
      { keys: ["kidney history", "kidney disease", "medication", "medicines", "nsaids", "pain tablets", "contrast"], text: "I have not had kidney problems before. I take blood-pressure tablets and used ibuprofen for my back this week." },
      { keys: ["confusion", "breathless", "swelling", "chest pain", "unable to pass urine"], text: "I feel weak and a little light-headed, but I am not confused or short of breath and my ankles are not swollen." },
      { keys: ["examine", "hydration", "volume status", "blood pressure", "fluid status"], text: "Of course. You can check my blood pressure and whether I seem dehydrated or have any swelling." },
      { keys: ["creatinine", "electrolyte", "renal blood", "urinalysis", "urine test", "ultrasound", "investigation"], text: "I understand you may check my kidney blood tests and urine, and arrange a scan if there is a reason." },
    ],
    fallbackReply: "Could you ask me how much urine I have passed or what medicines I take?",
  },
  {
    id: "acute-ischaemic-stroke",
    subject: "Internal Medicine",
    title: "Acute stroke assessment",
    shortTitle: "Acute stroke",
    icon: "brain",
    durationMinutes: 8,
    level: "Advanced",
    brief:
      "A 71-year-old developed sudden right-arm weakness and difficulty speaking. Establish timing and describe urgent assessment.",
    patientOpening: "My right arm suddenly became weak and I could not get my words out properly.",
    checklist: [
      check("opening", "Introduces self and communicates clearly with patient and witness", "Identity, consent, and concise explanation", "communication", ["introduce", "consent"]),
      check("symptom-onset", "Establishes onset, last-known-well, and neurological symptoms", "Exact time, weakness, speech, vision, and progression", "history", ["last known well", "speech"]),
      check("risk-history", "Reviews relevant history and medicines", "Anticoagulants, atrial fibrillation, vascular risks, and prior stroke", "history", ["blood thinner", "atrial fibrillation"]),
      check("red-flags", "Recognizes urgent stroke features and immediate priorities", "Airway, swallowing, consciousness, headache, and rapid escalation", "reasoning", ["swallowing", "stroke team"]),
      check("examination", "Explains immediate focused examination", "ABC, observations, glucose, and neurological assessment", "examination", ["neurological examination", "glucose"]),
      check("imaging", "Explains urgent imaging and stroke-pathway investigations", "Urgent brain imaging and local stroke-team pathway", "examination", ["ct scan", "brain imaging"]),
    ],
    replyRules: [
      { keys: ["my name is", "introduce myself", "consent"], text: "I am glad you are here. This started suddenly and has frightened me." },
      { keys: ["last known well", "when did it start", "when were you last normal", "weak", "speech", "face", "vision"], text: "It began at about 9 this morning. My right arm felt weak and my speech became slurred." },
      { keys: ["blood thinner", "warfarin", "anticoagulant", "atrial fibrillation", "previous stroke", "blood pressure"], text: "I have atrial fibrillation and take apixaban. I had a mini-stroke several years ago." },
      { keys: ["swallow", "headache", "conscious", "stroke team", "urgent"], text: "I have a mild headache. I have not tried to eat or drink since this began." },
      { keys: ["neurological examination", "examine", "check my strength", "glucose", "observations"], text: "Yes. Please check my strength and speech and tell me what you are doing." },
      { keys: ["ct scan", "brain imaging", "scan of my head", "stroke pathway", "investigation"], text: "I understand you need to arrange urgent brain imaging and have the stroke team assess me." },
    ],
    fallbackReply: "I am having trouble explaining it. Could you ask when the weakness started?",
  },
  {
    id: "iron-deficiency-anaemia",
    subject: "Internal Medicine",
    title: "Iron-deficiency anaemia history",
    shortTitle: "Anaemia",
    icon: "activity",
    durationMinutes: 8,
    level: "Intermediate",
    brief:
      "A 46-year-old reports months of fatigue and reduced exercise tolerance. Explore symptoms and possible sources of iron loss.",
    patientOpening: "I have been unusually tired and out of breath when I climb the stairs.",
    checklist: [
      check("opening", "Introduces self and explores the patient's concern", "Name, role, consent, and impact on daily life", "communication", ["introduce", "consent"]),
      check("symptoms", "Characterizes fatigue and anaemia-related symptoms", "Duration, breathlessness, palpitations, dizziness, and function", "history", ["fatigue", "breathlessness"]),
      check("blood-loss", "Asks about possible blood loss and relevant background", "Menstrual, gastrointestinal, dietary, and medicine history", "history", ["blood loss", "black stool"]),
      check("red-flags", "Screens for severe symptoms and alarm features", "Syncope, chest pain, weight loss, and ongoing bleeding", "reasoning", ["syncope", "weight loss"]),
      check("examination", "Explains focused examination", "Observations, pallor, pulse, and symptom-directed examination", "examination", ["pallor", "examination"]),
      check("investigations", "Explains blood tests and cause-directed investigation", "Full blood count, iron studies, and further tests as indicated", "examination", ["full blood count", "ferritin"]),
    ],
    replyRules: [
      { keys: ["my name is", "introduce myself", "what worries you", "consent"], text: "I am worried that the tiredness is getting worse and is affecting my work." },
      { keys: ["fatigue", "tired", "breathless", "short of breath", "palpitation", "dizzy"], text: "I have felt tired for several months and get breathless on stairs. I sometimes feel light-headed." },
      { keys: ["blood loss", "period", "menstrual", "black stool", "blood in stool", "diet", "pain tablets"], text: "My periods have been heavier recently. I have not noticed black stool, and I sometimes take anti-inflammatory tablets." },
      { keys: ["syncope", "faint", "chest pain", "weight loss", "ongoing bleeding"], text: "I have not fainted or had chest pain. My weight has been stable and I am not bleeding now." },
      { keys: ["pallor", "examine", "check my pulse", "blood pressure"], text: "Yes, you can check my pulse and look for signs of anaemia." },
      { keys: ["full blood count", "ferritin", "iron studies", "blood test", "coeliac", "investigation"], text: "I understand you may check my blood count and iron levels and look for the cause." },
    ],
    fallbackReply: "Could you ask me about my tiredness, periods, or bowel symptoms?",
  },
  {
    id: "postoperative-wound-infection",
    subject: "Surgery",
    title: "Postoperative wound review",
    shortTitle: "Wound infection",
    icon: "stethoscope",
    durationMinutes: 8,
    level: "Intermediate",
    brief:
      "A patient several days after abdominal surgery reports an increasingly painful, red wound. Assess for local and systemic infection.",
    patientOpening: "The cut from my operation is getting redder and more painful.",
    checklist: [
      check("opening", "Introduces self and gains consent for a sensitive wound review", "Name, role, consent, privacy, and concern", "communication", ["introduce", "consent"]),
      check("wound-course", "Characterizes wound symptoms and timing", "Operation date, pain, redness, swelling, discharge, and progression", "history", ["redness", "discharge"]),
      check("surgical-history", "Reviews operative and infection-risk context", "Operation, diabetes, medicines, allergies, and prior antibiotics", "history", ["operation", "antibiotic"]),
      check("sepsis-risk", "Screens for systemic illness and wound complications", "Fever, rigors, confusion, wound opening, and worsening pain", "reasoning", ["fever", "confusion"]),
      check("examination", "Explains focused wound and vital-sign examination", "Observations, wound inspection, and surrounding tissue", "examination", ["examine the wound", "temperature"]),
      check("investigations", "Explains appropriate sampling and investigations", "Blood tests, wound sample, and imaging when indicated", "examination", ["wound swab", "blood tests"]),
    ],
    replyRules: [
      { keys: ["my name is", "introduce myself", "consent"], text: "Thank you. I am concerned because the wound looks worse today." },
      { keys: ["redness", "redder", "discharge", "swelling", "pain", "operation"], text: "I had the operation five days ago. The area has become more red and sore since yesterday, with a little cloudy fluid." },
      { keys: ["diabetes", "medication", "medicines", "allergies", "antibiotic", "surgery"], text: "I have type 2 diabetes. I take metformin and have not started any antibiotics for the wound." },
      { keys: ["fever", "rigors", "confusion", "wound opening", "feeling unwell"], text: "I felt feverish last night but have not been confused. The wound has not opened." },
      { keys: ["examine the wound", "inspect the wound", "temperature", "vital signs", "observations"], text: "Yes, you can check my temperature and look at the wound. Please keep me covered as much as possible." },
      { keys: ["wound swab", "blood tests", "culture", "imaging", "investigation"], text: "I understand you may take a sample or blood tests if the examination suggests it is needed." },
    ],
    fallbackReply: "Could you ask me when the redness began or whether I have felt feverish?",
  },
  {
    id: "breast-lump-assessment",
    subject: "Surgery",
    title: "New breast lump assessment",
    shortTitle: "Breast lump",
    icon: "stethoscope",
    durationMinutes: 8,
    level: "Intermediate",
    brief:
      "A 39-year-old has noticed a new painless breast lump and is worried about cancer. Take a focused history and explain assessment.",
    patientOpening: "I found a lump in my breast last week and I am frightened it might be cancer.",
    checklist: [
      check("opening", "Responds empathetically and obtains consent", "Acknowledge concern, introduce self, and agree an agenda", "communication", ["introduce", "consent"]),
      check("lump-history", "Characterizes the lump", "Site, duration, change, pain, and relation to cycle", "history", ["lump", "how long"]),
      check("associated", "Asks about associated breast symptoms", "Nipple discharge, skin change, inversion, and axillary lump", "history", ["nipple discharge", "skin change"]),
      check("risk-history", "Reviews relevant personal and family history", "Prior breast disease, family history, medicines, and reproductive context", "reasoning", ["family history", "breast cancer"]),
      check("examination", "Explains a respectful breast and regional-node examination", "Consent, chaperone, breast, and axilla", "examination", ["chaperone", "examine both breasts"]),
      check("triple-assessment", "Explains imaging, tissue sampling, and timely referral", "Clinical assessment, imaging, and biopsy when indicated", "examination", ["ultrasound", "mammogram"]),
    ],
    replyRules: [
      { keys: ["my name is", "introduce myself", "consent", "what worries you"], text: "I am frightened it could be cancer. Thank you for taking the time to explain things." },
      { keys: ["how long", "when did you find", "where is the lump", "has it changed", "painful"], text: "I noticed it about a week ago in the upper outer part of my left breast. It does not hurt." },
      { keys: ["nipple discharge", "skin change", "dimple", "nipple inversion", "armpit lump"], text: "I have not noticed discharge or a skin change, and I have not felt a lump in my armpit." },
      { keys: ["family history", "breast cancer", "previous breast", "medication", "period"], text: "I have never had a breast problem before. My aunt had breast cancer in her sixties." },
      { keys: ["chaperone", "examine both breasts", "examine your breast", "examine your breasts", "axilla"], text: "I would like a chaperone, please. I am happy for you to examine me if you explain each step." },
      { keys: ["ultrasound", "mammogram", "biopsy", "triple assessment", "imaging"], text: "I understand you may arrange imaging and perhaps a sample of the lump to find out what it is." },
    ],
    fallbackReply: "Could you ask me when I noticed the lump or if I have had other breast changes?",
  },
  {
    id: "febrile-child",
    subject: "Pediatrics",
    title: "Fever in a young child",
    shortTitle: "Febrile child",
    icon: "baby",
    durationMinutes: 8,
    level: "Intermediate",
    brief:
      "A caregiver brings a 2-year-old with fever and reduced appetite. Assess hydration, source, and serious-illness features.",
    patientOpening: "My two-year-old has had a fever since yesterday and is not eating much.",
    checklist: [
      check("opening", "Introduces self and includes caregiver and child", "Names, consent, and caregiver concern", "communication", ["introduce", "consent"]),
      check("fever-history", "Characterizes fever and possible source", "Onset, measured temperature, cough, rash, pain, and duration", "history", ["fever", "temperature"]),
      check("intake", "Assesses hydration and activity", "Fluids, urine, feeding, alertness, and vomiting", "history", ["wet nappies", "urine output"]),
      check("red-flags", "Screens for serious-illness warning signs", "Non-blanching rash, breathing difficulty, seizure, and reduced responsiveness", "reasoning", ["non-blanching rash", "breathing difficulty"]),
      check("examination", "Explains age-appropriate examination", "Observations, perfusion, hydration, breathing, and responsiveness", "examination", ["examine", "capillary refill"]),
      check("investigations", "Explains selective age- and severity-appropriate tests", "Tests guided by appearance, age, and suspected source", "examination", ["urine test", "blood test"]),
    ],
    replyRules: [
      { keys: ["my name is", "introduce myself", "consent"], text: "I am Sam's parent. I am worried because the fever is higher today." },
      { keys: ["when did the fever", "how high", "temperature", "cough", "rash", "pain"], text: "The fever started yesterday. There is a runny nose, but I have not seen a rash or breathing problem." },
      { keys: ["wet nappies", "urine output", "fluids", "drinking", "feeding", "vomiting"], text: "They are drinking less than usual and have had fewer wet nappies, but they are still taking small sips." },
      { keys: ["non-blanching rash", "breathing difficulty", "seizure", "difficult to wake", "responsive"], text: "There has been no seizure or unusual rash. They are quieter but wake when I speak to them." },
      { keys: ["examine", "capillary refill", "hydration", "breathing", "observations"], text: "Yes, you can check their breathing, temperature, and hydration. I will stay with them." },
      { keys: ["urine test", "blood test", "investigation", "tests"], text: "I understand you will decide on tests after checking how unwell they are." },
    ],
    fallbackReply: "Could you ask about the fever, drinking, or how alert my child has been?",
  },
  {
    id: "bronchiolitis",
    subject: "Pediatrics",
    title: "Infant bronchiolitis assessment",
    shortTitle: "Bronchiolitis",
    icon: "wind",
    durationMinutes: 8,
    level: "Intermediate",
    brief:
      "A caregiver reports cough and noisy breathing in a 5-month-old. Assess respiratory effort, feeding, hydration, and risk.",
    patientOpening: "My baby has had a cold and is coughing and breathing noisily.",
    checklist: [
      check("opening", "Introduces self and supports the caregiver", "Identity, consent, and caregiver concern", "communication", ["introduce", "consent"]),
      check("respiratory-history", "Characterizes the respiratory illness", "Coryza, cough, breathing difficulty, onset, and progression", "history", ["cough", "breathing"]),
      check("feeding", "Assesses feeding and hydration", "Intake, wet nappies, tiring, and vomiting", "history", ["feeding", "wet nappies"]),
      check("risk", "Reviews risk factors and acute danger signs", "Prematurity, chronic disease, apnea, cyanosis, and poor feeding", "reasoning", ["premature", "apnea"]),
      check("examination", "Explains focused respiratory and hydration assessment", "Work of breathing, oxygen saturation, hydration, and observations", "examination", ["oxygen saturation", "work of breathing"]),
      check("investigations", "Explains selective investigation and escalation", "Clinical diagnosis, selective tests, and supportive review", "examination", ["clinical diagnosis", "investigation"]),
    ],
    replyRules: [
      { keys: ["my name is", "introduce myself", "consent"], text: "I am the baby's parent. I am worried about the noisy breathing." },
      { keys: ["cough", "breathing", "wheeze", "cold", "when did"], text: "The cold started four days ago. The cough and breathing have become worse since last night." },
      { keys: ["feeding", "wet nappies", "drinking", "vomiting", "intake"], text: "The baby is taking about half the usual feeds and has had fewer wet nappies today." },
      { keys: ["premature", "apnea", "blue", "cyanosis", "stopped breathing", "chronic disease"], text: "The baby was born at term and has no long-term illness. I have not seen a pause in breathing or blue lips." },
      { keys: ["oxygen saturation", "work of breathing", "examine", "listen to the chest", "observations"], text: "Yes, please check the baby's breathing and oxygen. I will hold them if that helps." },
      { keys: ["clinical diagnosis", "chest x ray", "blood test", "investigation", "tests"], text: "I understand this is often diagnosed by examination and that tests are only needed in some cases." },
    ],
    fallbackReply: "Could you ask about the baby's breathing, feeds, or wet nappies?",
  },
  {
    id: "early-pregnancy-bleeding",
    subject: "Obstetrics and Gynecology",
    title: "Early-pregnancy bleeding",
    shortTitle: "Early pregnancy",
    icon: "baby",
    durationMinutes: 8,
    level: "Advanced",
    brief:
      "A patient with a positive pregnancy test has vaginal bleeding and one-sided lower-abdominal pain. Assess for urgent complications.",
    patientOpening: "I had a positive pregnancy test and now I have bleeding and pain on one side.",
    checklist: [
      check("opening", "Introduces self, offers privacy, and gains consent", "Respectful communication and permission", "communication", ["introduce", "consent"]),
      check("bleeding-history", "Characterizes bleeding, gestation, and pain", "Amount, onset, last menstrual period, and pain", "history", ["bleeding", "last menstrual period"]),
      check("pregnancy-history", "Reviews pregnancy and ectopic risk history", "Prior pregnancies, ectopic pregnancy, fertility treatment, and contraception", "history", ["previous pregnancy", "ectopic"]),
      check("red-flags", "Screens for haemodynamic compromise and ectopic warning signs", "Collapse, shoulder-tip pain, severe pain, and dizziness", "reasoning", ["collapse", "shoulder tip"]),
      check("examination", "Explains urgent focused examination", "Observations, abdominal assessment, and chaperoned examination if indicated", "examination", ["abdominal examination", "chaperone"]),
      check("investigations", "Explains pregnancy-related investigations", "Pregnancy testing, blood group, serial hCG, and ultrasound as indicated", "examination", ["hcg", "ultrasound"]),
    ],
    replyRules: [
      { keys: ["my name is", "introduce myself", "consent", "privacy"], text: "Thank you. I am frightened because I thought the pregnancy was going well." },
      { keys: ["bleeding", "how much blood", "last menstrual period", "when was your last period", "pain"], text: "My last period was about six weeks ago. The bleeding is light, but the pain is on the right side." },
      { keys: ["previous pregnancy", "ectopic", "fertility treatment", "contraception", "miscarriage"], text: "This is my second pregnancy. I have never had an ectopic pregnancy or fertility treatment." },
      { keys: ["collapse", "shoulder tip", "dizzy", "faint", "severe pain"], text: "I feel a little dizzy when I stand, but I have not fainted or had shoulder pain." },
      { keys: ["abdominal examination", "examine", "chaperone", "observations"], text: "You can check my observations and examine my abdomen. I would like a chaperone for any intimate examination." },
      { keys: ["hcg", "ultrasound", "blood group", "pregnancy test", "investigation"], text: "I understand you may check my pregnancy hormone levels and arrange an ultrasound." },
    ],
    fallbackReply: "Could you ask me how much bleeding there is or whether I feel faint?",
  },
  {
    id: "anaphylaxis",
    subject: "Emergency Medicine",
    title: "Anaphylaxis recognition and response",
    shortTitle: "Anaphylaxis",
    icon: "heart-pulse",
    durationMinutes: 8,
    level: "Advanced",
    brief:
      "A 26-year-old develops hives, lip swelling, wheeze, and dizziness after eating. Prioritize recognition and emergency escalation.",
    patientOpening: "My lips are swelling and I am finding it hard to breathe after eating.",
    checklist: [
      check("opening", "Communicates calmly and calls for immediate help", "Clear explanation and team coordination", "communication", ["introduce", "call for help"]),
      check("exposure", "Establishes likely trigger and timing", "Food, medicine, sting, exposure, and onset", "history", ["what did you eat", "trigger"]),
      check("symptoms", "Recognizes rapidly developing multisystem symptoms", "Airway swelling, wheeze, rash, dizziness, and gastrointestinal symptoms", "history", ["lip swelling", "wheeze"]),
      check("risk", "Recognizes anaphylaxis and need for immediate emergency escalation", "Known allergy, prior reaction, airway symptoms, and emergency response", "reasoning", ["allergy", "previous reaction"]),
      check("examination", "Explains immediate ABC assessment", "Airway, breathing, circulation, observations, and monitoring", "examination", ["abc assessment", "airway"]),
      check("investigations", "Explains tests must not delay protocol-led emergency care", "No investigation should delay immediate local-protocol care", "examination", ["local protocol", "do not delay"]),
    ],
    replyRules: [
      { keys: ["my name is", "introduce myself", "call for help"], text: "I am scared. My lips feel swollen and I am struggling to breathe." },
      { keys: ["what did you eat", "what were you exposed", "trigger", "when did it start"], text: "I ate a dessert with nuts about fifteen minutes ago, and the symptoms came on quickly." },
      { keys: ["lip swelling", "wheeze", "rash", "dizzy", "vomit", "breathing"], text: "I have itchy raised patches, swollen lips, wheezing, and feel light-headed." },
      { keys: ["allergy", "previous reaction", "epipen", "asthma", "medication"], text: "I have a nut allergy and had a milder reaction once before. I also have asthma." },
      { keys: ["abc assessment", "airway", "examine", "observations", "oxygen"], text: "Please do what you need to check my airway and breathing. I feel faint." },
      { keys: ["local protocol", "do not delay", "investigation", "tryptase", "treatment"], text: "I understand you need to act immediately and not wait for tests before treating me." },
    ],
    fallbackReply: "I am finding it hard to breathe. Please get help.",
  },
];

const sessions = new Map<string, PracticeSessionState>();

export function listStations(): PublicStation[] {
  return stations.map(stripRules);
}

export function listStationLibrary() {
  return buildStationLibrary(stations);
}

export function getStation(id: string): PublicStation | undefined {
  const station = stations.find((item) => item.id === id);
  return station ? stripRules(station) : undefined;
}

export function createSession(stationId: string, rubricVersion: "legacy-v1" | "clinical-v2" = "legacy-v1"): PracticeSessionState | undefined {
  const station = stations.find((item) => item.id === stationId);
  if (!station) return undefined;

  const session: PracticeSessionState = {
    id: randomUUID(),
    station,
    startedAt: new Date(),
    aiMode: "practice",
    messages: [
      {
        id: randomUUID(),
        role: "patient",
        content: station.patientOpening,
        createdAt: new Date(),
      },
    ],
    coveredChecklistIds: new Set(),
    rubricVersion,
    performedActions: new Set(),
  };
  sessions.set(session.id, session);
  return session;
}

export function getSession(id: string): PracticeSessionState | undefined {
  return sessions.get(id);
}

export function serializeSession(session: PracticeSessionState) {
  return {
    id: session.id,
    station: stripRules(session.station),
    startedAt: session.startedAt,
    aiMode: session.aiMode,
    messages: session.messages,
    coveredChecklistIds: Array.from(session.coveredChecklistIds),
    rubricVersion: session.rubricVersion,
  };
}

export function answerPatient(
  session: PracticeSessionState,
  learnerText: string,
  actionId?: string,
): { message: PracticeMessage; coveredChecklistIds: string[] } {
  if (session.completedResult) throw new Error("Session is already completed");
  const assessment = assessmentFor(session.station);
  const action = actionId ? assessment.actions.find(item => item.id === actionId) : undefined;
  if (actionId && !action) throw new Error("Unknown clinical action");
  const text = action?.kind === "question" ? action.label.replace(/^Ask: /, "") : learnerText;
  const learnerMessage: PracticeMessage = {
    id: randomUUID(),
    role: "learner",
    content: action?.label ?? learnerText,
    createdAt: new Date(),
  };
  session.messages.push(learnerMessage);

  const matches = findChecklistMatches(session.station, text);
  if (session.rubricVersion === "legacy-v1") {
    matches.forEach(id => session.coveredChecklistIds.add(id));
  } else {
    if (!action || action.kind === "question") {
      matches.forEach(id => {
        if (assessment.criteria.some(item => item.id === `history-${id}`)) session.coveredChecklistIds.add(`history-${id}`);
      });
      if (action?.id.startsWith("question-history-")) {
        const criterionId = action.id.slice("question-".length);
        if (assessment.criteria.some(item => item.id === criterionId && item.category === "history")) session.coveredChecklistIds.add(criterionId);
      }
    }
    // Non-history decisions must be explicit structured actions or exact authored
    // statements. Keywords in a question are not an order, finding or diagnosis.
    const explicit = action ?? assessment.actions.find(item => item.kind !== "question" && normalizeClinicalText(item.label) === normalizeClinicalText(text));
    if (explicit) {
      session.performedActions.add(explicit.id);
      if (assessment.criteria.some(item => item.id === explicit.id)) session.coveredChecklistIds.add(explicit.id);
    }
  }

  const matched = findBestReplyRule(session.station, text);
  const patientMessage: PracticeMessage = {
    id: randomUUID(),
    role: "patient",
    content: session.rubricVersion === "clinical-v2" && action && action.kind !== "question"
      ? `Clinical decision recorded: ${action.label}. No new examination findings or test results are supplied by this action.`
      : matched?.text ?? session.station.fallbackReply,
    createdAt: new Date(),
  };
  session.messages.push(patientMessage);

  return {
    message: patientMessage,
    coveredChecklistIds: Array.from(session.coveredChecklistIds),
  };
}

export function completeSession(session: PracticeSessionState) {
  session.completedResult ??= buildCompletedSession(session);
  return session.completedResult;
}

function buildCompletedSession(session: PracticeSessionState) {
  const checklist = session.station.checklist;
  const clinical = session.rubricVersion === "clinical-v2" ? evaluateClinical(session.station, session.coveredChecklistIds, session.performedActions) : undefined;
  const scoreBreakdown = clinical?.scoreBreakdown ?? buildScoreBreakdown(session);
  const score = scoreBreakdown.reduce((total, item) => total + item.score, 0);
  const grade = clinical?.criticalErrors.length ? "Safety review required" : score >= 80 ? "Strong pass" : score >= 60 ? "Pass" : "Keep practicing";
  const feedback = checklist.map((item) => {
    const covered = session.coveredChecklistIds.has(item.id);
    return {
      checklistId: item.id,
      label: item.label,
      status: covered ? ("covered" as const) : ("missed" as const),
      coaching: covered
        ? `You addressed this ${item.category} domain. Keep the question focused and reflect the answer back when helpful.`
        : `Try asking about ${item.hint.toLowerCase()} before moving to the next part of the station.`,
    };
  });

  return {
    sessionId: session.id,
    station: stripRules(session.station),
    score,
    grade,
    summary:
      score >= 80
        ? "You balanced communication, information gathering, reasoning, and examination technique well."
        : score >= 60
          ? "You made a solid start. Use the domain scores to choose one or two habits for your next run."
          : "Keep practicing a systematic approach. Start with a clear opening, then make your reasoning and examination plan explicit.",
    feedback,
    scoreBreakdown,
    examinerNote:
      "This is a zero-cost local OSCE simulator. The patient follows scripted clinical scenarios and the score is an educational guide, not a validated clinical assessment.",
    aiMode: "practice" as const,
    rubricVersion: session.rubricVersion,
    completedAt: new Date().toISOString(),
    elapsedSeconds: Math.min(session.station.durationMinutes * 60, Math.max(0, Math.floor((Date.now() - session.startedAt.getTime()) / 1000))),
    ...(clinical ?? {}),
    ...(clinical?.criticalErrors.length ? { summary: "Review the critical omissions and inappropriate decisions before progressing. The numerical score is formative and does not override the safety concerns listed below." } : {}),
  };
}

function stripRules(station: Station): PublicStation {
  const { replyRules: _replyRules, fallbackReply: _fallbackReply, checklist, ...publicStation } = station;
  return {
    ...publicStation,
    assessment: assessmentFor(station),
    checklist: checklist.map(({ keys: _keys, ...item }) => item),
  };
}

function findChecklistMatches(station: Station, text: string): string[] {
  const normalized = normalizeClinicalText(text);
  if (station.id === "chest-pain") {
    return findChestPainChecklistMatches(normalized);
  }

  return findOtherStationChecklistMatches(station.id, normalized);
}

function findOtherStationChecklistMatches(
  stationId: string,
  normalized: string,
): string[] {
  const has = (keys: string[]) =>
    keys.some((key) =>
      clinicalKeyMatches(normalized, normalizeClinicalText(key)),
    );
  const matched: string[] = [];
  const add = (id: string, condition: boolean) => {
    if (condition) matched.push(id);
  };

  const stationIntents = stationChecklistIntents[stationId];
  if (stationIntents) {
    return Object.entries(stationIntents)
      .filter(([, keys]) => has(keys))
      .map(([id]) => id);
  }

  switch (stationId) {
    case "asthma": {
      add(
        "identity",
        has(["my name is", "introduce myself", "confirm your name", "what is your name", "consent", "permission", "comfortable"]),
      );
      add(
        "pattern",
        has([
          "when did the breathlessness start",
          "when did the wheezing start",
          "when did the attacks start",
          "how often do the attacks happen",
          "how often do your attacks happen",
          "how often are you getting attacks",
          "how often does it happen",
          "how frequently",
          "how long does an attack last",
          "how long do attacks last",
          "onset",
          "at night",
          "wake you at night",
          "day or night",
          "pattern of the attacks",
          "frequency of attacks",
        ]),
      );
      add(
        "symptoms",
        has(["wheez", "wheezing", "cough", "tight chest", "chest tightness", "short of breath", "breathless", "breathlessness"]),
      );
      add(
        "triggers",
        has(["trigger", "dust", "pollen", "exercise", "cold air", "smoke", "allerg", "what brings on"]),
      );
      add(
        "severity",
        has([
          "how severe",
          "hospital",
          "admitted",
          "admission",
          "emergency",
          "speak in full sentences",
          "too breathless to speak",
          "severe attack",
          "intensive care",
        ]),
      );
      add(
        "treatment",
        has([
          "inhaler",
          "reliever",
          "preventer",
          "salbutamol",
          "steroid",
          "medication",
          "medicine",
          "asthma medication",
          "asthma medicine",
          "inhaler technique",
          "how do you use your inhaler",
          "adherence",
          "asthma action plan",
        ]),
      );
      break;
    }
    case "stable-angina": {
      const painContext = has(["chest pain", "chest tightness", "chest discomfort", "angina", "pain"]);
      add(
        "identity",
        has(["my name is", "introduce myself", "confirm your name", "what is your name", "consent", "permission", "comfortable"]),
      );
      add(
        "symptom-analysis",
        has([
          "where is the pain",
          "where exactly does it hurt",
          "site of the pain",
          "location of the pain",
          "describe the pain",
          "what does it feel like",
          "what is it like",
          "how severe",
          "how bad",
          "out of ten",
          "when does the pain start",
          "when did the pain start",
          "how long does it last",
          "what brings it on",
          "what makes it worse",
          "what makes it better",
          "does it radiate",
          "does it spread",
          "does it travel",
          "does it settle with rest",
          "relieved by rest",
        ]) ||
          (painContext && has(["when", "where", "site", "location", "duration", "severity", "radiat", "spread", "travel", "worse", "better", "reliev", "trigger", "brings on", "brought on", "activity", "walk", "exercise"])),
      );
      add(
        "associated",
        has([
          "short of breath",
          "breathless",
          "breathlessness",
          "faint",
          "syncope",
          "palpitation",
          "sweat",
          "nausea",
          "pain at rest",
          "chest pain at rest",
          "associated symptoms",
        ]),
      );
      add(
        "risk",
        has([
          "smok",
          "tobacco",
          "diabet",
          "cholesterol",
          "high blood pressure",
          "hypertension",
          "family history",
          "heart disease",
          "heart attack in the family",
          "cardiovascular risk",
          "medications for your heart",
          "heart medication",
          "medication",
          "allergies",
          "medical history",
          "past medical",
          "previous heart disease",
        ]),
      );
      add(
        "reasoning",
        has([
          "likely diagnosis",
          "what do you think is happening",
          "differential",
          "possible cause",
          "ecg",
          "electrocardiogram",
          "investigation",
          "blood test",
          "refer",
          "referral",
          "safety net",
          "what should i do if",
          "urgent plan",
          "management plan",
        ]),
      );
      add(
        "examination",
        has([
          "examination",
          "examine",
          "check your pulse",
          "check your blood pressure",
          "vital signs",
          "observations",
          "listen to your heart",
          "cardiovascular exam",
          "heart sounds",
        ]),
      );
      break;
    }
    case "abdominal-pain": {
      const painContext = has(["abdominal pain", "stomach pain", "tummy pain", "belly pain", "pain", "ache"]);
      add(
        "identity",
        has(["my name is", "introduce myself", "confirm your name", "what is your name", "consent", "permission", "comfortable"]),
      );
      add(
        "pain",
        has([
          "where is the pain",
          "where did the pain start",
          "where exactly does it hurt",
          "site of the pain",
          "location of the pain",
          "when did the pain start",
          "when did it begin",
          "describe the pain",
          "what does the pain feel like",
          "character of the pain",
          "does it radiate",
          "does it move",
          "does it spread",
          "how severe",
          "out of ten",
          "pain score",
        ]) ||
          (painContext && has(["where", "site", "location", "when", "onset", "character", "radiat", "spread", "severity", "scale", "move", "how long"])),
      );
      add(
        "associated",
        has([
          "nausea",
          "vomit",
          "bowel",
          "stool",
          "diarrh",
          "constipat",
          "urine",
          "urination",
          "passing urine",
          "fever",
          "appetite",
          "loss of appetite",
          "gastrointestinal symptoms",
          "urinary symptoms",
        ]),
      );
      add(
        "red-flags",
        has([
          "bleeding",
          "blood in your stool",
          "pregnant",
          "could you be pregnant",
          "possibility of pregnancy",
          "collapse",
          "faint",
          "getting worse",
          "worsening",
          "severe pain",
          "red flag",
        ]),
      );
      add(
        "background",
        has([
          "medical history",
          "past medical",
          "previous illness",
          "previous surgery",
          "surgical history",
          "operations",
          "medical problems",
          "medical conditions",
          "medication",
          "medicines",
          "allerg",
        ]),
      );
      add(
        "examination",
        has([
          "examine your abdomen",
          "abdominal examination",
          "examine your tummy",
          "palpate your abdomen",
          "check your vital signs",
          "blood pressure",
          "urine dip",
          "urine test",
          "blood test",
          "ultrasound",
          "ct scan",
          "imaging",
          "urgent assessment",
          "safety net",
        ]),
      );
      break;
    }
    case "diabetes-counselling": {
      add(
        "opening",
        has([
          "my name is",
          "introduce myself",
          "what worries you",
          "what concerns you",
          "what are you worried about",
          "how do you feel",
          "what were you expecting",
          "what matters most to you",
          "is it okay if",
          "consent",
          "permission",
        ]),
      );
      add(
        "understanding",
        has([
          "what do you understand about diabetes",
          "what does diabetes mean",
          "what does the diagnosis mean",
          "what have you been told",
          "explain type 2 diabetes",
          "high blood sugar",
          "blood glucose level",
          "do you have any questions about diabetes",
        ]),
      );
      add(
        "lifestyle",
        has([
          "diet",
          "food",
          "what do you eat",
          "eating habits",
          "exercise",
          "physical activity",
          "how active",
          "weight",
          "healthy goal",
          "lifestyle change",
          "takeaway",
        ]),
      );
      add(
        "medication",
        has([
          "metformin",
          "diabetes medication",
          "diabetes medicine",
          "tablets",
          "medications",
          "medication",
          "monitor blood glucose",
          "check your blood sugar",
          "glucose monitoring",
          "hba1c",
          "taking your medication",
          "follow up",
        ]),
      );
      add(
        "safety",
        has([
          "hypoglyc",
          "hyperglyc",
          "low blood sugar",
          "high blood sugar symptoms",
          "thirst",
          "passing urine",
          "sick day",
          "when should i seek help",
          "warning signs",
          "emergency symptoms",
          "driving with diabetes",
        ]),
      );
      add(
        "review",
        has([
          "foot check",
          "foot checks",
          "feet check",
          "feet last checked",
          "feet checked",
          "eye test",
          "eye screening",
          "eyes last checked",
          "retinal screening",
          "kidney check",
          "kidney function",
          "complication screening",
          "annual review",
          "diabetes review",
          "blood pressure check",
          "examine your feet",
          "follow up review",
        ]),
      );
      break;
    }
    case "antenatal-examination": {
      add(
        "consent",
        has(["my name is", "introduce myself", "confirm your name", "consent", "permission", "chaperone", "comfortable", "is it okay if"]),
      );
      add(
        "gestation",
        has([
          "how many weeks pregnant",
          "how far along",
          "gestation",
          "last menstrual period",
          "lmp",
          "due date",
          "when is your baby due",
          "baby moving normally",
          "fetal movements",
          "vaginal bleeding",
          "abdominal pain",
          "pregnancy symptoms",
        ]),
      );
      add(
        "obstetric",
        has([
          "previous pregnancies",
          "previous pregnancy",
          "how many pregnancies",
          "previous deliveries",
          "previous birth",
          "miscarriage",
          "obstetric history",
          "medical history",
          "medical problems",
          "medical conditions",
          "diabetes in pregnancy",
          "high blood pressure in pregnancy",
          "medication",
          "medicines",
        ]),
      );
      add(
        "danger-signs",
        has([
          "severe headache",
          "headache",
          "blurred vision",
          "visual symptoms",
          "vision changes",
          "sudden swelling",
          "reduced fetal movement",
          "reduced baby movements",
          "baby stopped moving",
          "danger signs",
          "urgent symptoms",
        ]),
      );
      add(
        "examination",
        has([
          "antenatal examination",
          "examine your abdomen",
          "abdominal examination",
          "check your blood pressure",
          "urine test",
          "urinalysis",
          "fundal height",
          "fetal lie",
          "presentation",
          "listen to the fetal heart",
          "listen to baby's heartbeat",
          "check the baby's heartbeat",
          "palpate your abdomen",
        ]),
      );
      add(
        "plan",
        has([
          "summarize the findings",
          "summarise the findings",
          "follow up",
          "next appointment",
          "iron supplement",
          "supplements",
          "folic acid",
          "vaccination",
          "vaccine",
          "when should i return",
          "when to seek help",
          "tests during pregnancy",
          "plan for your pregnancy",
        ]),
      );
      break;
    }
  }
  return matched;
}

function findChestPainChecklistMatches(normalized: string): string[] {
  const matches: string[] = [];
  const has = (keys: string[]) =>
    keys.some((key) => clinicalKeyMatches(normalized, normalizeClinicalText(key)));
  const hasPainContext = has([
    "pain",
    "ache",
    "discomfort",
    "tightness",
    "pressure",
    "chest",
    "episode",
    "attack",
  ]);

  if (
    has([
      "introduce myself",
      "my name is",
      "what is your name",
      "may i have your name",
      "confirm your name",
      "who am i speaking to",
      "consent",
      "permission",
      "is it okay if i",
      "is it alright if i",
      "are you comfortable",
    ])
  ) {
    matches.push("identity");
  }

  if (
    has([
      "when did it start",
      "when did it begin",
      "when did this start",
      "when did this begin",
      "what time did it start",
      "onset",
      "started",
      "began",
      "how long does it last",
      "how long has it lasted",
      "duration",
      "how often",
      "frequency",
      "timing",
      "where is the pain",
      "where exactly does it hurt",
      "where is it located",
      "site of the pain",
      "location of the pain",
      "where is the discomfort",
      "where is it",
    ]) ||
    (hasPainContext && has(["when", "where", "site", "location", "how long", "last"]))
  ) {
    matches.push("onset");
  }

  if (
    has([
      "describe the pain",
      "what does the pain feel like",
      "what is the pain like",
      "character of the pain",
      "nature of the pain",
      "quality of the pain",
      "crushing",
      "stabbing",
      "burning",
      "tightness",
      "tight chest",
      "how severe",
      "how bad",
      "rate the pain",
      "pain score",
      "out of ten",
      "severity",
      "does it radiate",
      "does it spread",
      "where does it travel",
      "does it go to",
      "go to my arm",
      "go to your arm",
      "go to the jaw",
      "move into the arm",
      "what makes it worse",
      "what makes it better",
      "aggravating",
      "relieving",
      "provoked",
      "eased by",
    ]) ||
    (hasPainContext && has(["describe", "character", "nature", "quality", "severity", "scale", "radiat", "spread", "travel", "worse", "better"]))
  ) {
    matches.push("character");
  }

  if (
    has([
      "short of breath",
      "breathless",
      "breathlessness",
      "sweat",
      "sweating",
      "diaphoresis",
      "nausea",
      "vomit",
      "dizziness",
      "palpitation",
      "faint",
      "syncope",
    ]) ||
    (hasPainContext && has(["other symptoms", "associated symptoms", "anything else"]))
  ) {
    matches.push("associated");
  }

  if (
    has([
      "smoke",
      "smoking",
      "tobacco",
      "cigarette",
      "diabetes",
      "hypertension",
      "high blood pressure",
      "cholesterol",
      "family history",
      "heart disease",
      "cardiovascular risk",
      "previous heart attack",
      "previous stroke",
    ])
  ) {
    matches.push("risk");
  }

  const hasSpecificPlanSignal = has([
    "ecg",
    "electrocardiogram",
    "12 lead",
    "heart tracing",
    "examine your chest",
    "examine the chest",
    "chest examination",
    "chest exam",
    "auscultate",
    "vital signs",
    "observations",
    "investigation",
    "investigations",
    "blood test",
  ]);
  const hasClinicalPlanContext =
    hasPainContext &&
    has(["what will you do next", "next step", "next steps", "safety net", "urgent", "emergency", "plan", "summary"]);
  if (hasSpecificPlanSignal || hasClinicalPlanContext) {
    matches.push("plan");
  }

  return matches;
}

function findBestReplyRule(
  station: Station,
  text: string,
): Station["replyRules"][number] | undefined {
  const normalized = normalizeClinicalText(text);
  return station.replyRules
    .map((rule, index) => {
      const matchedKeys = rule.keys
        .map(normalizeClinicalText)
        .filter((key) => clinicalKeyMatches(normalized, key));
      const score = matchedKeys.reduce(
        (total, key) => total + key.split(" ").length * 10 + key.length,
        0,
      );
      return { rule, index, score };
    })
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)[0]?.rule;
}

function normalizeClinicalText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function clinicalKeyMatches(text: string, key: string): boolean {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (key.includes(" ")) {
    return new RegExp(`(?:^|\\s)${escapedKey}(?=\\s|$)`).test(text);
  }
  return new RegExp(`(?:^|\\s)${escapedKey}[a-z0-9]*(?=\\s|$)`).test(text);
}

function buildScoreBreakdown(session: PracticeSessionState) {
  const scoreFor = (category: ScoreCategory) => {
    const items = session.station.checklist.filter((item) => item.category === category);
    if (items.length === 0) return 0;
    const completed = items.filter((item) =>
      session.coveredChecklistIds.has(item.id),
    ).length;
    return Math.round((completed / items.length) * 25);
  };
  const communicationScore = scoreFor("communication");
  const historyScore = scoreFor("history");
  const reasoningScore = scoreFor("reasoning");
  const examinationScore = scoreFor("examination");
  return [
    {
      category: "communication" as const,
      label: "Communication",
      score: communicationScore,
      maxScore: 25,
      comment: communicationComment(communicationScore),
    },
    {
      category: "history" as const,
      label: "History taking",
      score: historyScore,
      maxScore: 25,
      comment:
        historyScore === 25
          ? "You explored the main history domains."
          : "Cover the core symptom, background, and context questions before moving on.",
    },
    {
      category: "reasoning" as const,
      label: "Clinical reasoning",
      score: reasoningScore,
      maxScore: 25,
      comment: reasoningComment(reasoningScore),
    },
    {
      category: "examination" as const,
      label: "Examination technique",
      score: examinationScore,
      maxScore: 25,
      comment: examinationComment(examinationScore),
    },
  ];
}

function communicationComment(score: number): string {
  if (score >= 20) return "You created a clear, respectful structure for the conversation.";
  if (score >= 12) return "Your opening had some patient-centred elements; make consent and concerns more explicit.";
  return "Start with your introduction, consent, agenda, and the patient's main concern.";
}

function reasoningComment(score: number): string {
  if (score >= 20) return "You made your risk assessment, investigation, and plan visible.";
  if (score >= 12) return "Add a brief differential, red flags, and a clear next-step plan.";
  return "Say what you are concerned about, what you would investigate, and when you would escalate.";
}

function examinationComment(score: number): string {
  if (score >= 20) return "You described a safe, focused examination with appropriate technique.";
  if (score >= 12) return "Name the key observations, vital signs, and examination steps you would perform.";
  return "Explain the examination before doing it and state the focused technique and safety checks.";
}