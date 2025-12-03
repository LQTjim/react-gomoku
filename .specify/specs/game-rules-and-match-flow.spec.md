# Game Rules & Match Flow

## Scope

Define the core game rules and match flow for the local Gomoku game:

- Local PvP (same device, two human players)
- Local Player vs AI (single human vs NPC)
- Match structure: best-of-three series (first to 2 wins)
- Configurable rules via pre-game settings modal

---

## Board & Win Conditions

- Board size:
  - Default board size is 15x15.
  - Board size can be configured in the pre-game settings modal before the series starts.
  - Once a series starts, board size is locked for all games in that series.

- Win condition:
  - A player wins a game when they have **5 or more** consecutive stones in a straight line
    (horizontal, vertical, or diagonal).
  - If a line is longer than 5 (6, 7, ...), it still counts as a win (we only require
    "at least 5").

- Draw:
  - If the board is full and no player has 5 or more in a row, the game is a draw.

---

## Forbidden Moves (Double-Three / Overline)

- Double-three:
  - Definition: a move that, after being played, creates **two or more independent
    open-three threats** (i.e. two separate lines where the player has exactly three
    stones in a row with open extensions that could each be extended into a four-in-a-row).
  - Default rule:
    - For black, double-three is **forbidden by default**.
    - For white, double-three is allowed.
  - This behavior is controlled by a rule flag in settings:
    - `forbidDoubleThree: boolean` (default: `true`).
  - When `forbidDoubleThree = true`, any attempted black move that would create a
    double-three is rejected by the rules engine and should not be placed on the board.

- Overline (length > 5):
  - Overline is **NOT** treated as a forbidden move in v1.
  - Any line with 5 or more consecutive stones counts as a win, regardless of length.
  - Future versions may refine this with an explicit `overlinePolicy`, but v1 uses a
    simple ">= 5 is win" rule.

---

## Match Structure (Best-of-Three Series)

- A match (series) is best-of-three:
  - First player to reach 2 game wins wins the series.
  - Each game can end in win or draw.
  - Draws do **not** count as a win for either side.

- Per-game undo limits:
  - In games 1 and 2:
    - Each player has up to **3 undo opportunities per game**.
  - In game 3 (decider game, if needed):
    - **No undo is allowed** (undo button is disabled for both players).

- Score tracking:
  - For each series, we track the series score as `(playerWins : opponentWins)`.
  - The current series score should be visible in the UI, e.g., `Player 2 : 1 AI`.

---

## Colors, Turn Order & Coin Flip

- Color selection:
  - Before a series starts, the human player selects their color: **black** or **white**.
  - The chosen color is fixed for the entire series and does not change between games.

- First game (Game 1) first player:
  - A coin-flip animation decides which player goes first in Game 1.
  - The coin-flip result determines "first player" independent of color:
    - It is valid for the black player to be either first or second, depending on
      the coin flip.

- Subsequent games in the same series:
  - Games 2 and 3 **alternate first player** based on Game 1:
    - Game 2: the other player (who did **not** go first in Game 1) goes first.
    - Game 3: alternates again (same first player as Game 1).

- New series:
  - When a new series starts (after the previous best-of-three is complete), we:
    - Keep the human player's chosen color (unless they change it in the new pre-game
      modal).
    - Re-run a new coin flip to determine the first player for the new series' Game 1.

---

## Coin Flip Animation

- Behavior:
  - When starting a series, after settings are confirmed, a coin-flip animation runs
    to decide the first player for Game 1.
  - While the animation is running, the board is non-interactive:
    - No stones can be placed.
    - Undo cannot be triggered.

- Skipping:
  - The animation can be skipped immediately by the user (tap/click).
  - On skip:
    - The animation stops.
    - The coin-flip result is revealed instantly.
    - The game transitions into the "first player's turn" state.

---

## Undo Rules

### When the Undo Button Is Enabled

