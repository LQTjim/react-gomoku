# Board State & Win Detection Spec

> Status: draft  
> Related tickets/PRs: N/A (initial spec)

---

## 1. Scope

- **Goal**
  - Define how the Gomoku board state is represented and how basic move placement and
    win detection (>= 5 in a row) work.
  - This spec covers **single-game** board logic only (no series / match flow).
- **Non-goals**
  - Undo behavior (covered in a separate spec).
  - Best-of-three series rules (score tracking, decider game).
  - Double-three / forbidden move enforcement (only mentioned for future extension).
  - Any AI move selection logic.
- **Modes affected**
  - [x] Local PvP
  - [x] Player vs AI (board logic is shared)
  - [x] Both

---

## 2. Game Rules & Behavior

### Board & Coordinates

- The board is a square grid of size `N x N`.
  - Default `N = 15`.
  - For this spec, assume `N` is already provided by settings and is >= 5.
- Each cell can be in one of three states:
  - `Empty`
  - `Black`
  - `White`

- Coordinates:
  - Represented as `(row, col)` with 0-based indices:
    - `row` in `[0, N-1]`
    - `col` in `[0, N-1]`

### Players & Moves

- There are exactly two players in a game: Black and White.
- Players alternate turns:
  - One move per turn.
  - Turn order is managed outside this spec (this spec assumes it receives the
    "current player" when placing a move).

- Legal move:
  - A move is defined as `(player, row, col)`.
  - A move is **legal** if:
    - `row` and `col` are within bounds: `0 <= row, col < N`.
    - The target cell is currently `Empty`.
  - If a move is illegal:
    - The rules engine must **not** modify the board.
    - The caller gets an explicit "illegal move" result (to be defined in the
      state/return type).

> Double-three / forbidden moves are **not** enforced in this spec and will be
> handled in a follow-up spec. For now, any in-bounds move on an empty cell is
> considered legal.

### Win Condition

- After a legal move is played, the engine checks for a win:
  - The player wins if they have **5 or more** consecutive stones in a straight line:
    - Horizontal
    - Vertical
    - Diagonal (top-left to bottom-right)
    - Anti-diagonal (bottom-left to top-right)

- Overline behavior:
  - Lines of length > 5 (6, 7, ...) for the same player still count as a win.
  - We only require "at least 5" in a row.

### Draw Condition

- The game is a draw if:
  - The board is full (no `Empty` cells), and
  - No player has 5 or more in a row.

---

## 3. State Model

### Core Types (Conceptual)

- `CellState = 'empty' | 'black' | 'white'`
- `Player = 'black' | 'white'`

- `BoardState`:
  - A 2D array or equivalent structure:
    - `cells: CellState[][] // size N x N`

- `GameOutcome`:
  - `status: 'in_progress' | 'black_wins' | 'white_wins' | 'draw'`

- `GameState` (subset relevant to this spec):
  - `board: BoardState`
  - `currentPlayer: Player`
  - `outcome: GameOutcome`

> Turn order (`currentPlayer`) is part of the broader game state; this spec only
> requires that a move is associated with a single `Player` and that after a win
> or draw is detected, no further moves should be applied.

### Invariants

- Board invariants:
  - Each cell is always one of `empty | black | white`.
  - The number of stones on the board for each player differs by at most 1
    (assuming valid alternating turns).

- Outcome invariants:
  - If `outcome.status !== 'in_progress'`, then:
    - No further moves should be applied to the board (callers must check outcome).
  - There must not be a state where both players simultaneously have a winning line.
    - If such a state would be created by a move, it is resolved in favor of the
      player who just played (their line is checked first and defines the outcome).

---

## 4. Actions & Transitions

### Actions

- `MOVE_PLAYED`
  - Payload:
    - `player: Player`
    - `row: number`
    - `col: number`

- `GAME_RESET`
  - Payload:
    - `boardSize: number` (N)
    - `startingPlayer: Player`

### MOVE_PLAYED

- Preconditions:
  - `outcome.status === 'in_progress'`.
  - `(row, col)` is within `[0, N-1]`.
  - `board.cells[row][col] === 'empty'`.
  - `player` is one of `'black' | 'white'`.
  - (Optionally) `player === currentPlayer` (if enforced at this layer).

