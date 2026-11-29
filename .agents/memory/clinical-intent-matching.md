---
name: Clinical intent matching
description: Durable matching rules for local OSCE patient conversations.
---

Local scripted patient conversations should normalize learner text, match single-word stems with word boundaries, and rank the most specific multi-word intent before shorter matches.

**Why:** Naive substring matching made “anywhere” trigger the site intent through “where,” and generic terms such as “pressure” could override a more relevant risk-factor question.

**How to apply:** Keep patient-response intents separate from checklist scoring keys, add natural clinical synonyms to both when appropriate, and maintain regression cases for boundaries, duplicate prompts, unrelated text, and multi-intent questions.

Four-domain scores should be calculated only from unique covered checklist items, with each domain retaining its 25-point maximum. Keep the original equal-item formula scoped to the legacy rubric; explicitly version weighted educational rubrics.

**Why:** Independent transcript keyword bonuses allowed unrelated wording to raise the final score without completing a checklist item.

**How to apply:** Derive each domain score from its rubric's checklist coverage and explicit penalties; never award extra points for repeating a question or mentioning score keywords without a matched intent. Preserve historical scores as snapshots rather than regrading them when the rubric changes.