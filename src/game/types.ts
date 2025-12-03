export type CellState = 'empty' | 'black' | 'white';

export type Player = 'black' | 'white';

export type GameStatus = 'in_progress' | 'black_wins' | 'white_wins' | 'draw';

export interface GameOutcome {
  status: GameStatus;
}

export interface BoardState {
  size: number; // N x N
  cells: CellState[][];
}

export interface MoveEntry {
  player: Player;
  row: number;
  col: number;
}

export type MoveHistory = MoveEntry[];

export interface GameState {
  board: BoardState;
  currentPlayer: Player;
  outcome: GameOutcome;
  moves: MoveHistory;
}

export interface MovePlayedPayload {
  player: Player;
  row: number;
  col: number;
}

export interface GameResetPayload {
  boardSize: number;
  startingPlayer: Player;
}

export type GameAction =
  | { type: 'GAME_RESET'; payload: GameResetPayload }
  | { type: 'MOVE_PLAYED'; payload: MovePlayedPayload };


