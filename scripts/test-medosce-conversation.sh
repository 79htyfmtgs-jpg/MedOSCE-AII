#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${MEDOSCE_API_URL:-http://localhost:80/api}"
tests_run=0

new_session() {
  local station_id="${1:-chest-pain}"
  curl -fsS -X POST "$BASE_URL/practice-sessions" \
    -H 'content-type: application/json' \
    -d "$(jq -nc --arg stationId "$station_id" '{stationId:$stationId}')" | jq -r '.id'
}

ask() {
  local session_id="$1"
  local question="$2"
  curl -fsS -X POST "$BASE_URL/practice-sessions/$session_id/messages" \
    -H 'content-type: application/json' \
    -d "$(jq -nc --arg content "$question" '{content:$content}')"
}

assert_contains() {
  local response="$1"
  local expected="$2"
  local label="$3"
  tests_run=$((tests_run + 1))
  if ! printf '%s' "$response" | jq -e --arg expected "$expected" '.message.content | contains($expected)' >/dev/null; then
    echo "FAIL: $label" >&2
    printf '%s\n' "$response" >&2
    exit 1
  fi
}

assert_json() {
  local response="$1"
  local filter="$2"
  local label="$3"
  tests_run=$((tests_run + 1))
  if ! printf '%s' "$response" | jq -e "$filter" >/dev/null; then
    echo "FAIL: $label" >&2
    printf '%s\n' "$response" >&2
    exit 1
  fi
}

assert_covered_ids() {
  local response="$1"
  local expected_csv="$2"
  local label="$3"
  local expected_json
  expected_json="$(jq -nc --arg ids "$expected_csv" '$ids | split(",")')"
  assert_json "$response" "(.coveredChecklistIds | sort) == ($expected_json | sort)" "$label"
}

assert_full_station_score() {
  local session_id="$1"
  local label="$2"
  local completion
  completion="$(curl -fsS -X POST "$BASE_URL/practice-sessions/$session_id/complete")"
  assert_json "$completion" '(.score == 100) and ([.feedback[] | select(.status == "covered")] | length == 6) and ([.feedback[] | select(.status == "missed")] | length == 0) and ([.scoreBreakdown[].score] | sort == [25,25,25,25])' "$label"
}

session_id="$(new_session)"

assert_contains "$(ask "$session_id" "Can you describe the pain?")" "heavy pressure" "natural character question"
assert_contains "$(ask "$session_id" "Where exactly does it hurt?")" "behind the breastbone" "site synonym"
assert_contains "$(ask "$session_id" "When did it start?")" "began about two hours ago" "onset question"
assert_contains "$(ask "$session_id" "How long does each episode last?")" "10 to 15 minutes" "duration question"
assert_contains "$(ask "$session_id" "Does it spread to your arm or jaw?")" "left arm" "radiation synonym"
assert_contains "$(ask "$session_id" "What makes it worse or better?")" "Resting makes it settle" "aggravating and relieving factors"
assert_contains "$(ask "$session_id" "Do you feel short of breath?")" "short of breath" "associated symptom"
assert_contains "$(ask "$session_id" "Do you have any past medical problems?")" "high blood pressure" "past medical history"
assert_contains "$(ask "$session_id" "What medications do you take, and are you allergic to anything?")" "drug allergies" "medication and allergy history"
assert_contains "$(ask "$session_id" "Have you ever smoked?")" "stopped smoking" "smoking history"
assert_contains "$(ask "$session_id" "Is an ECG required?")" "electrical activity" "ECG action response"
assert_contains "$(ask "$session_id" "I would like to examine your chest.")" "examine my chest" "chest examination response"
assert_contains "$(ask "$session_id" "Do you have diabetes or high blood pressure?")" "type 2 diabetes" "risk-factor synonym"
assert_contains "$(ask "$session_id" "Do you have a family history of heart disease?")" "father had a heart attack" "family-history question"
assert_contains "$(ask "$session_id" "How severe is the pain?")" "7 out of 10" "severity synonym"
assert_contains "$(ask "$session_id" "Where is it and does it go to my arm?")" "travels into my left arm" "multi-intent radiation question"

unrelated_session="$(new_session)"
unrelated="$(ask "$unrelated_session" "The weather is nice today.")"
assert_json "$unrelated" '(.message.content | contains("I am not sure")) and (.coveredChecklistIds | length == 0)' "unrelated question does not score"

