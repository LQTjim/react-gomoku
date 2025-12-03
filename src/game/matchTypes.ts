import type { GameState, GameOutcome, Player } from "./types";

export type SeriesStatus =
  | "not_started"
  | "in_progress"
  | "finished"
  | "finished_draw";

export interface RuleSettings {
  boardSize: number;
  forbidDoubleThree: boolean;
  overlinePolicy: "atLeastFiveWins";
}

export interface UndoSettings {
  undosPerPlayerPerGame: number;
  deciderGameUndosEnabled: boolean;
}

export interface SeriesSettings {
  gamesPerSeries: 3;
}

export interface AIModeSettings {
  mode: "pvp" | "vs_ai";
  aiLevel: 1 | 2 | 3 | 4 | 5;
  humanColor: Player;
}

export interface CoinFlipState {
  status: "idle" | "running" | "resolved";
  result: "black_first" | "white_first" | null;
}

export interface SeriesScore {
  blackWins: number;
  whiteWins: number;
}

export type PlayerActionKind = "none" | "move" | "undo";

export interface UndoCounters {
  blackUndosUsed: number;
  whiteUndosUsed: number;
  lastActionByPlayer: {
    black: PlayerActionKind;
    white: PlayerActionKind;
  };
}

export interface GameMeta {
  gameIndex: 1 | 2 | 3;
  startingPlayer: Player;
  currentGameState: GameState;
  undo: UndoCounters;
}

export interface MatchSettings {
  rule: RuleSettings;
  undo: UndoSettings;
  series: SeriesSettings;
  ai: AIModeSettings;
}

export type MatchErrorCode = "none" | "forbidden_double_three";

export interface MatchState {
  settings: MatchSettings | null;
  seriesStatus: SeriesStatus;
  score: SeriesScore;
  currentGame: GameMeta | null;
  coinFlip: CoinFlipState;
  lastError: MatchErrorCode;
}

export interface SettingsConfirmedPayload {
  settings: MatchSettings;
}

export interface CoinFlipResolvedPayload {
  firstPlayer: Player;
}

export interface GameMovePlayedPayload {
  player: Player;
  row: number;
  col: number;
}

export interface UndoRequestedPayload {
  player: Player;
}

export interface GameFinishedPayload {
  outcome: GameOutcome;
}

export interface SeriesResetPayload {
  keepSettings?: boolean;
}

export type MatchAction =
  | { type: "SETTINGS_CONFIRMED"; payload: SettingsConfirmedPayload }
  | { type: "SERIES_START" }
  | { type: "COIN_FLIP_STARTED" }
  | { type: "COIN_FLIP_RESOLVED"; payload: CoinFlipResolvedPayload }
  | { type: "COIN_FLIP_SKIPPED"; payload: CoinFlipResolvedPayload }
  | { type: "GAME_MOVE_PLAYED"; payload: GameMovePlayedPayload }
  | { type: "UNDO_REQUESTED"; payload: UndoRequestedPayload }
  | { type: "GAME_FINISHED"; payload: GameFinishedPayload }
  | { type: "SERIES_RESET"; payload?: SeriesResetPayload };
