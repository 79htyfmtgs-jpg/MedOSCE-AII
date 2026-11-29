export interface ClinicalCase {
  id: string;
  title: string;
  subject: string;
  difficulty: 'Foundation' | 'Intermediate' | 'Advanced';
  demographics: string;
  chiefComplaint: string;
  history: string[];
  examination: string[];
  investigations: string[];
  differentials: string[];
  diagnosis: string;
  management: string[];
  learningPoints: string[];
}

/** Authored educational vignettes. Investigation results are not fabricated. */
export const CASES: ClinicalCase[] = [
  {
    id: 'case-chest-pain', title: 'Crushing chest pain at rest', subject: 'Medicine', difficulty: 'Intermediate',
    demographics: 'Man in his late fifties, office manager, smoker',
    chiefComplaint: 'Central chest pressure for the past half hour',
    history: ['Pain started at rest, central and heavy, spreading to the left arm and jaw', 'Associated sweating and nausea; mild breathlessness', 'Background of hypertension and type 2 diabetes; father had a heart attack in his fifties', 'Smokes daily for many years; no recent travel or immobility'],
    examination: ['Appears clammy and anxious', 'Heart sounds normal, no added sounds; chest clear', 'Radial pulses equal bilaterally; no calf tenderness'],
    investigations: ['Urgent ECG and serial troponin are required; no tracing or laboratory result is supplied', 'Chest imaging is selected according to the differential; no radiograph result is supplied'],
    differentials: ['Acute coronary syndrome', 'Aortic dissection', 'Pulmonary embolism', 'Pericarditis', 'Oesophageal spasm'],
    diagnosis: 'Working diagnosis: suspected acute coronary syndrome. Infarct type and location cannot be established without results.',
    management: ['Immediate senior and cardiology involvement', 'Antiplatelet therapy and analgesia per local protocol after contraindications are checked', 'Urgent reperfusion pathway', 'Risk factor modification and smoking cessation support after stabilisation'],
    learningPoints: ['Time-critical: ECG early', 'Always consider dissection before antithrombotic therapy', 'Do not infer ECG changes, troponin values or a normal mediastinum when no result is available'],
  },
  {
    id: 'case-rif-pain', title: 'Right iliac fossa pain in a young adult', subject: 'Surgery', difficulty: 'Foundation',
    demographics: 'Woman in her early twenties, university student',
    chiefComplaint: 'Abdominal pain since yesterday',
    history: ['Pain began around the umbilicus and moved to the right lower abdomen', 'Loss of appetite and one episode of vomiting', 'Last menstrual period about two weeks ago; sexually active, uses condoms', 'No urinary symptoms; no change in bowel habit'],
    examination: ['Looks uncomfortable lying still', 'Tenderness and guarding in the right iliac fossa', 'Pain in the right iliac fossa on pressing the left side'],
    investigations: ['Request a pregnancy test and urinalysis; no results are supplied', 'Targeted blood tests and ultrasound or other imaging are guided by surgical review; no laboratory or imaging findings are supplied'],
    differentials: ['Acute appendicitis', 'Ectopic pregnancy', 'Ovarian torsion or ruptured cyst', 'Mesenteric adenitis', 'Urinary tract infection'],
    diagnosis: 'Working diagnosis: suspected acute appendicitis; pregnancy-related and ovarian causes still require exclusion.',
    management: ['Nil by mouth, intravenous fluids, analgesia and antiemetic', 'Surgical review and consent for appendicectomy', 'Antibiotics per local guidance'],
    learningPoints: ['Exclude pregnancy first in reproductive-age patients', 'Analgesia does not mask surgical signs', 'Document a clear differential'],
  },
  {
    id: 'case-febrile-child', title: 'Febrile toddler with a rash', subject: 'Paediatrics', difficulty: 'Advanced',
    demographics: 'Two-year-old child brought by parent',
    chiefComplaint: 'High temperature since this morning and new spots',
    history: ['Fever and irritability, now drowsier than usual', 'Reduced drinking; fewer wet nappies today', 'Spots appeared on legs in the last hour', 'Immunisations reported up to date; no sick contacts known'],
    examination: ['Pale, mottled peripheries and prolonged capillary refill', 'Non-blanching petechial rash on lower limbs', 'Irritable when handled'],
    investigations: ['Blood cultures taken before antibiotics where it does not delay treatment', 'Blood tests including inflammatory markers and gas per protocol', 'Lumbar puncture deferred while unstable'],
    differentials: ['Meningococcal septicaemia', 'Other bacterial sepsis', 'Viral illness with petechiae', 'Immune thrombocytopenia'],
    diagnosis: 'Suspected meningococcal sepsis',
    management: ['Immediate senior paediatric review and escalation', 'Early parenteral antibiotics per local guideline', 'Fluid resuscitation and monitoring', 'Public health notification'],
    learningPoints: ['Fever plus non-blanching rash is an emergency', 'Do not delay antibiotics for investigations', 'Communicate clearly and compassionately with carers'],
  },
  {
    id: 'case-ectopic', title: 'Early pregnancy pain and bleeding', subject: 'Obstetrics and Gynaecology', difficulty: 'Intermediate',
    demographics: 'Woman in her early thirties',
    chiefComplaint: 'Left-sided pelvic pain and spotting',
    history: ['Period is several weeks late', 'Sharp left pelvic pain with light bleeding', 'New shoulder-tip pain and dizziness on standing', 'Previous pelvic infection'],
    examination: ['Pale and sweaty', 'Lower abdominal tenderness, worse on the left', 'Cervical motion tenderness reported by examiner'],
    investigations: ['Urgent pregnancy testing, quantitative hCG and transvaginal ultrasound are indicated; no results are supplied', 'Group and save and blood count requested; do not delay resuscitation for results'],
    differentials: ['Ruptured ectopic pregnancy', 'Miscarriage', 'Ovarian cyst accident', 'Appendicitis'],
    diagnosis: 'Working diagnosis: suspected ruptured ectopic pregnancy requiring urgent assessment.',
    management: ['ABCDE and senior gynaecology escalation', 'Large-bore access and resuscitation', 'Urgent surgical management', 'Sensitive communication and follow-up support'],
    learningPoints: ['Shoulder-tip pain suggests haemoperitoneum', 'Haemodynamic instability changes urgency', 'Offer emotional support'],
  },
  {
    id: 'case-low-mood', title: 'Low mood and hopelessness', subject: 'Psychiatry', difficulty: 'Intermediate',
    demographics: 'Man in his forties, recently unemployed',
    chiefComplaint: 'Feeling low for several weeks',
    history: ['Persistent low mood and loss of interest', 'Poor sleep with early waking; reduced appetite', 'Thoughts that life is not worth living; no fixed plan disclosed', 'Drinking more alcohol; lives alone; close sister nearby'],
    examination: ['Mental state: poor eye contact, slowed speech, low reactive affect', 'No psychotic features elicited', 'Insight preserved'],
    investigations: ['Consider targeted tests to exclude organic contributors when clinically indicated; no results are supplied', 'Consider a validated mood questionnaire as an adjunct, not a replacement for assessment; no questionnaire score is supplied'],
    differentials: ['Depressive episode', 'Adjustment disorder', 'Alcohol-related mood disorder', 'Hypothyroidism'],
    diagnosis: 'Working diagnosis: suspected depressive episode with suicidal thoughts; establish severity and immediate risk through further assessment.',
    management: ['Collaborative safety plan with crisis contacts', 'Discuss talking therapy and medication options', 'Alcohol advice and early follow-up', 'Involve support network with consent'],
    learningPoints: ['Ask directly about suicide', 'Balance risk and protective factors', 'Plan follow-up explicitly'],
  },
  {
    id: 'case-breathless', title: 'Sudden breathlessness after surgery', subject: 'Emergency Medicine', difficulty: 'Advanced',
    demographics: 'Woman in her sixties, recent knee replacement',
    chiefComplaint: 'Sudden shortness of breath and sharp chest pain',
    history: ['Symptoms started abruptly this morning', 'Pain worse on deep breathing; one episode of streaky haemoptysis', 'Reduced mobility since surgery', 'No previous clots'],
    examination: ['Tachypnoeic and anxious', 'Chest clear on auscultation', 'Swollen tender calf on the operated side'],
    investigations: ['Select ECG, chest radiograph and definitive imaging according to clinical probability and stability', 'No ECG, radiograph or CT pulmonary angiogram result is supplied; a filling defect must not be assumed'],
    differentials: ['Pulmonary embolism', 'Pneumonia', 'Acute coronary syndrome', 'Pneumothorax'],
    diagnosis: 'Working diagnosis: suspected acute pulmonary embolism pending definitive assessment.',
    management: ['ABCDE, oxygen as required', 'Anticoagulation per local guidance after bleeding risk is assessed', 'Escalate if haemodynamically unstable', 'Plan duration and follow-up'],
    learningPoints: ['A clear chest with breathlessness should raise suspicion', 'Use a structured pre-test probability approach', 'Recent surgery is a major risk factor'],
  },
];