duplicate_session="$(new_session)"
first_duplicate="$(ask "$duplicate_session" "Where exactly does it hurt?")"
second_duplicate="$(ask "$duplicate_session" "Where exactly does it hurt?")"
assert_json "$first_duplicate" '(.coveredChecklistIds | index("onset")) != null' "first duplicate question scores site/onset"
assert_json "$second_duplicate" '(.coveredChecklistIds | index("onset")) != null and ((.coveredChecklistIds | map(select(. == "onset")) | length) == 1)' "duplicate question does not duplicate checklist IDs"

identity_domain="$(new_session)"
identity_response="$(ask "$identity_domain" "Hello, my name is Dr Patel. May I confirm your name and ask for your consent?")"
assert_json "$identity_response" '(.coveredChecklistIds | sort == ["identity"])' "identity domain maps introduction and consent"

onset_domain="$(new_session)"
onset_response="$(ask "$onset_domain" "When did the chest discomfort begin, and how long does each episode last?")"
assert_json "$onset_response" '(.coveredChecklistIds | sort == ["onset"])' "onset domain maps timing and duration"

character_domain="$(new_session)"
character_response="$(ask "$character_domain" "Is the pain crushing, and how severe is it?")"
assert_json "$character_response" '(.coveredChecklistIds | sort == ["character"])' "character domain maps quality and severity"

associated_domain="$(new_session)"
associated_response="$(ask "$associated_domain" "Have you had breathlessness, sweating, nausea, or a racing heartbeat?")"
assert_json "$associated_response" '(.coveredChecklistIds | sort == ["associated"])' "associated domain maps symptom synonyms"

risk_domain="$(new_session)"
risk_response="$(ask "$risk_domain" "Do you smoke, have diabetes, or have high blood pressure?")"
assert_json "$risk_response" '(.coveredChecklistIds | sort == ["risk"])' "risk domain maps cardiovascular risk factors"

plan_domain="$(new_session)"
plan_response="$(ask "$plan_domain" "I would obtain a 12 lead ECG and perform a focused chest examination.")"
assert_json "$plan_response" '(.coveredChecklistIds | sort == ["plan"])' "plan domain maps investigation and examination requests"

multi_intent_session="$(new_session)"
multi_intent="$(ask "$multi_intent_session" "When did it begin, and does it spread to your arm?")"
assert_json "$multi_intent" '(.coveredChecklistIds | sort == ["character","onset"])' "one question can cover distinct clinical intents"

examination_session="$(new_session)"
examination_request="$(ask "$examination_session" "I would inspect, palpate, percuss and auscultate your chest after checking vital signs.")"
assert_json "$examination_request" '(.coveredChecklistIds | sort == ["plan"])' "examination technique request maps to plan"

investigation_session="$(new_session)"
investigation_request="$(ask "$investigation_session" "Would you like me to arrange blood tests and an electrocardiogram?")"
assert_json "$investigation_request" '(.coveredChecklistIds | sort == ["plan"])' "investigation request maps to plan"

unrelated_location_session="$(new_session)"
unrelated_location="$(ask "$unrelated_location_session" "Where is the nearest pharmacy?")"
assert_json "$unrelated_location" '(.coveredChecklistIds | length == 0)' "unrelated location question does not score onset"

unrelated_plan_session="$(new_session)"
unrelated_plan="$(ask "$unrelated_plan_session" "What is the plan for the weather tomorrow?")"
assert_json "$unrelated_plan" '(.coveredChecklistIds | length == 0)' "unrelated plan question does not score"

unrelated_description_session="$(new_session)"
unrelated_description="$(ask "$unrelated_description_session" "Can you describe the hospital cafeteria?")"
assert_json "$unrelated_description" '(.coveredChecklistIds | length == 0)' "unrelated description does not score character"

unrelated_score_session="$(new_session)"
ask "$unrelated_score_session" "I am worried about the weather and will investigate it." >/dev/null
unrelated_completion="$(curl -fsS -X POST "$BASE_URL/practice-sessions/$unrelated_score_session/complete")"
assert_json "$unrelated_completion" '(.score == 0) and ([.feedback[] | select(.status == "missed")] | length == 6)' "unrelated transcript receives no score"

