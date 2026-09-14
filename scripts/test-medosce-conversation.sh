#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${MEDOSCE_API_URL:-http://localhost:80/api}"
tests_run=0

new_session() {
  curl -fsS -X POST "$BASE_URL/practice-sessions" \
    -H 'content-type: application/json' \
    -d '{"stationId":"chest-pain"}' | jq -r '.id'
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

checklist_session="$(new_session)"
ask "$checklist_session" "Hello, my name is Alex. May I confirm your name and get your consent?" >/dev/null
ask "$checklist_session" "When did it start and where is the pain?" >/dev/null
ask "$checklist_session" "Can you describe the pain and rate it?" >/dev/null
ask "$checklist_session" "Do you feel breathless or sweaty?" >/dev/null
ask "$checklist_session" "Do you smoke or have diabetes?" >/dev/null
checklist_response="$(ask "$checklist_session" "I would like to perform an ECG and examine your chest.")"
assert_json "$checklist_response" '(.coveredChecklistIds | index("identity") != null and index("onset") != null and index("character") != null and index("associated") != null and index("risk") != null and index("plan") != null)' "all six chest checklist items are covered"

completion="$(curl -fsS -X POST "$BASE_URL/practice-sessions/$checklist_session/complete")"
assert_json "$completion" '(.scoreBreakdown | length == 4) and ([.scoreBreakdown[].category] | sort == ["communication","examination","history","reasoning"])' "four-domain completion scoring"

printf 'MedOSCE conversation tests passed: %d\n' "$tests_run"