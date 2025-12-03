<!--
Sync Impact Report
- Version change: none -> v0.1.0
- Modified principles: none (initial version)
- Added sections: Principles, Governance, Metadata
- Removed sections: none
- Templates requiring updates:
  - ✅ .specify/templates/spec-template.md
  - ✅ .specify/templates/plan-template.md
  - ✅ .specify/templates/tasks-template.md
- Follow-up TODOs:
  - TODO(RATIFICATION_DATE): Decide and record the original adoption date for this constitution.
  - TODO(DOCUMENTATION_SYNC): Align README / docs with these principles when they exist.
-->

# React Gomoku Project Constitution

## Metadata

- Project: React Gomoku
- Constitution Version: v0.1.0
- Ratification Date: TODO(RATIFICATION_DATE)
- Last Amended Date: 2025-12-03
- Owners: Core maintainers of the React Gomoku project

---

## Principle 1 — Spec-Driven Development (SDD)

### Name
Spec-First Feature Flow

### Non-Negotiable Rules

- Every non-trivial change (features, behavior changes, game rules, AI logic, persistence)
  **MUST** have a written spec **before** implementation work starts.
- Specs **MUST** live under `.specify/specs/` and use the project `spec-template`.
- Each PR that changes behavior **MUST** reference at least one spec section that defines
  the intended behavior.
- If actual behavior disagrees with an accepted spec, either:
  - The implementation is wrong and **MUST** be fixed, or
  - The spec is outdated and **MUST** be amended first (with versioned review).

### Rationale

The core of this project is game rules and AI behavior, which are subtle and easy to get
wrong. SDD keeps rules explicit, makes edge cases testable, and ensures future changes
are driven by clear intent rather than ad-hoc tweaks.

---

## Principle 2 — Rules Engine Separated from UI

### Name
Board & Rules Decoupling

### Non-Negotiable Rules

- Game rule evaluation (legal moves, wins, draws, forbidden moves like double-three,
  undo semantics) **MUST NOT** live inside React components.
- Board representation, rules evaluation, and match series logic **MUST** be implemented
  as pure TypeScript modules and/or reducer logic.
- React components **MUST** treat the rules engine as a black box:
  - They call pure functions / dispatch actions.
  - They do not embed game rules in JSX conditionals or ad-hoc computations.

### Rationale

Separating rules from UI keeps the game logic testable, reusable, and independent from
rendering concerns. It makes AI, alternative UIs, and future platforms (e.g., CLI,
different frontends) much easier to support.

---

## Principle 3 — Testability from Spec

### Name
Specs as Test Sources

### Non-Negotiable Rules

- Every spec **MUST** define concrete, testable scenarios (happy path, edge cases,
  and failure modes) that can be mapped to automated tests.
- Vitest tests **SHOULD** reference spec sections (by title or ID) in descriptions or
  comments when practical.
- New behavior without at least one automated test **SHOULD NOT** be merged unless
  explicitly justified in the spec and PR.

### Rationale

Specs are only useful if they can be enforced. Encoding scenarios as tests makes the
rules executable and prevents regressions when AI difficulty or rules evolve.

---

## Principle 4 — Match Flow & UX Integrity

### Name
Coherent Match & Undo Flow

### Non-Negotiable Rules

- Series structure (best-of-three, undo limits, decider game constraints) **MUST**
  be defined and kept in sync between:
  - Specs
  - Reducer state shape
  - UI behavior
- Undo behavior (when enabled, how many moves are rewound, and in which modes)
  **MUST** be explicitly specified and tested.
- Coin-flip animation behavior (blocking interaction, skippable behavior, result
  handling) **MUST** be treated as part of the spec, not just a visual effect.

### Rationale

Gomoku is highly stateful. Inconsistent series/undo/animation behavior leads to bugs
that feel like "the game cheated". Encoding flow and UX rules keeps the experience
predictable.

---

## Principle 5 — Mobile-First, Minimal Friction

### Name
Mobile-First Playability

### Non-Negotiable Rules

- The game **MUST** be comfortably playable on mobile screens:
  - Tap targets for cells and controls must be reasonably sized.
  - Layout **MUST** remain usable on narrow viewports.