duplicate_score_session="$(new_session)"
duplicate_score_first="$(ask "$duplicate_score_session" "When did the chest pain start?")"
duplicate_score_second="$(ask "$duplicate_score_session" "When did the chest pain start?")"
assert_json "$duplicate_score_second" '(.coveredChecklistIds | length == 1) and (.coveredChecklistIds | index("onset") != null)' "repeated prompt remains a single completed item"
duplicate_score_completion="$(curl -fsS -X POST "$BASE_URL/practice-sessions/$duplicate_score_session/complete")"
assert_json "$duplicate_score_completion" '(.score == 8) and ([.scoreBreakdown[] | select(.category == "history") | .score] == [8])' "repeating a question does not increase the score"

asthma_identity="$(new_session asthma)"
asthma_identity_result="$(ask "$asthma_identity" "Hello, my name is Dr Lee. May I confirm your name and ask permission to continue?")"
assert_json "$asthma_identity_result" '(.coveredChecklistIds | sort == ["identity"])' "asthma identity and consent intent"
asthma_pattern="$(new_session asthma)"
asthma_pattern_result="$(ask "$asthma_pattern" "Do the attacks happen at night, and how often are they occurring?")"
assert_json "$asthma_pattern_result" '(.coveredChecklistIds | sort == ["pattern"])' "asthma timing and pattern intent"
asthma_symptoms="$(new_session asthma)"
asthma_symptoms_result="$(ask "$asthma_symptoms" "Do you wheeze, cough, or feel tight in your chest?")"
assert_json "$asthma_symptoms_result" '(.coveredChecklistIds | sort == ["symptoms"])' "asthma symptom intent"
asthma_triggers="$(new_session asthma)"
asthma_triggers_result="$(ask "$asthma_triggers" "Are dust, pollen, exercise, or cold air triggers for you?")"
assert_json "$asthma_triggers_result" '(.coveredChecklistIds | sort == ["triggers"])' "asthma trigger intent"
asthma_severity="$(new_session asthma)"
asthma_severity_result="$(ask "$asthma_severity" "Have you needed hospital admission or been too breathless to speak?")"
assert_json "$asthma_severity_result" '(.coveredChecklistIds | sort == ["severity","symptoms"])' "asthma severity and emergency intent"
asthma_treatment="$(new_session asthma)"
asthma_treatment_result="$(ask "$asthma_treatment" "Which inhaler do you use, and can you show me your technique?")"
assert_json "$asthma_treatment_result" '(.coveredChecklistIds | sort == ["treatment"])' "asthma medication and technique intent"

angina_history="$(new_session stable-angina)"
angina_history_result="$(ask "$angina_history" "Where is the chest tightness, and does it radiate to your jaw?")"
assert_json "$angina_history_result" '(.coveredChecklistIds | sort == ["symptom-analysis"])' "angina symptom analysis intent"
angina_risk="$(new_session stable-angina)"
angina_risk_result="$(ask "$angina_risk" "Do you smoke, have diabetes, or have high cholesterol?")"
assert_json "$angina_risk_result" '(.coveredChecklistIds | sort == ["risk"])' "angina cardiovascular risk intent"
angina_investigation="$(new_session stable-angina)"
ask "$angina_investigation" "Would an ECG and blood tests help clarify the cause?" >/dev/null
angina_investigation_result="$(curl -fsS -X POST "$BASE_URL/practice-sessions/$angina_investigation/complete")"
assert_json "$angina_investigation_result" '([.feedback[] | select(.status == "covered") | .checklistId] == ["reasoning"]) and ([.scoreBreakdown[] | select(.category == "reasoning") | .score] == [25]) and ([.scoreBreakdown[] | select(.category == "examination") | .score] == [0])' "investigation request scores reasoning, not examination"
angina_examination="$(new_session stable-angina)"
ask "$angina_examination" "I will check your pulse and blood pressure and listen to your heart." >/dev/null
angina_examination_result="$(curl -fsS -X POST "$BASE_URL/practice-sessions/$angina_examination/complete")"
assert_json "$angina_examination_result" '([.feedback[] | select(.status == "covered") | .checklistId] == ["examination"]) and ([.scoreBreakdown[] | select(.category == "examination") | .score] == [25]) and ([.scoreBreakdown[] | select(.category == "reasoning") | .score] == [0])' "examination request scores examination, not reasoning"

