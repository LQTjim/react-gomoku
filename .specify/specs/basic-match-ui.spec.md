# Basic Match UI Spec

> Status: draft  
> Related engine specs:
> - `board-and-win-detection.spec.md`
> - `undo-and-series-flow.spec.md`
> - `move-history-and-undo-rewind.spec.md`

---

## 1. Scope

- **Goal**
  - Provide a minimal but complete UI to:
    - Play a best-of-three Gomoku series on a single device.
    - See current game board, whose turn it is, and series score.
    - Use undo within allowed constraints (Games 1 & 2 only, round-based, per-player limits).
    - Start / reset a series with a simple settings flow (board size, mode, human color).
- **Non-goals (for this spec)**
  - Implement full AI difficulty behavior (AI moves can initially be stubbed or Level 1 only).
  - Implement forbidden double-three / overline visualization.
  - Complex animations beyond a simple coin-flip representation.
  - Responsive pixel-perfect design; only basic mobile-first layout expectations.

---

## 2. UI Components & Layout

### 2.1 Top-Level Structure

Main screen contains:

- **Header area**
  - Project / game title (e.g., "React Gomoku").
  - Series status:
    - Text like `Game 1 of 3` / `Game 2 of 3` / `Game 3 of 3`.
    - Series score display: `Black 1 : 0 White` or similar.

- **Board area**
  - Square board rendered as an `N x N` grid.
  - Each cell is clickable/tappable when:
    - A series is in progress.
    - The current game outcome is `in_progress`.
    - It is the human player's turn (for PvP, "human" = both; for vs AI, only human side).
  - Stones are rendered with:
    - Distinct visuals for black vs white.
    - Empty cells visually distinguishable and large enough for mobile tapping.

- **Status / Controls area**
  - Current turn indicator:
    - Text like `Black to move` / `White to move`.
  - Current game outcome text:
    - `Black wins this game` / `White wins this game` / `Draw`.
  - Buttons:
    - `Undo` button.
    - `New Series` button (or `Reset Series`).

---

## 3. State Integration

The UI uses the existing reducers:

- `matchReducer(state: MatchState, action: MatchAction): MatchState`
- `gameReducer` is used only via `matchReducer` and not directly by UI.

### 3.1 Hook / Provider

A React hook or provider manages `MatchState`:

- Example:
  - `useMatchState()`:
    - Internally uses `useReducer(matchReducer, createInitialMatchState())`.
    - Exposes:
      - `state: MatchState`
      - `dispatch: (action: MatchAction) => void`

The UI components consume `MatchState` through this hook or a context provider.

---

## 4. Actions Triggered by UI

### 4.1 Series Lifecycle

- **On app load or when there is no active series:**
  - Show a "Start Series" button or initial settings modal.
  - When user confirms settings:
    - Dispatch `SETTINGS_CONFIRMED`.
    - Dispatch `SERIES_START`.
    - Dispatch `COIN_FLIP_STARTED` (optional) then `COIN_FLIP_RESOLVED` (with result of coin flip).

- **`New Series` / `Reset Series` button:**
  - If user clicks:
    - Show minimal confirmation (optional).
    - Dispatch `SERIES_RESET` with `keepSettings = true` (v1).
    - Optionally immediately start again, or go back to a "Start Series" screen.

### 4.2 Playing Moves

- On cell click:
  - Determine `(row, col)` from the cell position.
  - For PvP:
    - The "current player" is taken from `state.currentGame.currentGameState.currentPlayer`.
  - For vs AI:
    - Only allow clicks when that current player equals `humanColor`.
  - Dispatch:
    - `GAME_MOVE_PLAYED` with `{ player, row, col }`.

The reducer handles legality and turn toggling; UI just reflects updated state.

### 4.3 Undo

- On `Undo` button click:
  - Dispatch `UNDO_REQUESTED` with `player = humanColor` for vs AI, or current player for PvP.

---

## 5. Undo Button Enable/Disable Rules (UI)

The `Undo` button is **enabled** only when **all** of the following hold (derived from `MatchState`):

1. `seriesStatus === 'in_progress'`.
2. `currentGame` exists.
3. `currentGame.gameIndex !== 3` (Game 3 has no undo).
4. `currentGame.currentGameState.outcome.status === 'in_progress'`.
5. It is the human player's turn:
   - PvP: current player is whichever side just clicked.
   - vs AI: current player must equal `settings.ai.humanColor`.
6. Player's undo usage `< settings.undo.undosPerPlayerPerGame`.
7. `currentGame.undo.lastActionByPlayer[currentPlayer] !== 'undo'`.
8. `currentGame.currentGameState.moves.length >= 2` (enforces "one round" minimum).

Otherwise, the `Undo` button is disabled and should reflect a disabled visual state.

---

## 6. Coin Flip UX (Minimal)

- When a series is started:
  - UI shows a simple coin flip view (text/emoji or basic animation) until `COIN_FLIP_RESOLVED`.
  - While in this state:
    - Board is not interactive (no cell clicks / undo).
    - A "Skip Animation" button may be shown.
- If user clicks "Skip Animation":
  - UI immediately determines coin flip result (random or deterministic for now).
  - Dispatches `COIN_FLIP_SKIPPED` with `firstPlayer`.

---

## 7. Mobile-First Layout Expectations

- Board should:
  - Fit within viewport width with small margins.
  - Maintain square aspect ratio.
  - Use Tailwind classes for responsive sizes (e.g., `w-full max-w-sm` on mobile).
- Tap areas:
  - Each cell should be at least ~32x32 CSS pixels on small screens.
- Controls:
  - `Undo` and `New Series` buttons should be large enough for thumb tapping.

---

## 8. Test Cases (UI-level, high-level)

These can be covered via component tests (React Testing Library) or E2E later.

1. **Start series flow**
   - Initial state: no active series.
   - User clicks "Start Series" / confirms settings.
   - UI shows coin flip, then Game 1 board with correct first player indicator.

2. **Basic move placement**
   - During an in-progress game, clicking an empty cell under current player:
     - Places correct stone.
     - Turn indicator switches to other player.

3. **Undo availability**
   - After fewer than 2 total moves:
     - Undo button is disabled.
   - After 2+ moves:
     - Undo button enabled if conditions met.
   - After executing one undo:
     - Undo button disabled until the same player makes a new move.

4. **Game end and series progression**
   - When `outcome.status` becomes `black_wins`:
     - Board no longer responds to clicks.
     - Next game is prepared (Game 2) after invoking `GAME_FINISHED`.
   - After reaching 2 wins:
     - Series status is shown as finished.
     - `New Series` button becomes available.

5. **Game 3 undo disabled**
   - In Game 3, verify Undo button is disabled even when moves >= 2.


