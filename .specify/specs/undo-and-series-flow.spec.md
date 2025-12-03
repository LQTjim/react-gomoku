# Undo & Series Flow Spec

> Status: draft  
> Related specs:
> - `game-rules-and-match-flow.spec.md`
> - `board-and-win-detection.spec.md`

---

## 1. Scope

- **Goal**
  - Define how best-of-three series, per-game undo limits, and decider game behavior work.
  - Define the pre-game settings that affect rules (board size, undo limits, forbidden moves,
    AI difficulty, series length) and how they are locked for a series.
  - Define the high-level actions for undo and series progression that the reducer must handle.
- **Non-goals**
  - Low-level board rules and win detection (covered in `board-and-win-detection.spec.md`).
  - Detailed AI move selection algorithms (covered in AI-specific specs).
- **Modes affected**
  - [x] Local PvP
  - [x] Player vs AI
  - [x] Both

---

## 2. Game Rules & Behavior

### Series Structure

- A **series** is best-of-three:
  - First player to achieve 2 wins wins the series.
  - Each game can end in:
    - Win for Black
    - Win for White
    - Draw
  - Draws do **not** count as wins for either side.

- Game index:
  - Games are indexed 1, 2, 3 within a series.
  - Game 3 is the **decider game** if required (only played if series is not yet decided
    after Game 2).

### Per-Game Undo Limits

- For **Games 1 and 2**:
  - Each player has up to **3 undos per game**.
- For **Game 3 (decider)**:
  - **Undo is disabled** for both players:
    - Undo button is never enabled.
    - Any `UNDO_REQUESTED` action is ignored at the reducer level.

- Undo counters:
  - Undo usage is counted **per player per game**.
  - Undo counters reset at the start of each game.

### Undo Semantics (Per Game)

See also the high-level definition from `game-rules-and-match-flow.spec.md`; this spec
pins it down in reducer terms.

- Undo is always triggered **on the current player's turn**.
- Undo is only allowed when:
  1. The game is in progress (`outcome.status === 'in_progress'`).
  2. It is this player's turn.
  3. The player has used fewer than `maxUndosPerGame` undos in this game.
  4. The player's last action was **not** an undo (no two consecutive undos).
  5. At least one move exists in the current game move history.
  6. Game index is 1 or 2 (never in Game 3).

- Effect of undo:
  - The game state is rewound to the point **before the last full round** that ended with
    the current player's previous move.

  - Concretely:
    - Let `P` be the current player when undo is requested.
    - Let the move history be `moves = [m0, m1, ..., mk]`, each with a `player` field.

    - Case 1: Only one move played overall:
      - If `k === 0` and `moves[0].player === P`:
        - Undo removes that single move.
        - Board becomes empty.
        - It is still `P`'s turn.

    - Case 2: At least two moves played:
      - Undo removes the last **two** moves:
        - The opponent's most recent move.
        - And `P`'s most recent move.
      - After undo, it is still `P`'s turn.

  - Outcome after undo:
    - `outcome.status` becomes `'in_progress'` (no win/draw after rewinding).
    - Undo counters for `P` increase by 1.
    - Any transient UI state (e.g., highlighted winning line) must be cleared.

### Series Win & Progression

- After each game ends (win or draw), the series reducer:
  - Updates the series score `(blackWins, whiteWins)`.
  - Determines whether the series is over:
    - If either side reaches 2 wins:
      - Series status becomes `finished`.
      - No further games are started automatically.
    - Otherwise:
      - If the game index is 1 or 2:
        - A new game is prepared with index incremented by 1.
      - Game 3 is only prepared if needed (no early exit if score is 1–1).

- Draw handling:
  - Draws do not change wins count but do consume one game from the best-of-three.
  - Example:
    - Game 1: draw → score (0, 0), next game index 2.
    - Game 2: Black wins → score (1, 0), next game index 3.
    - Game 3: White wins → final score (1, 1) with one unused draw; no player reaches
      2 wins:
      - The series ends with "no clear winner" (status can be `finished_draw`).

---

## 3. State Model

### Settings

Settings are configured in a pre-game modal and locked for the lifetime of a series.

- `RuleSettings`:
  - `boardSize: number` (default 15, must be >= 5).
  - `forbidDoubleThree: boolean` (default `true`).
  - `overlinePolicy: 'atLeastFiveWins'` (v1 only).

- `UndoSettings`:
  - `undosPerPlayerPerGame: number` (default 3).
  - `deciderGameUndosEnabled: boolean` (default `false` for v1).

- `SeriesSettings`:
  - `gamesPerSeries: 3` (fixed in v1).

- `AIModeSettings`:
  - `mode: 'pvp' | 'vs_ai'`.
  - `aiLevel: 1 | 2 | 3 | 4 | 5` (default 1).
  - `humanColor: 'black' | 'white'`.