abdomen_pain="$(new_session abdominal-pain)"
abdomen_pain_result="$(ask "$abdomen_pain" "Where is the abdominal pain, when did it begin, and how severe is it?")"
assert_json "$abdomen_pain_result" '(.coveredChecklistIds | sort == ["pain"])' "abdominal pain analysis intent"
abdomen_associated="$(new_session abdominal-pain)"
abdomen_associated_result="$(ask "$abdomen_associated" "Any nausea, vomiting, bowel changes, or urinary symptoms?")"
assert_json "$abdomen_associated_result" '(.coveredChecklistIds | sort == ["associated"])' "abdominal gastrointestinal and urinary intent"
abdomen_redflags="$(new_session abdominal-pain)"
abdomen_redflags_result="$(ask "$abdomen_redflags" "Any bleeding, worsening pain, or possibility of pregnancy?")"
assert_json "$abdomen_redflags_result" '(.coveredChecklistIds | sort == ["red-flags"])' "abdominal red-flag intent"
abdomen_background="$(new_session abdominal-pain)"
abdomen_background_result="$(ask "$abdomen_background" "Any previous operations, medical conditions, medicines, or allergies?")"
assert_json "$abdomen_background_result" '(.coveredChecklistIds | sort == ["background"])' "abdominal background history intent"
abdomen_exam="$(new_session abdominal-pain)"
abdomen_exam_result="$(ask "$abdomen_exam" "I will check your vital signs, examine your abdomen, and arrange a scan.")"
assert_json "$abdomen_exam_result" '(.coveredChecklistIds | sort == ["examination"])' "abdominal exam and investigation intent"

diabetes_opening="$(new_session diabetes-counselling)"
diabetes_opening_result="$(ask "$diabetes_opening" "What worries you most about being diagnosed?")"
assert_json "$diabetes_opening_result" '(.coveredChecklistIds | sort == ["opening"])' "diabetes concerns and rapport intent"
diabetes_understanding="$(new_session diabetes-counselling)"
diabetes_understanding_result="$(ask "$diabetes_understanding" "What does type 2 diabetes mean, and what have you been told?")"
assert_json "$diabetes_understanding_result" '(.coveredChecklistIds | sort == ["understanding"])' "diabetes understanding intent"
diabetes_lifestyle="$(new_session diabetes-counselling)"
diabetes_lifestyle_result="$(ask "$diabetes_lifestyle" "What do you eat, and how much physical activity do you get?")"
assert_json "$diabetes_lifestyle_result" '(.coveredChecklistIds | sort == ["lifestyle"])' "diabetes lifestyle intent"
diabetes_medication="$(new_session diabetes-counselling)"
diabetes_medication_result="$(ask "$diabetes_medication" "What medication do you take, and how do you monitor your glucose?")"
assert_json "$diabetes_medication_result" '(.coveredChecklistIds | sort == ["medication"])' "diabetes medication and monitoring intent"
diabetes_safety="$(new_session diabetes-counselling)"
diabetes_safety_result="$(ask "$diabetes_safety" "How would you recognize low blood sugar, and what should you do on a sick day?")"
assert_json "$diabetes_safety_result" '(.coveredChecklistIds | sort == ["safety"])' "diabetes hypo and sick-day safety intent"
diabetes_review="$(new_session diabetes-counselling)"
diabetes_review_result="$(ask "$diabetes_review" "When were your feet and eyes last checked, and has your kidney function been reviewed?")"
assert_json "$diabetes_review_result" '(.coveredChecklistIds | sort == ["review"])' "diabetes complication review intent"

antenatal_gestation="$(new_session antenatal-examination)"
antenatal_gestation_result="$(ask "$antenatal_gestation" "How many weeks pregnant are you, and when is your due date?")"
assert_json "$antenatal_gestation_result" '(.coveredChecklistIds | sort == ["gestation"])' "antenatal gestation and dates intent"
antenatal_obstetric="$(new_session antenatal-examination)"
antenatal_obstetric_result="$(ask "$antenatal_obstetric" "Any previous pregnancies or births, medical conditions, or medicines?")"
assert_json "$antenatal_obstetric_result" '(.coveredChecklistIds | sort == ["obstetric"])' "antenatal obstetric and medical history intent"
antenatal_danger="$(new_session antenatal-examination)"
antenatal_danger_result="$(ask "$antenatal_danger" "Any severe headache, blurred vision, sudden swelling, or reduced baby movements?")"
assert_json "$antenatal_danger_result" '(.coveredChecklistIds | sort == ["danger-signs"])' "antenatal danger-sign intent"
antenatal_exam="$(new_session antenatal-examination)"
antenatal_exam_result="$(ask "$antenatal_exam" "I will check your blood pressure and urine, measure fundal height, and listen to the baby's heartbeat.")"
assert_json "$antenatal_exam_result" '(.coveredChecklistIds | sort == ["examination"])' "antenatal examination technique intent"
antenatal_plan="$(new_session antenatal-examination)"
antenatal_plan_result="$(ask "$antenatal_plan" "Let's plan your next appointment, supplements, and when to seek help.")"
assert_json "$antenatal_plan_result" '(.coveredChecklistIds | sort == ["plan"])' "antenatal follow-up and safety plan intent"

