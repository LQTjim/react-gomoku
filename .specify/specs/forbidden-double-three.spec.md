# Forbidden Double-Three Rule Spec

> Status: draft  
> Related specs:
> - `board-and-win-detection.spec.md`
> - `game-rules-and-match-flow.spec.md`
> - `undo-and-series-flow.spec.md`

---

## 1. Scope

- **Goal**
  - Define how the optional "forbid double-three for Black" rule works.
  - Specify how the rules engine detects a double-three pattern for a candidate move.
  - Specify how illegal (forbidden) moves are handled at the engine and match levels.
- **Non-goals**
  - Full Renju/連珠全部禁手（如四四、長連禁）規則。
  - Complex AI behavior that exploits or avoids forbidden moves (future work).

---

## 2. Configuration & Applicability

- The forbidden double-three rule is controlled by:

  - `RuleSettings.forbidDoubleThree: boolean` (already defined in `MatchSettings`).

- Applicability:

  - When `forbidDoubleThree === true`:
    - The rule applies **only to Black**.
    - White is never forbidden from playing a double-three in v1.
  - When `forbidDoubleThree === false`:
    - No special double-three check is performed; any empty cell is allowed (subject
      to normal board bounds / occupancy checks).

---

## 3. Informal Double-Three Definition

- A move by Black at `(row, col)` is a **double-three** if, immediately after placing
  a black stone at `(row, col)`:

  - There exist **at least two distinct open-three patterns** for Black that:
    - Are not overlapping such that they simply form a longer contiguous line that
      is effectively a four or more in a row.
    - Each individually represents "exactly three stones in a row" with open ends,
      where:
      - Placing another stone at one of the open ends would create a four-in-a-row
        with at least one further extension possible.

- For v1 (to keep implementation tractable and testable), we simplify:

  - We consider **open-three** patterns where:
    - Pattern form along a direction is:
      - `0 1 1 1 0` (0 = empty, 1 = black),
      - And it is not already part of an existing four-or-more line.
    - The sequence is aligned in one of four directions:
      - Horizontal, vertical, diagonal, anti-diagonal.

  - A double-three occurs if:

    - After hypothetically placing the stone at `(row, col)`, scanning in all four
      directions reveals **two or more distinct segments** matching `0 1 1 1 0`
      where the central three cells are (or include) `(row, col)`.

---

## 4. Engine Integration

We introduce a pure helper at the game/engine layer:

- `isForbiddenDoubleThreeMove(board: BoardState, row: number, col: number, player: Player, forbidDoubleThree: boolean): boolean`

Behavior:

- If `forbidDoubleThree === false`:
  - Always returns `false`.

- If `forbidDoubleThree === true` and `player !== 'black'`:
  - Always returns `false`.

- If `forbidDoubleThree === true` and `player === 'black'`:
  - If `(row, col)` is out of bounds or occupied:
    - Returns `false` (normal legality checks already reject this).
  - Else:
    - Simulate placing a black stone at `(row, col)` on a copy of the board.
    - Scan along all directions looking for `0 1 1 1 0` patterns.
    - If two or more such patterns exist (not counting continuous longer lines
      that exceed this pattern), return `true`; otherwise `false`.

---

## 5. Handling Forbidden Moves

### 5.1 Game Level

We extend `MOVE_PLAYED` semantics (from `board-and-win-detection.spec.md`) with:

- Before applying a move that is otherwise legal (in-bounds, empty cell, correct turn):
  - Call `isForbiddenDoubleThreeMove` with the current board, `(row, col)`, `player`,
    and `forbidDoubleThree` setting.
  - If it returns `true`:
    - Treat the move as **illegal**:
      - Do not modify the board.
      - Do not change `currentPlayer`.
      - Do not append to `moves`.
      - Do not change `outcome`.

The public API (`gameReducer`) remains unchanged; forbidden double-three is a subtype
of "illegal move" from the perspective of the caller.

### 5.2 Match Level

At `MatchState` / `matchReducer` level:

- Forbidden moves are seen the same as other illegal moves:
  - `GAME_MOVE_PLAYED` dispatch that results in no state change is simply ignored.
  - UI may choose to surface a message, but engine contract does not enforce this.

---

## 6. UI Implications (Minimal)

- The current basic UI does not need to explicitly display "forbidden move" messages
  in v1.
- In the future, we may:
  - Expose a reason code from the engine (e.g., `"illegal:occupied"`, `"illegal:forbidden_double_three"`).
  - Use this to display a toast or inline error.

---

## 7. Test Cases

These will live in a new test file, e.g. `src/game/__tests__/forbiddenDoubleThree.test.ts`
or be merged into `gameReducer.test.ts`.

### 7.1 Basic Forbidden Double-Three

1. **Simple double-three horizontal + vertical**

   - Construct a position where placing a black stone at the intersection of a
     nearly-open horizontal three and vertical three yields:
     - Horizontal pattern `0 1 1 1 0`.
     - Vertical pattern `0 1 1 1 0`.
   - With `forbidDoubleThree = true`:
     - `MOVE_PLAYED` for Black at that intersection:
       - Board remains unchanged.
       - `moves` unchanged.
       - `currentPlayer` stays Black.

2. **Non-forbidden single open three**

   - Position where a move only creates one `0 1 1 1 0` pattern.
   - With `forbidDoubleThree = true`:
     - Move is allowed:
       - Stone is placed.
       - `moves` length increases by 1.

3. **forbidDoubleThree = false**

   - Using the same board as in test case 1:
     - With `forbidDoubleThree = false`:
       - Move is allowed.
       - Stone is placed.

### 7.2 Only Black is Restricted

4. **White allowed to create double-three**

   - Same pattern as case 1, but now White is playing the stone.
   - With `forbidDoubleThree = true`:
     - Move is allowed for White.

### 7.3 Edge & Interaction Cases

5. **Move also completes a five-in-a-row**

   - If a move would simultaneously:
     - Create a five-in-a-row (win) and
     - Create patterns that look like open threes,
   - v1 behavior:
     - Winning condition takes precedence; we do **not** classify this as a
       forbidden double-three.
     - The move is allowed and results in a win.

6. **Near-board-edge patterns**

   - Ensure that we correctly handle patterns at board edges (no out-of-bounds
     indexing).
   - Example: open-three pattern where one side is at the board edge but still
     effectively blocked (`1 1 1 0` at edge is **not** counted as `0 1 1 1 0`).


