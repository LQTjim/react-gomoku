# Move History & Undo Rewind Spec

> Status: draft  
> Related specs:
> - `board-and-win-detection.spec.md`
> - `undo-and-series-flow.spec.md`

---

## 1. Scope

- **Goal**
  - Introduce an explicit move history model for each game.
  - Precisely define how "rewind last round" for undo is implemented based on move history.
  - Ensure the history structure is usable for:
    - Undo semantics (round-based rewind).
    - Future features like move list display, replay, and AI analysis.
- **Non-goals**
  - Changing win/draw rules (already defined).
  - Changing series flow rules (already defined).

---

## 2. Move History Model

### Move Entry

Each move in a single game is represented as:

- `MoveEntry`:
  - `player: Player` (`'black' | 'white'`)
  - `row: number`
  - `col: number`

### Move History

- `MoveHistory = MoveEntry[]`

- Semantics:
  - The i-th entry (`moves[i]`) is the i-th move played in the game.
  - The history is **append-only** during normal play:
    - Each legal `MOVE_PLAYED` appends exactly one `MoveEntry`.
  - Undo operations truncate the history:
    - Undo removes the last 1 or 2 entries depending on the case (see below).

---

## 3. GameState Extensions

We extend `GameState` (from `board-and-win-detection.spec.md`) with a `moves` field:

- `GameState` (extended):
  - `board: BoardState`
  - `currentPlayer: Player`
  - `outcome: GameOutcome`
  - `moves: MoveHistory`

Invariants:

- `moves.length` is always equal to the number of non-empty cells on the board.
- Replaying all moves from an empty board in order yields the current board state.

---

## 4. MOVE_PLAYED Behavior (Updated)

On a legal move:

- Append `MoveEntry` to `moves`:
  - `moves.push({ player, row, col })`.
- Place stone on `board`.
- Check win/draw as before.
- Toggle `currentPlayer` if game remains in progress.

On an illegal move:

- `moves` and `board` remain unchanged.
- `outcome` and `currentPlayer` unchanged.

---

## 5. Undo Rewind Semantics (Precise)

Undo is triggered at the **match** level (`UNDO_REQUESTED`) but operates on
per-game `GameState.moves`.

Let:

- `moves = currentGameState.moves`
- `k = moves.length - 1` (index of last move, if any).
- `P` = player requesting undo (must be equal to `currentGameState.currentPlayer`).

### Case A: No Moves

- If `moves.length === 0`:
  - Undo is not allowed (preconditions should have prevented this).
  - Reducer is free to no-op.

### Case B: Single Move

- If `moves.length === 1`:
  - Let `m0 = moves[0]`.
  - Preconditions guarantee `m0.player === P` (P must be the one who played).
  - Undo behavior:
    - Clear `moves` (becomes `[]`).
    - Reset `board` to all empty cells.
    - `currentPlayer` becomes `P`.
    - `outcome.status = 'in_progress'`.

### Case C: Two or More Moves

- If `moves.length >= 2`:
  - Let `m_last = moves[k]` and `m_prev = moves[k - 1]`.
  - Undo should remove the last **two** moves representing the last "round":
    - `moves.pop()` twice → remove `[m_prev, m_last]` from the end.
  - The resulting board is recomputed by:
    - Starting from an empty board.
    - Replaying all remaining entries in `moves` in order.
  - `currentPlayer` becomes `P` (the player who requested undo).
  - `outcome.status = 'in_progress'`.

> Note: With alternating turns enforced at the game level, `m_last.player` is
> always the opponent of `P` at the time of undo, and `m_prev.player === P`.

### Post-Undo Invariants

- After any undo:
  - `moves.length` matches the number of stones on the board.
  - `currentPlayer` is the player who requested undo.
  - No win/draw is recorded (`outcome.status = 'in_progress'`).

---

## 6. Integration with Match-Level Undo Counters

At the `MatchState` / `matchReducer` level:

- When undo is successfully applied:
  - The relevant player's undo counter is incremented.
  - `lastActionByPlayer[player]` becomes `'undo'`.
  - `lastActionByPlayer[opponent]` is unchanged.

Preconditions (already specified in `undo-and-series-flow.spec.md`) still apply:

- Game must be in progress.
- It must be the requesting player's turn.
- Not in Game 3 (decider), if `deciderGameUndosEnabled === false`.
- Undo limit not exceeded.
- Last action by this player is not `'undo'`.

---

## 7. Implementation Notes

- Board recomputation on undo:
  - Simple and safe approach:
    - When undo is requested, create a fresh empty board.
    - Replay `moves` from the beginning to reconstruct board state.
  - For 15x15 boards and typical game lengths, this is performant enough.
  - Future optimizations (e.g., incremental undo) can be introduced behind the
    same public API.

- Win detection and outcome:
  - After undo, we explicitly set `outcome.status = 'in_progress'` without
    re-checking; by construction, a partial history should not contain a win.

---

## 8. Test Cases

1. **Undo single opening move**
   - Board size 15.
   - Moves: `B(7,7)`.
   - Undo by Black.
   - Expected:
     - `moves.length === 0`.
     - All cells empty.
     - `currentPlayer === 'black'`.
     - `outcome.status === 'in_progress'`.

2. **Undo last round with at least 2 moves**
   - Moves: `B(7,7), W(7,8), B(8,8), W(8,9)`.
   - It is Black's turn; Black requests undo.
   - Expected:
     - Remaining moves: `[B(7,7), W(7,8)]`.
     - Board has stones only at (7,7) and (7,8).
     - `currentPlayer === 'black'`.

3. **Undo cannot be applied when no moves**
   - `moves.length === 0`.
   - Any undo request is no-op at the game level (but should be blocked by match
     preconditions).

4. **Undo after a win**
   - Moves produce a win for Black.
   - Match-level preconditions in `UNDO_REQUESTED` must prevent undo:
     - `outcome.status !== 'in_progress'` → undo ignored.