- `CoinFlipState`:
  - `status: 'idle' | 'running' | 'resolved'`.
  - `result: 'black_first' | 'white_first' | null`.

### Match / Series State

- `SeriesStatus = 'not_started' | 'in_progress' | 'finished' | 'finished_draw'`

- `SeriesScore`:
  - `blackWins: number`
  - `whiteWins: number`

- `UndoCounters` (per game):
  - `blackUndosUsed: number`
  - `whiteUndosUsed: number`
  - `lastActionByPlayer: { black: 'none' | 'move' | 'undo'; white: 'none' | 'move' | 'undo' }`

- `GameMeta`:
  - `gameIndex: 1 | 2 | 3`
  - `currentGameState: GameState` (from `board-and-win-detection.spec.md`)
  - `undo: UndoCounters`

- `MatchState`:
  - `settings: { rule: RuleSettings; undo: UndoSettings; series: SeriesSettings; ai: AIModeSettings }`
  - `seriesStatus: SeriesStatus`
  - `score: SeriesScore`
  - `currentGame: GameMeta | null`
  - `coinFlip: CoinFlipState`

### Invariants

- While `seriesStatus === 'in_progress'`:
  - `currentGame` is not null.
  - `currentGame.gameIndex` is in `[1, 3]`.
  - Undo counters respect settings:
    - `undo.blackUndosUsed <= undosPerPlayerPerGame`
    - `undo.whiteUndosUsed <= undosPerPlayerPerGame`

- When `seriesStatus === 'finished' | 'finished_draw'`:
  - No new games are auto-started.
  - Undo actions are ignored at the reducer level.

---

## 4. Actions & Transitions

### Actions

- `SETTINGS_CONFIRMED`
  - Payload:
    - `settings: { rule: RuleSettings; undo: UndoSettings; series: SeriesSettings; ai: AIModeSettings }`

- `SERIES_START`
  - No payload; assumes `SETTINGS_CONFIRMED` has been applied.

- `COIN_FLIP_STARTED`
  - No payload.

- `COIN_FLIP_RESOLVED`
  - Payload:
    - `firstPlayer: 'black' | 'white'`

- `COIN_FLIP_SKIPPED`
  - Optional payload:
    - `firstPlayer: 'black' | 'white'` (if UI decides outcome while skipping).

- `GAME_MOVE_PLAYED`
  - Payload:
    - Equivalent to `MOVE_PLAYED` at the game level:
      - `player: Player`
      - `row: number`
      - `col: number`

- `UNDO_REQUESTED`
  - Payload:
    - `player: Player`

- `GAME_FINISHED`
  - Payload:
    - `outcome: GameOutcome` (status `black_wins | white_wins | draw`)

- `SERIES_RESET`
  - Optional payload:
    - `keepSettings: boolean` (default `true`).

### Key Transitions

#### SETTINGS_CONFIRMED

- Preconditions:
  - `seriesStatus === 'not_started'` or `seriesStatus === 'finished' | 'finished_draw'`.
- Postconditions:
  - `settings` updated to payload.
  - `coinFlip.status = 'idle'`, `coinFlip.result = null`.
  - `currentGame = null`.
  - `seriesStatus = 'not_started'`.
  - `score = { blackWins: 0, whiteWins: 0 }`.

#### SERIES_START

- Preconditions:
  - `seriesStatus === 'not_started'`.
  - `settings` is defined.
- Postconditions:
  - `seriesStatus = 'in_progress'`.
  - `coinFlip.status = 'running'`.
  - `coinFlip.result = null`.
  - `currentGame = null` (actual game starts after coin flip resolves).

#### COIN_FLIP_RESOLVED / COIN_FLIP_SKIPPED

- Preconditions:
  - `coinFlip.status === 'running'`.
- Postconditions:
  - `coinFlip.status = 'resolved'`.
  - `coinFlip.result` set to the payload result.
  - `currentGame` created:
    - `gameIndex = 1`.
    - `currentGameState` initialized with:
      - `boardSize = settings.rule.boardSize`.
      - `startingPlayer = firstPlayer` (from coin flip).
    - Undo counters reset for both players.

#### GAME_MOVE_PLAYED

- Delegates to the lower-level `gameReducer` / `MOVE_PLAYED` behavior:
  - If the move is illegal or the game is over, `MatchState` remains unchanged.
  - If the move is legal, `currentGame.currentGameState` is updated.
  - If the updated `currentGame.currentGameState.outcome.status` becomes
    `black_wins | white_wins | draw`, then `GAME_FINISHED` is implicitly triggered
    (or the caller must dispatch it explicitly; decide in implementation).

