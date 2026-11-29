# MedOSCE platform upgrade

## Inventory and recoverable baseline

The working tree was clean before this upgrade. The baseline is recoverable at
`2fa3979903bc6a46199fb6b9a0ad01f460f2059f`.

- Existing application: React/Vite, Wouter, React Query, Tailwind, Radix controls;
  Express API with generated OpenAPI clients and validators.
- Existing routes: `/`, `/practice/:id`, `/results/:id`.
- Existing content: 100 unique catalog outlines, six preserved original stations
  and ten additional runnable stations. The other 84 outlines are unavailable.
- Existing learning content was entirely OSCE content: no flashcards, case-library
  module, question bank, dashboard, analytics, learning plans or achievements.
- No authentication is mounted. The database schema is empty; the learner's
  existing data consists of browser-local session snapshots and a latest-result
  snapshot. Active API sessions live in process memory. No provider migration
  or authentication addition is needed for this redesign.
- The unrelated project film and canvas are separate artifacts and not replaced.
- All seven supplied screenshots were inspected as references for hierarchy,
  navigation and learning interfaces, not copied as layouts or fabricated data.

Fresh pre-edit verification:

| Check | Baseline |
| --- | --- |
| `pnpm test:medosce` | 173 passing checks |
| `pnpm run typecheck` | Fails in the unrelated film: DOM types and animation transition types |
| MedOSCE web production build | Pass |
| API production build | Pass |
| API typecheck | Pass |

## Assessment versions

`legacy-v1` retains the original matcher, six-item checklist, domain labels and
scoring formula. API clients omitting a version continue using that version.
Stored historical results are snapshots, not inputs to the new scoring engine.

New app runs explicitly select `clinical-v2`, an authored **draft educational**
rubric requiring qualified clinical and local-guideline review. It is not a
validated examination or patient-care tool.

The new rubric has four domains worth 25 points each:

1. History-taking: unique matched scenario-specific history and risk questions.
2. Clinical examination: explicit focused examination and consent/technique.
3. Clinical reasoning and diagnosis: separate investigation selection,
   interpretation, differential and working diagnosis.
4. Management and communication: introduction/consent, management, safety and
   shared planning.

Critical criteria carry greater weight than supporting criteria. For each domain:
`max(0, round(25 × covered weight / available weight) − domain penalties)`.
The overall score is the sum of the four displayed domain scores. Unsafe
management deducts 12 management/communication points; unsupported diagnostic
certainty deducts 8 reasoning points. Missed critical criteria and unsafe
decisions are separately reported. Duplicate actions add no credit.

Structured choices record decisions, not invented examination findings or new
test results. Ordering an investigation does not complete interpretation.
Differential selection does not complete final diagnosis. Arbitrary keywords
in free text cannot complete non-history decisions: use the explicit choices
or an exact authored decision statement. Scripted patient conversation is
preserved and remains available through typed questions.

Completion freezes its result and timestamp. Re-completion returns the identical
result; later messages return a conflict instead of mutating the assessment.

## Repeatable checks

- `pnpm test:medosce`: original conversation and legacy scoring regressions.
- `pnpm test:medosce:assessment`: versioned scoring and integration checks across
  every runnable station; catalog availability, duplicate credit, inappropriate
  choices, order/interpretation separation, diagnosis separation, score/feedback
  reconciliation, legacy defaults and immutable completion.
- `pnpm test:medosce:store`: legacy migration, frozen results, safe backup
  merging, unreadable/future records, quota failure, retry and cross-tab updates.
- `pnpm --filter @workspace/api-server typecheck`
- `pnpm --filter @workspace/medosce-ai typecheck`
- `pnpm --filter @workspace/api-server build`
- `PORT=5000 BASE_PATH=/ pnpm --filter @workspace/medosce-ai build`

Tests use the shared development proxy, not private service ports. No production
publishing is part of this work.

Final verification:

| Check | Result |
| --- | --- |
| Legacy conversation/scoring suite | 173 checks passed |
| Versioned assessment/API suite | 1,335 checks passed across all 16 runnable stations |
| Learner-store and rubric-selection suite | 34 checks passed |
| Total automated assertions | 1,542 passed |
| Shared library, affected API and web typechecks | Pass |
| Affected API and web production builds | Pass, with the non-blocking warnings below |
| Consolidated browser study journey | Pass |
| Responsive primary-route sweep | 11 routes at 1280×800, 768×1024 and 390×844; no horizontal overflow |

The single browser pass covered empty data, profile save/reload, catalog filters
and availability, typed and structured practice, scoring reconciliation, unsafe
actions, immutable results, learning-plan actions, dashboard/analytics/achievements,
flashcard ratings and difficult revision, MCQ practice/timed submission/bookmarks,
case reveal/completion, export/import without duplication, storage-failure recovery,
mobile navigation and a separate legacy-migration context. Follow-up fixes exposed
persisted MCQ session summaries in the question bank, corrected time-label rounding,
and explicitly selected the original checklist for unversioned snapshots. The latter
is covered by the final rubric-selection assertions.

## Delivered interfaces and behavior

- The existing web artifact now has Dashboard, OSCE Practice, Clinical Cases,
  Flashcards, Question Bank, My Learning, Performance Analytics, Achievements,
  Settings and Help. Desktop navigation collapses; mobile/tablet navigation uses
  a drawer with keyboard focus handling. Breadcrumbs, route titles, global search,
  learner-derived notifications and local profile controls work.
- The requested palette is implemented as reusable tokens. Controls, surfaces,
  focus treatment and reduced-motion behavior are shared components/utilities.
- Dashboard and analytics derive their counts, scores, streaks and time from the
  shared learner record. A new learner sees zeros and clear empty states. Historical
  domain averages are separated by rubric rather than mixing different domains.
- All 100 catalog IDs and availability states remain intact. Specialty, difficulty,
  completion and title filters work; original blueprints remain inspectable.
- The structured encounter has introduction, history, examination, investigations,
  interpretation, differential, diagnosis and management stages, plus typed
  scripted-patient questions, instructions, transcript, timer and checklist.
- The OSCE exam countdown retains elapsed-clock behavior, including hidden tabs.
  Separately measured visible-tab study seconds power learner metrics. Unknown
  historical durations and completion dates are not invented during migration.
- Learner records have stable attempt IDs, rubric versions and frozen results.
  Migration reads original snapshots without deleting them. Unreadable or future
  learner schemas are protected against overwrite. Backup imports validate content,
  reject unrelated keys and preserve existing records on conflicts. Storage errors
  are visible, with retry and backup actions.
- Flashcards: 23 authored cards in seven subject decks, flip/reveal, Know/Don't know,
  saved difficult cards, due revision and local 1/3/7/14/30-day scheduling.
- Question Bank: 14 authored questions with explanations, subject filtering,
  practice/timed sessions, bookmarks, persisted performance and incorrect revision.
- Clinical Cases: six authored teaching vignettes with demographics, complaint,
  history, examination, investigation selection/result-availability, differential,
  provisional diagnosis, management and learning points, plus specialty/difficulty
  filtering and saved reading completion.
- My Learning includes persistent goals and attempt history. Feedback can add
  revision goals. Achievements derive from actual saved activity. Settings edit the
  profile and daily goal, export/import backups and confirm module-specific resets.
  Resets do not erase original OSCE records or measured activity history.

## Explicit limitations and review requirements

- Clinical content and the new assessment are authored educational drafts. Qualified
  clinical and local-guideline review is still required; no medical validation,
  official examination pass, predictive ranking or cross-user comparison is claimed.
- Missing critical safety steps or inappropriate decisions trigger **Safety review
  required**, regardless of the numerical score. Unsafe choices also produce
  improvement areas and revision topics, even if every positive criterion was met.
- Typed interaction uses local phrase matching, not a general-purpose medical AI.
  Non-history credit requires a structured decision or its exact authored wording;
  the workspace explains this constraint. Selecting a clinical action records an
  intended simulated action, not proof of real-world examination competence.
