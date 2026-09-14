---
name: Clinical intent matching
description: Durable matching rules for local OSCE patient conversations.
---

Local scripted patient conversations should normalize learner text, match single-word stems with word boundaries, and rank the most specific multi-word intent before shorter matches.

**Why:** Naive substring matching made “anywhere” trigger the site intent through “where,” and generic terms such as “pressure” could override a more relevant risk-factor question.

**How to apply:** Keep patient-response intents separate from checklist scoring keys, add natural clinical synonyms to both when appropriate, and maintain regression cases for boundaries, duplicate prompts, unrelated text, and multi-intent questions.