unrelated_asthma="$(new_session asthma)"
unrelated_asthma_result="$(ask "$unrelated_asthma" "Where is the nearest pharmacy?")"
assert_json "$unrelated_asthma_result" '(.coveredChecklistIds | length == 0)' "unrelated prompt does not score in asthma"
unrelated_diabetes="$(new_session diabetes-counselling)"
unrelated_diabetes_result="$(ask "$unrelated_diabetes" "What is the weather forecast?")"
assert_json "$unrelated_diabetes_result" '(.coveredChecklistIds | length == 0)' "unrelated prompt does not score in diabetes counselling"

asthma_complete="$(new_session asthma)"
ask "$asthma_complete" "Hello, my name is Dr Lee. May I confirm your name and get your consent?" >/dev/null
ask "$asthma_complete" "How often are you getting attacks, and do they happen at night?" >/dev/null
ask "$asthma_complete" "Do you wheeze, cough, or feel tight in your chest?" >/dev/null
ask "$asthma_complete" "Are dust, pollen, exercise, or cold air triggers?" >/dev/null
ask "$asthma_complete" "Have you needed hospital admission during a severe attack?" >/dev/null
ask "$asthma_complete" "Which inhaler do you use, and can you show me your technique?" >/dev/null
assert_full_station_score "$asthma_complete" "all six asthma checklist items produce a 100-point score"

angina_complete="$(new_session stable-angina)"
ask "$angina_complete" "Hello, my name is Dr Lee. May I confirm your name and get your consent?" >/dev/null
ask "$angina_complete" "Where is the chest tightness, and does it radiate to your jaw?" >/dev/null
ask "$angina_complete" "Have you felt breathless, faint, sweaty, or had palpitations?" >/dev/null
ask "$angina_complete" "Do you smoke, have diabetes, or have high cholesterol?" >/dev/null
ask "$angina_complete" "Could this be angina, and should I arrange an ECG and referral?" >/dev/null
ask "$angina_complete" "I will check your pulse and blood pressure and listen to your heart." >/dev/null
assert_full_station_score "$angina_complete" "all six stable-angina checklist items produce a 100-point score"

abdomen_complete="$(new_session abdominal-pain)"
ask "$abdomen_complete" "Hello, my name is Dr Lee. May I confirm your name and get your consent?" >/dev/null
ask "$abdomen_complete" "Where is the abdominal pain, when did it begin, and how severe is it?" >/dev/null
ask "$abdomen_complete" "Any nausea, vomiting, bowel changes, or urinary symptoms?" >/dev/null
ask "$abdomen_complete" "Any bleeding, worsening pain, collapse, or possibility of pregnancy?" >/dev/null
ask "$abdomen_complete" "Any previous operations, medical conditions, medicines, or allergies?" >/dev/null
ask "$abdomen_complete" "I will check your vital signs, examine your abdomen, and arrange a scan." >/dev/null
assert_full_station_score "$abdomen_complete" "all six abdominal-pain checklist items produce a 100-point score"

diabetes_complete="$(new_session diabetes-counselling)"
ask "$diabetes_complete" "What worries you most about being diagnosed?" >/dev/null
ask "$diabetes_complete" "What does type 2 diabetes mean, and what have you been told?" >/dev/null
ask "$diabetes_complete" "What do you eat, and how much physical activity do you get?" >/dev/null
ask "$diabetes_complete" "What medication do you take, and how do you monitor your glucose?" >/dev/null
ask "$diabetes_complete" "How would you recognize low blood sugar, and what should you do on a sick day?" >/dev/null
ask "$diabetes_complete" "When were your feet and eyes last checked, and has your kidney function been reviewed?" >/dev/null
assert_full_station_score "$diabetes_complete" "all six diabetes-counselling checklist items produce a 100-point score"

