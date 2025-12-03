import React, { useCallback, useMemo } from "react";
import { useMatchState } from "./useMatchState";
import { Board } from "./Board";
import type { MatchState } from "../game/matchTypes";
import type { Player } from "../game/types";

const defaultSettings = {
  rule: {
    boardSize: 15,
    forbidDoubleThree: true,
    overlinePolicy: "atLeastFiveWins" as const
  },
  undo: {
    undosPerPlayerPerGame: 3,
    deciderGameUndosEnabled: false
  },
  series: {
    gamesPerSeries: 3 as const
  },
  ai: {
    mode: "pvp" as const,
    aiLevel: 1 as const,
    humanColor: "black" as Player
  }
};

const canUndo = (state: MatchState): boolean => {
  if (state.seriesStatus !== "in_progress") return false;
  if (!state.currentGame) return false;

  const game = state.currentGame;
  const gameState = game.currentGameState;

  if (game.gameIndex === 3 && !state.settings?.undo.deciderGameUndosEnabled) {
    return false;
  }

  if (gameState.outcome.status !== "in_progress") return false;

  const currentPlayer = gameState.currentPlayer;

  const isHumanTurn =
    !state.settings || state.settings.ai.mode === "pvp"
      ? true
      : state.settings.ai.humanColor === currentPlayer;

  if (!isHumanTurn) return false;

  const used =
    currentPlayer === "black"
      ? game.undo.blackUndosUsed
      : game.undo.whiteUndosUsed;
  const limit = state.settings?.undo.undosPerPlayerPerGame ?? 0;

  if (used >= limit) return false;

  if (game.undo.lastActionByPlayer[currentPlayer] === "undo") return false;

  if (gameState.moves.length < 2) return false;

  return true;
};

export const App: React.FC = () => {
  const { state, dispatch } = useMatchState();

  const startSeries = useCallback(() => {
    dispatch({
      type: "SETTINGS_CONFIRMED",
      payload: { settings: defaultSettings }
    });
    dispatch({ type: "SERIES_START" });

    // minimal coin flip: random first player for now
    const firstPlayer: Player = Math.random() < 0.5 ? "black" : "white";

    dispatch({
      type: "COIN_FLIP_RESOLVED",
      payload: { firstPlayer }
    });
  }, [dispatch]);

  const resetSeries = useCallback(() => {
    dispatch({ type: "SERIES_RESET", payload: { keepSettings: true } });
  }, [dispatch]);

  const handleCellClick = useCallback(
    (row: number, col: number) => {
      if (!state.currentGame) return;

      const gameState = state.currentGame.currentGameState;
      const currentPlayer = gameState.currentPlayer;

      const isHumanTurn =
        !state.settings || state.settings.ai.mode === "pvp"
          ? true
          : state.settings.ai.humanColor === currentPlayer;

      if (!isHumanTurn) return;

      if (gameState.outcome.status !== "in_progress") return;

      dispatch({
        type: "GAME_MOVE_PLAYED",
        payload: { player: currentPlayer, row, col }
      });
    },
    [dispatch, state]
  );

  const handleUndo = useCallback(() => {
    if (!state.currentGame || !state.settings) return;
    const currentPlayer = state.currentGame.currentGameState.currentPlayer;

    // PvP: allow either side; vs AI: only humanColor
    if (
      state.settings.ai.mode === "vs_ai" &&
      state.settings.ai.humanColor !== currentPlayer
    ) {
      return;
    }

    dispatch({
      type: "UNDO_REQUESTED",
      payload: { player: currentPlayer }
    });
  }, [dispatch, state]);

  const seriesLabel = useMemo(() => {
    if (!state.currentGame) return "No active game";

    return `Game ${state.currentGame.gameIndex} of 3`;
  }, [state.currentGame]);

  const scoreLabel = useMemo(() => {
    const { blackWins, whiteWins } = state.score;
    return `Black ${blackWins} : ${whiteWins} White`;
  }, [state.score]);

  const statusText = useMemo(() => {
    if (!state.currentGame) return "";

    const gameState = state.currentGame.currentGameState;
    if (gameState.outcome.status === "in_progress") {
      return `${gameState.currentPlayer === "black" ? "Black" : "White"} to move`;
    }

    if (gameState.outcome.status === "draw") {
      return "Draw";
    }

    if (gameState.outcome.status === "black_wins") {
      return "Black wins this game";
    }

    if (gameState.outcome.status === "white_wins") {
      return "White wins this game";
    }

    return "";
  }, [state.currentGame]);

  const seriesStatusText = useMemo(() => {
    if (state.seriesStatus === "finished") {
      if (state.score.blackWins > state.score.whiteWins) {
        return "Series finished: Black wins";
      }
      if (state.score.whiteWins > state.score.blackWins) {
        return "Series finished: White wins";
      }
    }

    if (state.seriesStatus === "finished_draw") {
      return "Series finished: no clear winner";
    }

    return "";
  }, [state.seriesStatus, state.score]);

  const undoEnabled = useMemo(() => canUndo(state), [state]);

  const boardDisabled =
    !state.currentGame ||
    state.seriesStatus !== "in_progress" ||
    state.currentGame.currentGameState.outcome.status !== "in_progress";

  const showForbiddenToast = state.lastError === "forbidden_double_three";

  return (
    <div className="min-h-screen flex flex-col items-center justify-start p-4 gap-4">
      <header className="w-full max-w-xl flex flex-col items-center gap-2">
        <h1 className="text-xl font-semibold">React Gomoku</h1>
        <div className="text-sm text-gray-700">
          <div>{seriesLabel}</div>
          <div>{scoreLabel}</div>
          {seriesStatusText && <div>{seriesStatusText}</div>}
        </div>
      </header>

      <main className="w-full max-w-xl flex flex-col items-center gap-4">
        {showForbiddenToast && (
          <div className="w-full max-w-xl rounded bg-red-100 border border-red-300 text-red-800 text-xs px-3 py-2">
            Move rejected: forbidden double-three for Black.
          </div>
        )}
        {state.seriesStatus === "not_started" && (
          <button
            type="button"
            className="px-4 py-2 rounded bg-blue-600 text-white text-sm"
            onClick={startSeries}
          >
            Start Series
          </button>
        )}

        {state.currentGame && (
          <>
            <Board
              board={state.currentGame.currentGameState.board}
              onCellClick={handleCellClick}
              disabled={boardDisabled}
            />
            <div className="text-sm text-gray-800">{statusText}</div>
          </>
        )}

        <div className="flex gap-2 mt-2">
          <button
            type="button"
            className={`px-3 py-1 rounded text-sm ${
              undoEnabled
                ? "bg-gray-700 text-white"
                : "bg-gray-300 text-gray-500 cursor-not-allowed"
            }`}
            onClick={handleUndo}
            disabled={!undoEnabled}
          >
            Undo
          </button>
          <button
            type="button"
            className="px-3 py-1 rounded bg-red-500 text-white text-sm"
            onClick={resetSeries}
          >
            New Series
          </button>
        </div>
      </main>
    </div>
  );
};