- Keyboard control is **optional**; tap/mouse interactions are the primary input.
- Settings that materially affect rules (board size, undo limits, forbidden moves,
  AI difficulty) **MUST** be configured in a pre-game modal and locked for the
  lifetime of a series.

### Rationale

The default environment is a browser on a mobile or laptop. Prioritizing simple,
touch-friendly interactions matches the expected usage and keeps the UI focused.

---

## Governance

### Amendment Procedure

- Any contributor may propose a constitution change by:
  - Opening a PR that:
    - Edits this file, and
    - Updates the Sync Impact Report at the top.
  - Including a short rationale in the PR description.
- Amendments **MUST** be reviewed by at least one other contributor familiar with
  the project's rules/architecture.

### Versioning Policy

- `Constitution Version` follows semantic versioning:
  - **MAJOR**: Backward-incompatible governance or principle changes, or removal /
    redefinition of existing principles.
  - **MINOR**: Adding new principles or significantly expanding guidance for existing
    principles.
  - **PATCH**: Clarifications, wording changes, typo fixes, or non-semantic refinements.
- When changing the version:
  - Update the version string in the Metadata section.
  - Update `Last Amended Date` to the current date (`YYYY-MM-DD`).
  - Update the Sync Impact Report to reflect the change.

### Compliance Expectations

- New specs, templates, and core architecture changes **SHOULD** be checked against
  these principles during review.
- If an implementation needs to intentionally violate a principle (e.g., quick spike),
  the deviation **MUST** be:
  - Documented in the relevant spec or PR, and
  - Accompanied by a TODO or follow-up issue to bring it back into compliance.

# [PROJECT_NAME] Constitution
<!-- Example: Spec Constitution, TaskFlow Constitution, etc. -->

## Core Principles

### [PRINCIPLE_1_NAME]
<!-- Example: I. Library-First -->
[PRINCIPLE_1_DESCRIPTION]
<!-- Example: Every feature starts as a standalone library; Libraries must be self-contained, independently testable, documented; Clear purpose required - no organizational-only libraries -->

### [PRINCIPLE_2_NAME]
<!-- Example: II. CLI Interface -->
[PRINCIPLE_2_DESCRIPTION]
<!-- Example: Every library exposes functionality via CLI; Text in/out protocol: stdin/args → stdout, errors → stderr; Support JSON + human-readable formats -->

### [PRINCIPLE_3_NAME]
<!-- Example: III. Test-First (NON-NEGOTIABLE) -->
[PRINCIPLE_3_DESCRIPTION]
<!-- Example: TDD mandatory: Tests written → User approved → Tests fail → Then implement; Red-Green-Refactor cycle strictly enforced -->

### [PRINCIPLE_4_NAME]
<!-- Example: IV. Integration Testing -->
[PRINCIPLE_4_DESCRIPTION]
<!-- Example: Focus areas requiring integration tests: New library contract tests, Contract changes, Inter-service communication, Shared schemas -->

### [PRINCIPLE_5_NAME]
<!-- Example: V. Observability, VI. Versioning & Breaking Changes, VII. Simplicity -->
[PRINCIPLE_5_DESCRIPTION]
<!-- Example: Text I/O ensures debuggability; Structured logging required; Or: MAJOR.MINOR.BUILD format; Or: Start simple, YAGNI principles -->

## [SECTION_2_NAME]
<!-- Example: Additional Constraints, Security Requirements, Performance Standards, etc. -->

[SECTION_2_CONTENT]
<!-- Example: Technology stack requirements, compliance standards, deployment policies, etc. -->

## [SECTION_3_NAME]
<!-- Example: Development Workflow, Review Process, Quality Gates, etc. -->

[SECTION_3_CONTENT]
<!-- Example: Code review requirements, testing gates, deployment approval process, etc. -->

## Governance
<!-- Example: Constitution supersedes all other practices; Amendments require documentation, approval, migration plan -->

[GOVERNANCE_RULES]
<!-- Example: All PRs/reviews must verify compliance; Complexity must be justified; Use [GUIDANCE_FILE] for runtime development guidance -->

**Version**: [CONSTITUTION_VERSION] | **Ratified**: [RATIFICATION_DATE] | **Last Amended**: [LAST_AMENDED_DATE]
<!-- Example: Version: 2.1.1 | Ratified: 2025-06-13 | Last Amended: 2025-07-16 -->