antenatal_complete="$(new_session antenatal-examination)"
ask "$antenatal_complete" "Hello, my name is Dr Lee. May I confirm your name, ask permission, and offer a chaperone?" >/dev/null
ask "$antenatal_complete" "How many weeks pregnant are you, and when is your due date?" >/dev/null
ask "$antenatal_complete" "Any previous pregnancies or births, medical conditions, or medicines?" >/dev/null
ask "$antenatal_complete" "Any severe headache, blurred vision, sudden swelling, or reduced baby movements?" >/dev/null
ask "$antenatal_complete" "I will check your blood pressure and urine, measure fundal height, and listen to the baby's heartbeat." >/dev/null
ask "$antenatal_complete" "Let's plan your next appointment, supplements, and when to seek help." >/dev/null
assert_full_station_score "$antenatal_complete" "all six antenatal checklist items produce a 100-point score"

checklist_session="$(new_session)"
ask "$checklist_session" "Hello, my name is Alex. May I confirm your name and get your consent?" >/dev/null
ask "$checklist_session" "When did it start and where is the pain?" >/dev/null
ask "$checklist_session" "Can you describe the pain and rate it?" >/dev/null
ask "$checklist_session" "Do you feel breathless or sweaty?" >/dev/null
ask "$checklist_session" "Do you smoke or have diabetes?" >/dev/null
checklist_response="$(ask "$checklist_session" "I would like to perform an ECG and examine your chest.")"
assert_json "$checklist_response" '(.coveredChecklistIds | index("identity") != null and index("onset") != null and index("character") != null and index("associated") != null and index("risk") != null and index("plan") != null)' "all six chest checklist items are covered"

completion="$(curl -fsS -X POST "$BASE_URL/practice-sessions/$checklist_session/complete")"
assert_json "$completion" '(.score == 100) and (.scoreBreakdown | length == 4) and ([.scoreBreakdown[].category] | sort == ["communication","examination","history","reasoning"])' "four-domain completion scoring"
assert_json "$completion" '([.feedback[] | select(.status == "covered")] | length == 6) and ([.feedback[] | select(.status == "missed")] | length == 0)' "final result lists completed and missed checklist items"
assert_json "$completion" '([.feedback[].coaching | select(length > 0)] | length == 6)' "final result includes coaching suggestions"
assert_json "$completion" '(.score == ([.scoreBreakdown[].score] | add))' "final score equals the four domain scores"

library="$(curl -fsS "$BASE_URL/station-library")"
assert_json "$library" 'length == 100' "station library contains exactly 100 cases"
assert_json "$library" '([.[].id] | unique | length) == 100' "station library IDs are unique"
assert_json "$library" '([.[] | select(.status == "preserved")] | length == 6) and ([.[] | select(.status == "implemented")] | length == 10) and ([.[] | select(.status == "planned")] | length == 84)' "six preserved, ten runnable additions, and 84 planned cases are explicit"
assert_json "$library" '([.[] | select(.status == "preserved") | .id] | sort) == ["abdominal-pain","antenatal-examination","asthma","chest-pain","diabetes-counselling","stable-angina"]' "the original six station IDs are preserved"
assert_json "$library" '([.[] | select(.subjectGroup == "Internal medicine")] | length) == 20 and ([.[] | select(.subjectGroup == "Surgery")] | length) == 15 and ([.[] | select(.subjectGroup == "Pediatrics")] | length) == 12 and ([.[] | select(.subjectGroup == "Obstetrics and gynecology")] | length) == 12 and ([.[] | select(.subjectGroup == "Emergency medicine and resuscitation")] | length) == 10 and ([.[] | select(.subjectGroup == "Community medicine / PSM")] | length) == 8 and ([.[] | select(.subjectGroup == "Orthopedics and traumatology")] | length) == 6 and ([.[] | select(.subjectGroup == "Psychiatry")] | length) == 5 and ([.[] | select(.subjectGroup == "Ophthalmology")] | length) == 3 and ([.[] | select(.subjectGroup == "ENT")] | length) == 3 and ([.[] | select(.subjectGroup == "Neurology")] | length) == 3 and ([.[] | select(.subjectGroup == "Communication, ethics and integrated clinical skills")] | length) == 3' "catalog matches the requested specialty distribution"
assert_json "$library" '[.[] | select(.status == "planned") | select((.clinicalSetting | length) > 0 and (.learningObjectives | length) > 0 and (.patientScenario | length) > 0 and (.expectedHistoryResponses | length) > 0 and (.examinationTasks | length) > 0 and (.relevantInvestigations | length) > 0 and (.criticalSafetyActions | length) > 0 and (.checklist | length) == 6 and (.targetedFeedback | length) == 6 and .reviewStatus == "requires_qualified_clinician_review")] | length == 84' "planned cases have complete educational outlines and remain review-required"

