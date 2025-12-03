# [FEATURE_NAME] Spec

> Status: [draft | accepted | superseded]
> Related tickets/PRs: [links or IDs]

---

## 1. Scope

- **Goal**: What user-visible behavior or rule does this feature change or introduce?
- **Non-goals**: What is explicitly out of scope for this spec?
- **Modes affected**:
  - [ ] Local PvP
  - [ ] Player vs AI
  - [ ] Both

---

## 2. Game Rules & Behavior

Describe the **rules** and **behavior** changes in plain language, focusing on things that
can be tested.

- **Rules changed or added**:
  - ...
- **Edge cases**:
  - ...
- **Forbidden / invalid states** (if any):
  - ...

If this feature touches undo, series structure, or animation behavior, clearly state how:

- Undo impact (if any):
  - ...
- Series / match flow impact (if any):
  - ...
- Coin flip / animations impact (if any):
  - ...

---

## 3. State Model

Define how this feature affects the reducer state and other pure data structures.

- **New or changed state fields**:
  - `GameState`: ...
  - `MatchState`: ...
  - `SettingsState`: ...
  - Other:
    - ...

- **Invariants** (must always hold true):
  - ...

---

## 4. Actions & Transitions

List the actions (events) relevant to this feature and describe their effects on state.

- **Actions**:
  - `GAME_START`: ...
  - `MOVE_PLAYED`: ...
  - `UNDO_REQUESTED`: ...
  - `SERIES_COMPLETE`: ...
  - `SETTINGS_UPDATED`: ...
  - Other:
    - ...

For each action, specify:

- Preconditions (when is this action valid?)
- Postconditions (what must be true after handling this action?)

---

## 5. UI & UX

Describe how the UI should behave, in terms of:

- **Components affected**:
  - ...
- **User flows**:
  - ...
- **Error / disabled states** (e.g., when undo is disabled and why):
  - ...

Mobile-first constraints (if relevant):

- Layout expectations:
  - ...
- Tap targets / interactions:
  - ...

---

## 6. AI Behavior (If Applicable)

If this feature affects AI logic, specify how for each relevant difficulty level.

- **Levels impacted**:
  - [ ] Level 1 (Random)
  - [ ] Level 2 (Immediate win)
  - [ ] Level 3 (Immediate win + block)
  - [ ] Level 4 (Threat extension)
  - [ ] Level 5 (Search-based)

For each impacted level, describe:

- New heuristics or rules
- Changes in move ordering or priorities

---

## 7. Test Cases

Translate the rules above into concrete, automatable test cases.

- **Happy path scenarios**:
  1. ...
  2. ...

- **Edge cases**:
  1. ...
  2. ...

- **Negative cases** (invalid moves, forbidden actions, etc.):
  1. ...
  2. ...

For each test, note:

- Initial board / match state
- Actions taken (sequence)
- Expected final state and/or visible outcome

---

## 8. Open Questions / TODOs

List any intentionally deferred decisions or follow-ups.

- TODO:
  - ...

# Feature Specification: [FEATURE NAME]

**Feature Branch**: `[###-feature-name]`  
**Created**: [DATE]  
**Status**: Draft  
**Input**: User description: "$ARGUMENTS"

## User Scenarios & Testing *(mandatory)*

<!--
  IMPORTANT: User stories should be PRIORITIZED as user journeys ordered by importance.
  Each user story/journey must be INDEPENDENTLY TESTABLE - meaning if you implement just ONE of them,
  you should still have a viable MVP (Minimum Viable Product) that delivers value.
  
  Assign priorities (P1, P2, P3, etc.) to each story, where P1 is the most critical.
  Think of each story as a standalone slice of functionality that can be:
  - Developed independently
  - Tested independently
  - Deployed independently
  - Demonstrated to users independently
-->

### User Story 1 - [Brief Title] (Priority: P1)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value and why it has this priority level]

**Independent Test**: [Describe how this can be tested independently - e.g., "Can be fully tested by [specific action] and delivers [specific value]"]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]
2. **Given** [initial state], **When** [action], **Then** [expected outcome]

---

### User Story 2 - [Brief Title] (Priority: P2)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value and why it has this priority level]

**Independent Test**: [Describe how this can be tested independently]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]

---

### User Story 3 - [Brief Title] (Priority: P3)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value and why it has this priority level]

**Independent Test**: [Describe how this can be tested independently]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]

---

[Add more user stories as needed, each with an assigned priority]

### Edge Cases

<!--
  ACTION REQUIRED: The content in this section represents placeholders.
  Fill them out with the right edge cases.
-->

- What happens when [boundary condition]?
- How does system handle [error scenario]?

## Requirements *(mandatory)*

<!--
  ACTION REQUIRED: The content in this section represents placeholders.
  Fill them out with the right functional requirements.
-->

### Functional Requirements

- **FR-001**: System MUST [specific capability, e.g., "allow users to create accounts"]
- **FR-002**: System MUST [specific capability, e.g., "validate email addresses"]  
- **FR-003**: Users MUST be able to [key interaction, e.g., "reset their password"]
- **FR-004**: System MUST [data requirement, e.g., "persist user preferences"]
- **FR-005**: System MUST [behavior, e.g., "log all security events"]

*Example of marking unclear requirements:*

- **FR-006**: System MUST authenticate users via [NEEDS CLARIFICATION: auth method not specified - email/password, SSO, OAuth?]
- **FR-007**: System MUST retain user data for [NEEDS CLARIFICATION: retention period not specified]

### Key Entities *(include if feature involves data)*

- **[Entity 1]**: [What it represents, key attributes without implementation]
- **[Entity 2]**: [What it represents, relationships to other entities]

## Success Criteria *(mandatory)*

<!--
  ACTION REQUIRED: Define measurable success criteria.
  These must be technology-agnostic and measurable.
-->

### Measurable Outcomes

- **SC-001**: [Measurable metric, e.g., "Users can complete account creation in under 2 minutes"]
- **SC-002**: [Measurable metric, e.g., "System handles 1000 concurrent users without degradation"]
- **SC-003**: [User satisfaction metric, e.g., "90% of users successfully complete primary task on first attempt"]
- **SC-004**: [Business metric, e.g., "Reduce support tickets related to [X] by 50%"]
