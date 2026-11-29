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

## Verification commands

```sh
pnpm test:medosce:simulation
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
