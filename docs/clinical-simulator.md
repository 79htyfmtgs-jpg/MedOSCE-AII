# MedOSCE clinical simulator

## Implementation assessment

The pre-existing application has React/Vite/Wouter routes for OSCE Practice,
case reading, flashcards, questions and learner analytics. Express serves the
OSCE station and assessment API. Sixteen stations are runnable; the catalog
retains another 84 unavailable outlines. OSCE sessions use server memory,
while learner records, transcripts and timer state are stored on the device.
The database package contains no application tables. No authentication was
added or replaced.

The new simulator is a separate workflow. It does not change the OSCE APIs,
existing station definitions, four-domain rubrics, old scores, or case-library
investigation results. Its pure state transitions and eight-domain rubric are
kept outside UI components. Guest attempts are persisted in their own
versioned local-storage record. Browser storage must be available; storage
errors and conflicting updates fail explicitly instead of claiming success.

## Initial content and provenance

Two original adult-only teaching variants are supplied:

- `sim-acs`, suspected acute coronary syndrome, adapted from the existing
  chest-pain teaching theme.
- `sim-anaphylaxis`, an allergic emergency, adapted from the existing
  anaphylaxis teaching theme.

Names, initial observations and response trajectories are **fictional authored
teaching parameters**. They are not real patient data, guideline-derived
physiological predictions, or copied ClinSim cases. The only supplied
investigation values are explicitly labelled authored fictional capillary
glucose readings. Missing ECG, troponin and imaging findings remain missing.
Anaphylaxis tryptase becomes pending only after the fictional sample request
is accepted; it has no invented concentration.

## Guidance checked on 29 November 2026

