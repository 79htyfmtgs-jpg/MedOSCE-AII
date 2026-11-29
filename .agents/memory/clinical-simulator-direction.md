---
name: Clinical simulator product constraints
description: User requirements for a separate deterministic clinical simulator and clinical-content honesty.
---

MedOSCE must keep three distinct environments: OSCE Practice, Clinical Simulator, and Clinical Case Library. The new simulator does not replace the OSCE workflow or silently mix its eight-domain assessment with historical four-domain OSCE scores.

ClinSim is functional/UX inspiration only: do not copy its source, branding, wording, proprietary assets, cases or exact interface. Keep the existing MedOSCE premium teal/white/grey/gold direction.

Clinical cases are fictional educational simulations. Use deterministic case-specific progression, treatment effects, unsafe-action consequences, explicit passing criteria and versioned attempts. A diagnosis by itself must never cure or stabilise a patient, and clicking everything must not pass.

Start with a small number of thoroughly tested authored cases rather than claiming hundreds or claiming guideline validation. Show investigation results only when explicitly authored, preserve uncertainty, and cite checked authoritative medication guidance. Do not present the software as real-patient treatment advice or imply independent clinical sign-off.

Preserve existing routes, stations, records, authentication and storage architecture. Guest/device-local progress is acceptable; no mandatory paid APIs, AI services or unnecessary dependencies.

Optional AI additions must preserve deterministic buttons and operate only within a case-scoped fact allowlist. Keep model configuration server-side; reject generated clinical facts and let the simulation engine remain the only authority for scores, vitals, decisions and results. Voice recognition is browser/provider-dependent and needs explicit microphone disclosure, editable transcripts and a text fallback.

**Why:** these are explicit standing constraints in the user's advanced clinical simulation brief.

**How to apply:** use these rules when expanding simulator content, state transitions, clinical protocols, assessments and reports. Keep fictional teaching parameters distinct from sourced guideline recommendations and qualified clinical review.
