export interface Flashcard { id: string; deck: string; front: string; back: string }

export const FLASH_DECKS = [
  { id: 'cardio', title: 'Cardiology essentials', subject: 'Medicine' },
  { id: 'resp', title: 'Respiratory', subject: 'Medicine' },
  { id: 'surg', title: 'Acute surgery', subject: 'Surgery' },
  { id: 'paeds', title: 'Paediatric red flags', subject: 'Paediatrics' },
  { id: 'obgyn', title: 'Obstetrics and gynaecology', subject: 'Obstetrics and Gynaecology' },
  { id: 'psych', title: 'Psychiatry and risk', subject: 'Psychiatry' },
  { id: 'comms', title: 'OSCE communication', subject: 'Clinical skills' },
] as const;

export const FLASHCARDS: Flashcard[] = [
  { id: 'fc-cardio-1', deck: 'cardio', front: 'Which features in a chest pain history raise concern for acute coronary syndrome?', back: 'Central, pressure-like pain radiating to arm, jaw or neck; associated sweating, nausea or breathlessness; onset at rest or with exertion; cardiovascular risk factors such as smoking, diabetes, hypertension and family history.' },
  { id: 'fc-cardio-2', deck: 'cardio', front: 'What is the first investigation in suspected acute coronary syndrome?', back: 'A 12-lead ECG, ideally within 10 minutes of arrival, interpreted alongside the clinical picture and serial troponin per local protocol.' },
  { id: 'fc-cardio-3', deck: 'cardio', front: 'Name three life-threatening causes of chest pain to consider early.', back: 'Acute coronary syndrome, aortic dissection and pulmonary embolism. Tension pneumothorax and oesophageal rupture are also important.' },
  { id: 'fc-cardio-4', deck: 'cardio', front: 'Which pain features point towards aortic dissection?', back: 'Abrupt, severe, tearing pain radiating to the back, with possible pulse or blood pressure differences between arms and new neurological signs.' },
  { id: 'fc-resp-1', deck: 'resp', front: 'Features of a severe asthma exacerbation in adults?', back: 'Unable to complete sentences, raised respiratory and heart rate, reduced peak flow. Silent chest, cyanosis, exhaustion or confusion indicate life-threatening asthma.' },
  { id: 'fc-resp-2', deck: 'resp', front: 'Key history points in suspected pulmonary embolism?', back: 'Sudden breathlessness, pleuritic pain, haemoptysis, recent immobility or surgery, malignancy, previous clot, hormonal therapy, pregnancy or recent long travel.' },
  { id: 'fc-resp-3', deck: 'resp', front: 'What should you ask in a smoking history?', back: 'Age started, amount per day, duration, pack-year estimate, current status, previous quit attempts and readiness to stop, then offer support.' },
  { id: 'fc-surg-1', deck: 'surg', front: 'Classic migration of pain in appendicitis?', back: 'Periumbilical pain that moves to the right iliac fossa, often with anorexia, nausea and low-grade fever.' },
  { id: 'fc-surg-2', deck: 'surg', front: 'What must be checked in any person of reproductive age with lower abdominal pain?', back: 'Pregnancy status, to identify possible ectopic pregnancy before other diagnoses are assumed.' },
  { id: 'fc-surg-3', deck: 'surg', front: 'Signs of peritonism on examination?', back: 'Guarding, rigidity, rebound or percussion tenderness and pain on movement or coughing.' },
  { id: 'fc-paeds-1', deck: 'paeds', front: 'Red flags in a febrile child?', back: 'Non-blanching rash, reduced responsiveness, pale or mottled skin, grunting, marked work of breathing, reduced fluid intake or urine output, and bulging fontanelle in infants.' },
  { id: 'fc-paeds-2', deck: 'paeds', front: 'How should you take a history in paediatrics?', back: 'Address both carer and child where appropriate, cover birth, feeding, development, immunisations, social context and safeguarding, and ask about carer concerns.' },
  { id: 'fc-paeds-3', deck: 'paeds', front: 'What does safety-netting for a febrile child include?', back: 'Clear signs that should prompt urgent review, how to seek help, expected course and a follow-up plan, checking the carer understands.' },
  { id: 'fc-obgyn-1', deck: 'obgyn', front: 'Classic triad that should prompt urgent assessment for ectopic pregnancy?', back: 'Amenorrhoea, abdominal or pelvic pain, and vaginal bleeding, particularly with shoulder-tip pain, dizziness or collapse.' },
  { id: 'fc-obgyn-2', deck: 'obgyn', front: 'Symptoms of pre-eclampsia to ask about?', back: 'Headache, visual disturbance, epigastric or right upper quadrant pain, vomiting and sudden swelling of face, hands or feet.' },
  { id: 'fc-obgyn-3', deck: 'obgyn', front: 'Core items in a gynaecological history?', back: 'Menstrual history, last menstrual period, contraception, sexual history with consent, cervical screening, obstetric history and possibility of pregnancy.' },
  { id: 'fc-psych-1', deck: 'psych', front: 'Areas covered in a suicide risk assessment?', back: 'Current thoughts, plans and intent, access to means, previous attempts, protective factors, supports, substance use and willingness to engage with help.' },
  { id: 'fc-psych-2', deck: 'psych', front: 'Core features of a depressive episode?', back: 'Persistent low mood, loss of interest or pleasure, and reduced energy, with sleep, appetite, concentration and self-worth changes.' },
  { id: 'fc-psych-3', deck: 'psych', front: 'How do you ask about suicidal thoughts sensitively?', back: 'Ask directly and calmly, normalise the question, listen without judgement, and explain that asking does not increase risk.' },
  { id: 'fc-comms-1', deck: 'comms', front: 'What should an OSCE introduction include?', back: 'Hand hygiene, your name and role, confirming patient identity, explaining the purpose of the encounter and gaining consent.' },
  { id: 'fc-comms-2', deck: 'comms', front: 'What is ICE?', back: 'Ideas, Concerns and Expectations: the patient\u2019s view of what is happening, what worries them and what they hope will happen.' },
  { id: 'fc-comms-3', deck: 'comms', front: 'Structure of the SPIKES approach to breaking bad news?', back: 'Setting, Perception, Invitation, Knowledge, Emotions with empathy, and Strategy with summary.' },
  { id: 'fc-comms-4', deck: 'comms', front: 'Why summarise during a history?', back: 'It checks accuracy, shows active listening, invites correction and creates a clear transition to the next section.' },
];