- [NICE CG95 recommendations](https://www.nice.org.uk/guidance/cg95/chapter/recommendations):
  immediate suspected-ACS assessment, a single 300 mg aspirin loading dose
  unless clearly allergic, and oxygen only when indicated rather than
  routinely. This scenario also checks bleeding and competing emergencies
  before rewarding aspirin.
- [RCUK 2025 special circumstances](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/special-circumstances-guidelines):
  anaphylaxis recognition and immediate management; this guidance continues
  to refer to the detailed 2021 anaphylaxis guidance.
- [RCUK adult anaphylaxis algorithm](https://www.resus.org.uk/sites/default/files/2021-04/Anaphylaxis%20algorithm%202021.pdf):
  adult IM adrenaline 500 micrograms using 1 mg/mL into the anterolateral thigh;
  reassess and repeat after five minutes if ABC problems persist; help,
  safe positioning, oxygen, monitoring, and an adult 500–1000 mL crystalloid
  challenge where indicated. The authored procedure uses 500 mL with reassessment.

These checks do **not** constitute independent qualified-clinician sign-off.
Before public clinical-education release, have a qualified clinician review
all content, local protocols, contraindications, dosing-unit presentation,
priority windows and scoring. No paediatric, pregnancy, infusion or
specialist IV-adrenaline protocol is implemented.

## Determinism and timing

Running encounters advance by measured wall-clock seconds, including reload
or background time. Pause stops advancement. The explicit 30-second wait
control advances **simulated** time, not measured study time. Completion
timestamps are real timestamps. Reports call elapsed time simulated time;
it is never silently added to existing active-study-time analytics.

Untreated progression, medication errors and unsafe actions have predefined
consequences. Initial treatment does not undo deterioration already accrued
and a diagnosis alone never stabilises a patient. Supported complete pathways,
reassessment and a minimum response interval are required for stabilisation.
Critical errors remain in the debrief even after corrective action.

The 60/120/300/600-second priority thresholds, response interval and twenty-minute
maximum are educational choices, **not** biological cutoffs from guidelines.
The model intentionally does not predict cardiac arrest, reperfusion,
refractory-anaphylaxis treatment, biphasic reactions or real drug
pharmacokinetics. The final outcome is stabilisation **for monitored specialist
care**, not discharge or cure.

## Assessment and persistence

Rubric `clinsim-v1` separately scores history (12), examination (12),
investigation selection (12), interpretation (12), diagnosis (14),
treatment (18), procedures (10), and safety/prioritisation (10).
Overall score equals the sum of displayed domain scores. A pass requires at
least 70, all critical actions, no critical safety errors, an evidence-supported
correct working diagnosis, and the scenario's stabilisation pathway.

Repeated correct actions earn no duplicate credit. Incorrect medication
parameters, unsafe procedures, unsupported diagnostic certainty and missed
priority windows have explicit consequences. Clicking every option cannot pass.

Frozen debriefs contain case and rubric versions and are never regraded.
If an active case version no longer matches installed content, mutation is
blocked; saved completed reports remain readable. Restart creates a new
attempt rather than overwriting the old one. Clearing browser storage still
removes device-only progress: encounter/progress reports and a raw simulator
backup can be downloaded. No cross-device synchronisation is claimed.

## Optional patient conversation and voice

Text questions are matched against a separate, case-specific patient-facts
allowlist containing only authored ASK responses and public identity. Supported
natural-language variants reveal those exact facts and pass the corresponding
ASK action through the same deterministic engine as the button. Repeated
questions reuse existing checklist coverage. Unknown, unrelated, diagnosis,
examination, medication and investigation questions never earn history credit
or reveal results. This deliberately conservative matcher is not a general
medical NLP system; unrecognized questions receive an honest don't-know reply.

Conversation turns are optional fields in the existing versioned device-local
attempt. Legacy attempts without them remain readable. The transcript is
included in a downloaded encounter report. Existing patient interaction buttons,
official score, rubric, result, timeline and historical OSCE data remain
available and authoritative.

The optional model adapter is provider-independent at the simulation boundary.
Only a strictly allowlisted **presentation style** for the patient, or
**prioritisation** of fixed educational cards, is accepted from the model.
It cannot compose clinical dialogue, patient facts, examination findings,
investigation results, diagnoses, prescriptions, vitals, state transitions,
scores or pass/fail results. The application renders all patient responses and
tutor text from local authored facts and frozen checklist data. The server
accepts no student transcript, audio, patient object, credentials or arbitrary
URL, applies input validation, same-origin checks, bounded per-process request
limits, an 8-second timeout, a response-size limit and a cooldown on failure.
The optional Ollama-compatible adapter permits **loopback-hosted models only**.
Configuration stays server-side in `MEDOSCE_AI_PROVIDER=ollama`,
`MEDOSCE_OLLAMA_URL`, and `MEDOSCE_OLLAMA_MODEL`; an optional
`MEDOSCE_MODEL_TOKEN` remains server-side. No model is configured or running in
this workspace, and no model quality, hardware support, hosted inference or
free cloud quota is claimed. At the time of this implementation, this workspace
has no installed Ollama binary or attached NVIDIA GPU. A local CPU model still
requires external setup, memory, disk space and runtime provisioning; test that
it fits the selected deployment before enabling it.

Voice uses browser-native `SpeechRecognition` (including its prefixed variant)
and `speechSynthesis`, without a paid speech API or added dependency.
Recognition is offered only over a secure context when the browser exposes it.
Since browsers may send recognition audio to a browser-selected service or may
process it on-device, the microphone is opt-in with an explicit disclosure.
The app does not store, upload or send audio to its model adapter; it stores
only the learner-edited transcript and authored patient response. Recognition
is never auto-submitted. Speech output is separately capability-detected and
the visible response remains available on every unsupported or failed path.
Automated checks use mocked browser speech APIs; real microphone permissions,
speech services, installed voices and audio playback were **not** tested in
this environment.

Post-encounter feedback is computed deterministically from the frozen result,
recorded checklist and explicit communication phrase counts. Those phrase
counts are openly labelled as heuristic, not a validated interpersonal
assessment. If a local model is configured, it may only reorder available
feedback cards; it cannot write content or update the official debrief. The
feedback remains useful with all AI/model options turned off.

## Verification commands

```sh
pnpm test:medosce:simulation
pnpm test:medosce:phase3
pnpm test:medosce
pnpm test:medosce:assessment
pnpm test:medosce:store
pnpm test:medosce:timer
pnpm run typecheck:libs
pnpm --filter @workspace/api-server typecheck
pnpm --filter @workspace/medosce-ai typecheck
```

Use the managed application workflows for browser verification. Root workspace
typechecking also checks the separate project film, which has pre-existing
DOM/animation typing errors unrelated to the clinical application.
