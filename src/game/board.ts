import type {
  BoardState,
  CellState,
  GameOutcome,
  GameState,
  GameAction,
  Player,
  MoveHistory,
  MoveEntry,
} from './types';

const createEmptyBoard = (size: number): CellState[][] => {
  return Array.from({ length: size }, () =>
    Array.from<CellState>({ length: size } as any, () => 'empty'),
  );
};

const initialOutcome: GameOutcome = { status: 'in_progress' };

export const createInitialGameState = (
  boardSize: number,
  startingPlayer: Player,
): GameState => ({
  board: {
    size: boardSize,
    cells: createEmptyBoard(boardSize),
  },
  currentPlayer: startingPlayer,
  outcome: initialOutcome,
  moves: [],
});

const directions: Array<[number, number]> = [
  [0, 1], // horizontal
  [1, 0], // vertical
  [1, 1], // diagonal
  [1, -1], // anti-diagonal
];

const inBounds = (size: number, row: number, col: number): boolean =>
  row >= 0 && row < size && col >= 0 && col < size;

const countInDirection = (
  cells: CellState[][],
  size: number,
  row: number,
  col: number,
  dRow: number,
  dCol: number,
  player: Player,
): number => {
  let r = row + dRow;
  let c = col + dCol;
  let count = 0;

  while (inBounds(size, r, c) && cells[r][c] === player) {
    count += 1;
    r += dRow;
    c += dCol;
  }

  return count;
};

const hasFiveOrMoreInRow = (
  cells: CellState[][],
  size: number,
  row: number,
  col: number,
  player: Player,
): boolean => {
  return directions.some(([dRow, dCol]) => {
    const forward = countInDirection(cells, size, row, col, dRow, dCol, player);
    const backward = countInDirection(cells, size, row, col, -dRow, -dCol, player);
    const total = 1 + forward + backward;
    return total >= 5;
  });
};

const isBoardFull = (board: BoardState): boolean => {
  const { size, cells } = board;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (cells[r][c] === 'empty') return false;
    }
  }
  return true;
};

const replayMovesToBoard = (size: number, moves: MoveHistory): BoardState => {
  const cells = createEmptyBoard(size);
  for (const move of moves) {
    const { row, col, player } = move;
    if (inBounds(size, row, col)) {
      cells[row][col] = player as CellState;
    }
  }
  return { size, cells };
};

export const gameReducer = (state: GameState, action: GameAction): GameState => {
  switch (action.type) {
    case 'GAME_RESET': {
      const { boardSize, startingPlayer } = action.payload;
      if (boardSize < 5) {
        // Invalid config; keep state unchanged for now.
        return state;
      }
      return createInitialGameState(boardSize, startingPlayer);
    }

    case 'MOVE_PLAYED': {
      if (state.outcome.status !== 'in_progress') return state;

      const { player, row, col } = action.payload;
      const { board, moves } = state;
      const { size, cells } = board;

      if (!inBounds(size, row, col)) return state;
      if (cells[row][col] !== 'empty') return state;

      // Optional: enforce alternating turns
      if (player !== state.currentPlayer) return state;

      const nextCells = cells.map((rowCells, rIdx) =>
        rowCells.map((cell, cIdx) =>
          rIdx === row && cIdx === col ? (player as CellState) : cell,
        ),
      );

      const nextMoves: MoveHistory = [
        ...moves,
        { player, row, col } as MoveEntry,
      ];

      const nextBoard: BoardState = { size, cells: nextCells };

      if (hasFiveOrMoreInRow(nextCells, size, row, col, player)) {
        const winnerStatus: GameOutcome['status'] =
          player === 'black' ? 'black_wins' : 'white_wins';
        const nextState: GameState = {
          ...state,
          board: nextBoard,
          outcome: { status: winnerStatus },
          moves: nextMoves,
        };
        return nextState;
      }

      if (isBoardFull(nextBoard)) {
        const nextState: GameState = {
          ...state,
          board: nextBoard,
          outcome: { status: 'draw' },
          moves: nextMoves,
        };
        return nextState;
      }

      const nextPlayer: Player = player === 'black' ? 'white' : 'black';

      const nextState: GameState = {
        ...state,
        board: nextBoard,
        currentPlayer: nextPlayer,
        outcome: { status: 'in_progress' },
        moves: nextMoves,
      };
      return nextState;
    }

    default:
      return state;
  }
};