active_catalog="$(curl -fsS "$BASE_URL/stations")"
assert_json "$active_catalog" 'length == 16' "only the six preserved and ten implemented cases are runnable"
planned_status="$(curl -sS -o /dev/null -w '%{http_code}' -X POST "$BASE_URL/practice-sessions" -H 'content-type: application/json' -d '{"stationId":"heart-failure-review"}')"
tests_run=$((tests_run + 1))
if [[ "$planned_status" != "404" ]]; then
  echo "FAIL: planned station must not start a practice session (HTTP $planned_status)" >&2
  exit 1
fi

run_added_station_regression() {
  local station_id="$1"
  shift
  local questions=()
  local expected_ids=()
  local i
  for ((i = 0; i < 6; i++)); do
    questions+=("$1")
    expected_ids+=("$2")
    shift 2
  done

  local session_id response expected_json completion
  local covered=()
  session_id="$(new_session "$station_id")"
  response="$(ask "$session_id" "${questions[0]}")"
  covered+=("${expected_ids[0]}")
  expected_json="$(printf '%s\n' "${covered[@]}" | jq -R . | jq -s .)"
  assert_json "$response" "(.coveredChecklistIds | sort) == ($expected_json | sort)" "$station_id opening maps to its communication item"

  response="$(ask "$session_id" "${questions[0]}")"
  assert_json "$response" "(.coveredChecklistIds | sort) == ($expected_json | sort) and (.coveredChecklistIds | length) == 1" "$station_id repeated opening is not scored twice"

  for ((i = 1; i < 6; i++)); do
    response="$(ask "$session_id" "${questions[$i]}")"
    covered+=("${expected_ids[$i]}")
    expected_json="$(printf '%s\n' "${covered[@]}" | jq -R . | jq -s .)"
    assert_json "$response" "(.coveredChecklistIds | sort) == ($expected_json | sort)" "$station_id item ${expected_ids[$i]} maps without unrelated checklist credit"
  done

  completion="$(curl -fsS -X POST "$BASE_URL/practice-sessions/$session_id/complete")"
  assert_full_station_score "$session_id" "$station_id six unique checklist items yield a 100-point score"
  assert_json "$completion" '(.score == ([.scoreBreakdown[].score] | add)) and ([.feedback[] | select(.status == "covered")] | length == 6) and ([.feedback[] | select(.status == "missed")] | length == 0) and ([.feedback[].coaching | select(length > 0)] | length == 6)' "$station_id final result reconciles score, completed items, missed items, and coaching"
}

run_added_station_regression "copd-exacerbation" \
  "Hello, my name is Dr Kim. May I confirm your name and ask permission to continue?" opening \
  "How long have you been more breathless and bringing up phlegm?" course \
  "Have you had a fever, chest pain, or blood in your sputum?" associated \
  "Have you used home oxygen or needed a hospital admission before?" severity \
  "May I check your oxygen saturation and examine your chest?" examination \
  "Would you arrange a blood gas and chest X-ray?" investigations

run_added_station_regression "acute-kidney-injury" \
  "Hello, my name is Dr Kim. May I confirm your name and ask permission to continue?" opening \
  "How much urine have you passed since vomiting and not drinking?" urine-course \
  "Do you have kidney disease or take ibuprofen or other medicines?" context \
  "Any confusion, are you short of breath, have swelling, or chest pain?" red-flags \
  "Could I examine you for dehydration and check your blood pressure?" examination \
  "Would you check creatinine, electrolytes, and urinalysis?" investigations

run_added_station_regression "acute-ischaemic-stroke" \
  "Hello, my name is Dr Kim. May I confirm your name and ask permission to continue?" opening \
  "What time were you last known well, and when did the slurred speech begin?" symptom-onset \
  "Do you take a blood thinner or have atrial fibrillation or a previous stroke?" risk-history \
  "Any trouble swallowing or severe headache, and should I call the stroke team?" red-flags \
  "May I perform a focused neurological examination and check your strength?" examination \
  "Would you arrange urgent brain imaging with a CT scan?" imaging

run_added_station_regression "iron-deficiency-anaemia" \
  "Hello, my name is Dr Kim. May I confirm your name and ask permission to continue?" opening \
  "How long have you felt tired, breathless, or dizzy?" symptoms \
  "Have you had heavier periods, black stools, or changes in your diet?" blood-loss \
  "Have you fainted, had chest pain, or lost weight without trying?" red-flags \
  "May I examine you for pallor and check your pulse?" examination \
  "Would you order a full blood count, ferritin, and iron studies?" investigations