- Postconditions (on legal move):
  - `board.cells[row][col]` is set to `player`'s stone.
  - The board dimensions remain `N x N`.
  - A win-check is performed centered around `(row, col)`:
    - If player now has >= 5 in a row:
      - `outcome.status` becomes:
        - `'black_wins'` if `player === 'black'`
        - `'white_wins'` if `player === 'white'`
    - Else, if the board is now full:
      - `outcome.status = 'draw'`.
    - Else:
      - `outcome.status` remains `'in_progress'`.
  - Turn order (`currentPlayer`) is toggled to the other player **only if**
    `outcome.status === 'in_progress'`.

- Postconditions (on illegal move):
  - `board` is unchanged.
  - `outcome` is unchanged.
  - The caller receives an "illegal move" indication (e.g., via return type or
    error code) and must not toggle `currentPlayer`.

### GAME_RESET

- Preconditions:
  - `boardSize >= 5`.
  - `startingPlayer` is `'black' | 'white'`.

- Postconditions:
  - `board.cells` is reinitialized to an `N x N` grid of `empty` cells.
  - `currentPlayer = startingPlayer`.
  - `outcome.status = 'in_progress'`.

---

## 5. UI & UX

This spec focuses on logic and does not fully prescribe UI layout, but defines
expectations that UI must follow.

- When `MOVE_PLAYED` is rejected as illegal (cell occupied or out-of-bounds):
  - The UI must not render any new stone on the board.
  - The turn indicator must remain on the same player.

- When `outcome.status` transitions to a terminal state:
  - `black_wins` / `white_wins`:
    - The UI should highlight the winning line (if practical) or at least show
      a clear winner indicator.
  - `draw`:
    - The UI should indicate that the game ended in a draw.
  - In all terminal states:
    - The board should be visually "locked" (no further moves can be placed).

---

## 6. AI Behavior (If Applicable)

This spec does **not** define AI move selection.

- AI consumers of this spec:
  - Use the board representation and move legality / outcome logic as the ground
    truth for which moves are valid and whether the game is over.
  - Higher-level AI specs will build on this to define move choice heuristics.

---

## 7. Test Cases

### Happy Path Scenarios

1. **Simple horizontal win**
   - Board size: 15.
   - Sequence of moves (Black and White alternating) that results in Black having
     5 consecutive stones horizontally.
   - Expected:
     - `outcome.status === 'black_wins'`.
     - No further moves allowed afterwards.

2. **Simple vertical win**
   - Similar to (1), but vertical alignment.

3. **Simple diagonal win (top-left to bottom-right)**
   - Moves that result in 5 in a diagonal.

4. **Simple anti-diagonal win (bottom-left to top-right)**
   - Moves that result in 5 in an anti-diagonal.

5. **Overline counts as win**
   - Black plays a sequence resulting in 6 in a row.
   - Expected:
     - `outcome.status === 'black_wins'`.

6. **Draw on full board**
   - Simulate or construct a board with no 5-in-a-row for either side and one
     last legal move.
   - After the final move:
     - Board is full.
     - No 5-in-a-row.
     - `outcome.status === 'draw'`.

### Edge Cases

1. **Move on occupied cell**
   - Attempt to play on a cell that already has a stone.
   - Expected:
     - Board unchanged.
     - `outcome` unchanged.

2. **Move out of bounds**
   - Attempt to play with `row` or `col` outside `[0, N-1]`.
   - Expected:
     - Board unchanged.
     - `outcome` unchanged.

3. **Move after game over**
   - After a win or draw, attempt to play another move.
   - Expected:
     - Board unchanged.
     - `outcome` unchanged.

### Negative Cases

1. **Simultaneous wins not allowed**
   - Construct a scenario where, naively, placing a stone would form 5-in-a-row
     for both players if you scanned the entire board without context.
   - Expected:
     - The player who just moved is considered the sole winner.
     - There is no "both win" state.

---

## 8. Open Questions / TODOs

- Whether the board representation should be strictly `CellState[][]` or a more
  optimized structure (e.g., flat array, bitboards) for performance.
- Exact structure of the return type for "illegal move" vs "legal move + outcome"
  (could be union types, result objects, or reducer actions only).
- Whether the win-detection function should expose the actual coordinates of the
  winning line for UI highlighting (likely yes).