#### UNDO_REQUESTED

- Preconditions:
  - `seriesStatus === 'in_progress'`.
  - `currentGame` exists and `currentGame.currentGameState.outcome.status === 'in_progress'`.
  - `currentGame.gameIndex !== 3` (no undo in decider game).
  - The requesting player matches `currentGame.currentGameState.currentPlayer`.
  - Undo counters and last action constraints as defined above.

- Postconditions:
  - Game state is rewound according to undo semantics.
  - Undo counter for the requesting player increments by 1.
  - Last action for that player becomes `'undo'`.

#### GAME_FINISHED

- Preconditions:
  - `seriesStatus === 'in_progress'`.
  - `currentGame` exists.
- Postconditions:
  - Series score updated:
    - If `outcome.status === 'black_wins'`:
      - `score.blackWins += 1`.
    - If `outcome.status === 'white_wins'`:
      - `score.whiteWins += 1`.
    - If `outcome.status === 'draw'`:
      - Score unchanged.

  - Series termination:
    - If `score.blackWins === 2` or `score.whiteWins === 2`:
      - `seriesStatus = 'finished'`.
      - `currentGame` remains as the final game; no new game started.
    - Else if `currentGame.gameIndex === 3`:
      - `seriesStatus = 'finished_draw'` (no one reached 2 wins).
      - No new game started.
    - Else:
      - Prepare next game:
        - `gameIndex += 1`.
        - `currentGameState` reset with:
          - Same `boardSize`.
          - First player alternating relative to Game 1:
            - Game 2 first player is the opposite of Game 1.
            - Game 3 first player same as Game 1.
        - Undo counters reset.

#### SERIES_RESET

- Preconditions:
  - Always allowed; used to throw away current series and start over.
- Postconditions:
  - If `keepSettings` is true:
    - `settings` preserved.
  - Else:
    - `settings` reset to defaults.
  - `seriesStatus = 'not_started'`.
  - `score = { blackWins: 0, whiteWins: 0 }`.
  - `currentGame = null`.
  - `coinFlip = { status: 'idle', result: null }`.

---

## 5. UI & UX Notes

- Undo button:
  - Disabled when:
    - Game outcome is not `'in_progress'`.
    - Game index is 3 (decider).
    - Undo limit for that player is reached.
    - It is not that player's turn.
    - The player's last action was `undo`.
    - Coin flip is running or unresolved.

- Series indicator:
  - Shows `blackWins : whiteWins` and current game index (1/2/3).
  - When series ends:
    - `finished`: show who won the series.
    - `finished_draw`: show series ended with no clear winner.

- Settings modal:
  - Available when `seriesStatus !== 'in_progress'`.
  - On confirm:
    - Dispatches `SETTINGS_CONFIRMED`.
    - User can then start a new series with `SERIES_START`.

---

## 6. Test Cases (High Level)

### Undo

1. **Single move undo**
   - Game 1, Black starts, only one black move on board.
   - Black requests undo:
     - Board becomes empty.
     - It is still Black's turn.
     - Black's undo count increases by 1.

2. **Round-based undo**
   - Game 1, sequence: B, W, B, W.
   - Now it is B's turn; B requests undo:
     - Last two moves (W, B) are removed.
     - Board reflects only the first two moves (B, W).
     - It is still B's turn.

3. **No undo in Game 3**
   - In Game 3, any `UNDO_REQUESTED` is ignored.
   - Board and counters do not change.

4. **No consecutive undos**
   - Player performs an undo.
   - Before making a new move, the undo button remains disabled.

### Series Progression

1. **Simple 2–0 series**
   - Black wins Game 1 and Game 2.
   - Series ends with `seriesStatus = 'finished'` and `score.blackWins = 2`.
   - Game 3 is never started.

2. **1–1 then decider**
   - Game 1: Black wins.
   - Game 2: White wins.
   - Game 3: White wins.
   - Final `score = { blackWins: 1, whiteWins: 2 }`, `seriesStatus = 'finished'`.

3. **Draw involvement**
   - Game 1: draw.
   - Game 2: Black wins.
   - Game 3: draw.
   - No one reaches 2 wins; `seriesStatus = 'finished_draw'`.

4. **First player alternation**
   - Coin flip sets Game 1 first player to Black.
   - Game 2 first player is White.
   - Game 3 (if played) first player is Black again.

### Settings & Reset

1. **Settings lock during series**
   - After `SERIES_START`, settings cannot be changed until a reset or series end.

2. **Series reset with keepSettings**
   - `SERIES_RESET` with `keepSettings = true` preserves board size/AI level/etc.
   - Series score and current game are cleared.

3. **Series reset without keepSettings**
   - `SERIES_RESET` with `keepSettings = false` reverts to default settings.


