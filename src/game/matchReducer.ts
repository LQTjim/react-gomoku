import { createInitialGameState, gameReducer } from "./board";
import { isForbiddenDoubleThreeMove } from "./forbiddenDoubleThree";
import type {
  MatchState,
  MatchAction,
  MatchSettings,
  GameMeta,
  UndoCounters,
  PlayerActionKind,
} from "./matchTypes";
import type { Player } from "./types";

const createInitialUndoCounters = (): UndoCounters => ({
  blackUndosUsed: 0,
  whiteUndosUsed: 0,
  lastActionByPlayer: {
    black: "none",
    white: "none",
  },
});

export const createInitialMatchState = (): MatchState => ({
  settings: null,
  seriesStatus: "not_started",
  score: { blackWins: 0, whiteWins: 0 },
  currentGame: null,
  coinFlip: {
    status: "idle",
    result: null,
  },
  lastError: "none",
});

const getUndoUsedForPlayer = (undo: UndoCounters, player: Player): number =>
  player === "black" ? undo.blackUndosUsed : undo.whiteUndosUsed;

const incrementUndoForPlayer = (
  undo: UndoCounters,
  player: Player
): UndoCounters => {
  if (player === "black") {
    return {
      ...undo,
      blackUndosUsed: undo.blackUndosUsed + 1,
      lastActionByPlayer: {
        ...undo.lastActionByPlayer,
        black: "undo",
      },
    };
  }

  return {
    ...undo,
    whiteUndosUsed: undo.whiteUndosUsed + 1,
    lastActionByPlayer: {
      ...undo.lastActionByPlayer,
      white: "undo",
    },
  };
};

const setLastActionForPlayer = (
  undo: UndoCounters,
  player: Player,
  action: PlayerActionKind
): UndoCounters => {
  if (player === "black") {
    return {
      ...undo,
      lastActionByPlayer: {
        ...undo.lastActionByPlayer,
        black: action,
      },
    };
  }

  return {
    ...undo,
    lastActionByPlayer: {
      ...undo.lastActionByPlayer,
      white: action,
    },
  };
};

const createGameMeta = (
  gameIndex: 1 | 2 | 3,
  settings: MatchSettings,
  startingPlayer: Player
): GameMeta => ({
  gameIndex,
  startingPlayer,
  currentGameState: createInitialGameState(
    settings.rule.boardSize,
    startingPlayer
  ),
  undo: createInitialUndoCounters(),
});

const getFirstPlayerForGameIndex = (
  gameIndex: 1 | 2 | 3,
  game1FirstPlayer: Player
): Player => {
  if (gameIndex === 1) return game1FirstPlayer;
  if (gameIndex === 2) return game1FirstPlayer === "black" ? "white" : "black";
  // game 3: same as game 1
  return game1FirstPlayer;
};

const rewindLastRound = (state: MatchState, player: Player): MatchState => {
  const current = state.currentGame;
  if (!current) return state;

  const { currentGameState, startingPlayer } = current;
  const { board, moves } = currentGameState;
  const { size } = board;

  if (moves.length < 2) {
    return state;
  }

  // Remove last two moves (previous round)
  const truncatedMoves = moves.slice(0, moves.length - 2);

  // Rebuild a fresh GameState from truncated moves by replaying them
  let rebuiltState = createInitialGameState(size, startingPlayer);

  for (const move of truncatedMoves) {
    rebuiltState = gameReducer(rebuiltState, {
      type: "MOVE_PLAYED",
      payload: {
        player: move.player,
        row: move.row,
        col: move.col,
      },
    });
  }

  // Ensure we are in progress and it's the requesting player's turn
  rebuiltState = {
    ...rebuiltState,
    outcome: { status: "in_progress" },
    currentPlayer: player,
  };

  return {
    ...state,
    currentGame: {
      ...current,
      currentGameState: rebuiltState,
    },
  };
};