For a given player `P` (human or AI, but in practice only humans will trigger it),
the Undo button is enabled only when **all** of the following conditions hold:

1. It is currently `P`'s turn to play.
2. The current game is not finished (no win / draw has been declared).
3. There is at least one move by `P` already played in this game.
4. `P` has used fewer than `maxUndosPerGame` undos in this game:
   - Games 1 and 2: `maxUndosPerGame = 3`.
   - Game 3 (decider): `maxUndosPerGame = 0` (button always disabled).
5. `P`'s last action in this game was **not** an undo (no two consecutive undos by
   the same player).
6. The coin-flip animation is not currently running.

### Effect of an Undo

Let `moves` be the sequence of moves played so far in the current game, each annotated
with which player made the move (Player A or Player B).

- General rule:
  - When player `P` triggers undo on their turn, the game state rewinds to the situation
    just *before* the last full "round" that ended with `P`'s previous move.

- Concretely:

  - If only one move has been played in the game so far (e.g. `P` played the opening
    move):
    - Undo removes that single move.
    - The board becomes empty again.
    - It is still `P`'s turn (since no move exists).

  - If at least two moves have been played:
    - Undo removes the last **two** moves:
      - The opponent's most recent move.
      - And `P`'s most recent move.
    - After undo, it is still `P`'s turn to move.

- This means:
  - In human vs human games:
    - If the move order was `P1, P2, P1, P2, P1`, and it's now `P1`'s turn:
      - Undo by `P1` removes the last two moves (`P2` then `P1`), going back to the
        state right after `P2`'s first move.
  - In human vs AI games:
    - We treat the "round" as (Human move + AI move) when both exist.
    - Undo from the human side will revert to the state before that pair.

---

## AI Difficulty Levels (Intent & Behavior Outline)

We define five AI difficulty levels. v1 only needs to fully implement Levels 1–2;
higher levels can be progressively implemented following these behaviors.

- **Level 1: Random Legal**
  - AI chooses a random legal empty cell to play.
  - No attempt to win or block; only constraint is not playing on occupied cells.

- **Level 2: Immediate Win Seeking**
  - If there exists a move that gives the AI an immediate win (>=5 in a row), the AI
    plays it.
  - Otherwise, the AI behaves like Level 1 (random legal moves, possibly biased near
    existing stones to avoid playing in isolated corners).

- **Level 3: Immediate Win + Immediate Block**
  - On each turn, the AI checks in order:
    1. Is there a move that lets me win immediately? If yes, play it.
    2. Otherwise, is there a move that prevents the opponent from winning immediately
       (opponent has a 4-in-a-row with an open winning move)? If yes, block it.
    3. Otherwise, fallback to a heuristic-random move (similar to Level 2).

- **Level 4: Simple Threat Extension**
  - Builds on Level 3.
  - Additionally attempts to:
    - Extend its own lines (2-in-a-row, 3-in-a-row) in promising directions.
    - Block opponent 3-in-a-row patterns that can become strong threats.
  - Still uses local heuristics (no deep search tree yet).

- **Level 5: Search-Based AI**
  - Uses a limited-depth search (e.g., depth 2–3) with a heuristic evaluation function
    that scores board positions based on threat patterns (open threes, open fours, etc.).
  - Exact algorithm (minimax, alpha-beta, or others) can be specified in a dedicated
    AI spec.

---

## Persistence & State Management

- State management:
  - Core game/match state is managed via a reducer (pure functions over state + actions).

- Persistence:
  - The following information is persisted to `localStorage`:
    - Current series configuration (board size, undo limits, rule flags, player color,
      AI level).
    - Current series score (wins for each side).
    - Current game state (board positions, whose turn, remaining undos per player,
      etc.).
  - On app load or refresh:
    - The app attempts to hydrate from `localStorage` and resumes the in-progress
      series/game if a valid saved state exists.
    - If no valid state exists, it starts from the pre-game settings modal.