- No diagnostic reports or numeric test results are fabricated. Where results are
  not provided, cases and interpretation prompts say so and diagnoses stay
  provisional; learners must not infer an unprovided tracing, laboratory or scan.
- The remaining 84 stations are intentionally unavailable. New learning modules
  have a finite initial authored library, not a complete medical curriculum.
- Progress is browser-local, not authenticated or cloud-backed. Clearing browser
  storage loses data unless exported first. Active API sessions remain in process
  memory; a server restart requires a fresh attempt, with the old local transcript
  retained and an honest restart explanation.
- Existing corrupt data is preserved for recovery/export rather than guessed or
  deleted. A protected unreadable learner record needs deliberate recovery before
  another backup can overwrite it.
- Timed-question session state is held in the current page until submission;
  submitted performance and practice answers persist, but unfinished timed-test
  answers are not promised to survive closing/reloading the page.
- Workspace-wide typechecking remains blocked by pre-existing film-artifact errors.
  No film source or database provider was changed. The web build retains a
  non-blocking tooltip sourcemap warning and a bundle-size warning.
- Nothing has been published to production.

## Exact changed file list

Application and assessment:

```text
artifacts/api-server/src/lib/clinical-assessment.ts
artifacts/api-server/src/lib/medosce.ts
artifacts/api-server/src/routes/medosce.ts
artifacts/medosce-ai/index.html
artifacts/medosce-ai/src/App.tsx
artifacts/medosce-ai/src/index.css
artifacts/medosce-ai/src/components/kit.tsx
artifacts/medosce-ai/src/components/shell.tsx
artifacts/medosce-ai/src/content/cases.ts
artifacts/medosce-ai/src/content/flashcards.ts
artifacts/medosce-ai/src/content/mcqs.ts
artifacts/medosce-ai/src/lib/derived.ts
artifacts/medosce-ai/src/lib/store.ts
artifacts/medosce-ai/src/lib/store.test.ts
artifacts/medosce-ai/src/lib/types.ts
artifacts/medosce-ai/src/lib/use-active-timer.ts
artifacts/medosce-ai/src/lib/use-start-station.ts
artifacts/medosce-ai/src/pages/analytics.tsx
artifacts/medosce-ai/src/pages/clinical-cases.tsx
artifacts/medosce-ai/src/pages/dashboard.tsx
artifacts/medosce-ai/src/pages/flashcards.tsx
artifacts/medosce-ai/src/pages/misc.tsx
artifacts/medosce-ai/src/pages/my-learning.tsx
artifacts/medosce-ai/src/pages/not-found.tsx
artifacts/medosce-ai/src/pages/osce-library.tsx
artifacts/medosce-ai/src/pages/practice.tsx
artifacts/medosce-ai/src/pages/question-bank.tsx
artifacts/medosce-ai/src/pages/results.tsx
```

Contract, generated outputs, tests and project records:

```text
lib/api-spec/openapi.yaml
lib/api-client-react/src/generated/api.schemas.ts
lib/api-zod/src/generated/api.ts
lib/api-zod/src/generated/types/index.ts
lib/api-zod/src/generated/types/assessmentCriterion.ts
lib/api-zod/src/generated/types/assessmentCriterionCategory.ts
lib/api-zod/src/generated/types/clinicalAction.ts
lib/api-zod/src/generated/types/clinicalAssessment.ts
lib/api-zod/src/generated/types/clinicalAssessmentRubricVersion.ts
lib/api-zod/src/generated/types/practiceMessageInput.ts
lib/api-zod/src/generated/types/practiceResults.ts
lib/api-zod/src/generated/types/practiceResultsRubricVersion.ts
lib/api-zod/src/generated/types/practiceSession.ts
lib/api-zod/src/generated/types/practiceSessionInput.ts
lib/api-zod/src/generated/types/practiceSessionInputRubricVersion.ts
lib/api-zod/src/generated/types/practiceSessionRubricVersion.ts
lib/api-zod/src/generated/types/station.ts
scripts/test-medosce-assessment.mjs
package.json
.replit
.agents/memory/clinical-intent-matching.md
docs/medosce-upgrade.md
```