export const matchReducer = (
  state: MatchState,
  action: MatchAction
): MatchState => {
  switch (action.type) {
    case "SETTINGS_CONFIRMED": {
      const { settings } = action.payload;
      return {
        settings,
        seriesStatus: "not_started",
        score: { blackWins: 0, whiteWins: 0 },
        currentGame: null,
        coinFlip: {
          status: "idle",
          result: null,
        },
        lastError: "none",
      };
    }

    case "SERIES_START": {
      if (!state.settings) return state;
      if (state.seriesStatus === "in_progress") return state;

      return {
        ...state,
        seriesStatus: "in_progress",
        score: { blackWins: 0, whiteWins: 0 },
        currentGame: null,
        coinFlip: {
          status: "running",
          result: null,
        },
        lastError: "none",
      };
    }

    case "COIN_FLIP_STARTED": {
      if (!state.settings) return state;
      if (state.seriesStatus !== "in_progress") return state;

      return {
        ...state,
        coinFlip: {
          status: "running",
          result: null,
        },
        lastError: "none",
      };
    }

    case "COIN_FLIP_RESOLVED":
    case "COIN_FLIP_SKIPPED": {
      if (!state.settings) return state;
      if (state.seriesStatus !== "in_progress") return state;

      const { firstPlayer } = action.payload;
      const startingPlayer = firstPlayer;

      const gameMeta = createGameMeta(1, state.settings, startingPlayer);

      return {
        ...state,
        currentGame: gameMeta,
        coinFlip: {
          status: "resolved",
          result: firstPlayer === "black" ? "black_first" : "white_first",
        },
        lastError: "none",
      };
    }

    case "GAME_MOVE_PLAYED": {
      if (!state.currentGame) return state;
      if (!state.settings) return state;
      if (state.seriesStatus !== "in_progress") return state;

      const { player, row, col } = action.payload;
      const { currentGame } = state;
      const { currentGameState, undo } = currentGame;

      const forbidDoubleThree = state.settings.rule.forbidDoubleThree;
      const isForbidden = isForbiddenDoubleThreeMove(
        currentGameState.board,
        row,
        col,
        player,
        forbidDoubleThree
      );

      if (isForbidden) {
        return {
          ...state,
          lastError: "forbidden_double_three",
        };
      }

      // Delegate to lower-level gameReducer
      const nextGameState = gameReducer(currentGameState, {
        type: "MOVE_PLAYED",
        payload: { player, row, col },
      });

      // If state didn't change, treat as illegal / ignored
      if (nextGameState === currentGameState) return state;

      const nextUndo = setLastActionForPlayer(undo, player, "move");

      return {
        ...state,
        currentGame: {
          ...currentGame,
          currentGameState: nextGameState,
          undo: nextUndo,
        },
        lastError: "none",
      };
    }

    case "UNDO_REQUESTED": {
      if (!state.currentGame) return state;
      if (!state.settings) return state;
      if (state.seriesStatus !== "in_progress") return state;

      const { player } = action.payload;
      const current = state.currentGame;
      const { gameIndex, currentGameState, undo } = current;

      // No undo in decider game if disabled
      if (gameIndex === 3 && !state.settings.undo.deciderGameUndosEnabled) {
        return state;
      }

      if (currentGameState.outcome.status !== "in_progress") return state;
      if (currentGameState.currentPlayer !== player) return state;

      const used = getUndoUsedForPlayer(undo, player);
      const limit = state.settings.undo.undosPerPlayerPerGame;
      if (used >= limit) return state;

      const lastAction = undo.lastActionByPlayer[player];
      if (lastAction === "undo") return state;

      const rewoundState = rewindLastRound(state, player);

      if (rewoundState === state) return state;

      const nextUndo = incrementUndoForPlayer(
        rewoundState.currentGame!.undo,
        player
      );

      return {
        ...rewoundState,
        currentGame: {
          ...rewoundState.currentGame!,
          undo: nextUndo,
        },
        lastError: "none",
      };
    }

    case "GAME_FINISHED": {
      if (!state.currentGame) return state;
      if (state.seriesStatus !== "in_progress") return state;

      const { outcome } = action.payload;
      const current = state.currentGame;
      const { gameIndex } = current;

      let { blackWins, whiteWins } = state.score;

      if (outcome.status === "black_wins") blackWins += 1;
      if (outcome.status === "white_wins") whiteWins += 1;

      // Determine series end or continuation
      if (blackWins === 2 || whiteWins === 2) {
        return {
          ...state,
          score: { blackWins, whiteWins },
          seriesStatus: "finished",
          lastError: "none",
        };
      }

      if (gameIndex === 3) {
        return {
          ...state,
          score: { blackWins, whiteWins },
          seriesStatus: "finished_draw",
          lastError: "none",
        };
      }

      // Prepare next game (gameIndex 2 or 3)
      if (!state.settings || !state.coinFlip.result) {
        return {
          ...state,
          score: { blackWins, whiteWins },
          lastError: "none",
        };
      }

      const game1FirstPlayer: Player =
        state.coinFlip.result === "black_first" ? "black" : "white";

      const nextIndex = (gameIndex + 1) as 1 | 2 | 3;
      const nextFirstPlayer = getFirstPlayerForGameIndex(
        nextIndex,
        game1FirstPlayer
      );

      const nextGameMeta = createGameMeta(
        nextIndex,
        state.settings,
        nextFirstPlayer
      );

      return {
        ...state,
        score: { blackWins, whiteWins },
        currentGame: nextGameMeta,
        lastError: "none",
      };
    }

    case "SERIES_RESET": {
      const keepSettings = action.payload?.keepSettings ?? true;
      const settings = keepSettings ? state.settings : null;

      return {
        settings,
        seriesStatus: "not_started",
        score: { blackWins: 0, whiteWins: 0 },
        currentGame: null,
        coinFlip: {
          status: "idle",
          result: null,
        },
        lastError: "none",
      };
    }

    default:
      return state;
  }
};