run_added_station_regression "postoperative-wound-infection" \
  "Hello, my name is Dr Kim. May I confirm your name and ask permission to continue?" opening \
  "When was the surgery, and is there any wound discharge?" wound-course \
  "Do you have diabetes or take medicines, and do you have allergies?" surgical-history \
  "Have you had fever, rigors, confusion, or felt unwell?" sepsis-risk \
  "May I inspect the wound and take your temperature?" examination \
  "Should I take a wound swab and blood tests?" investigations

run_added_station_regression "breast-lump-assessment" \
  "Hello, my name is Dr Kim. May I confirm your name and ask permission to continue?" opening \
  "How long have you had this lump, and has its size changed?" lump-history \
  "Have you noticed nipple discharge, skin dimpling, or a lump in the armpit?" associated \
  "Is there a family history of breast cancer or prior breast disease?" risk-history \
  "May I examine both breasts and your axilla with a chaperone?" examination \
  "Would breast imaging such as an ultrasound or mammogram and a biopsy be needed?" triple-assessment

run_added_station_regression "febrile-child" \
  "Hello, my name is Dr Kim. May I confirm your name and ask permission to continue?" opening \
  "When did the fever begin, and how high was the temperature?" fever-history \
  "How much is your child drinking and how many wet nappies have they had?" intake \
  "Any non-blanching rash, breathing difficulty, or seizure?" red-flags \
  "May I assess hydration, capillary refill, and breathing?" examination \
  "Would you consider a urine test or blood test depending on severity?" investigations

run_added_station_regression "bronchiolitis" \
  "Hello, my name is Dr Kim. May I confirm your name and ask permission to continue?" opening \
  "When did the cough and noisy breathing start?" respiratory-history \
  "How much is the baby feeding, and how many wet nappies?" feeding \
  "Was your baby born premature, or have you noticed pauses in breathing?" risk \
  "May I check oxygen saturation and observe the work of breathing?" examination \
  "Does this usually need a chest X-ray or blood test?" investigations

run_added_station_regression "early-pregnancy-bleeding" \
  "Hello, my name is Dr Kim. May I confirm your name and ask permission to continue?" opening \
  "How much bleeding are you having, and when was your last menstrual period?" bleeding-history \
  "Have you had an ectopic pregnancy or other pregnancies before?" pregnancy-history \
  "Any dizziness, collapse, or shoulder-tip pain?" red-flags \
  "May I check your observations and perform an abdominal examination?" examination \
  "Would you arrange hCG blood tests and an ultrasound scan?" investigations

run_added_station_regression "anaphylaxis" \
  "Hello, my name is Dr Kim. May I confirm your name and ask permission to continue?" opening \
  "What did you eat, and when did the reaction start?" exposure \
  "Are your lips swollen, are you wheezing, or do you feel dizzy?" symptoms \
  "Do you have a known allergy or a history of asthma?" risk \
  "May I assess your airway, breathing, circulation, and observations?" examination \
  "Should we wait for tryptase tests before starting immediate treatment?" investigations

unrelated_new_station="$(new_session copd-exacerbation)"
unrelated_new_response="$(ask "$unrelated_new_station" "What is your favorite film?")"
assert_json "$unrelated_new_response" '(.coveredChecklistIds | length == 0)' "unrelated question does not score in a new station"
unrelated_new_completion="$(curl -fsS -X POST "$BASE_URL/practice-sessions/$unrelated_new_station/complete")"
assert_json "$unrelated_new_completion" '(.score == 0) and ([.feedback[] | select(.status == "missed")] | length == 6) and (.score == ([.scoreBreakdown[].score] | add))' "unrelated new-station transcript scores zero and lists missed items"

partial_new_station="$(new_session copd-exacerbation)"
ask "$partial_new_station" "Hello, my name is Dr Kim. May I confirm your name and ask permission to continue?" >/dev/null
partial_new_result="$(curl -fsS -X POST "$BASE_URL/practice-sessions/$partial_new_station/complete")"
assert_json "$partial_new_result" '(.score == 25) and (.score == ([.scoreBreakdown[].score] | add)) and ([.feedback[] | select(.status == "covered")] | length == 1) and ([.feedback[] | select(.status == "missed")] | length == 5) and ([.feedback[].coaching | select(length > 0)] | length == 6)' "partial final score agrees with completed and missed items and includes coaching"

printf 'MedOSCE conversation tests passed: %d\n' "$tests_run"