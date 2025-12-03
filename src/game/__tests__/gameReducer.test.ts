import { describe, it, expect } from 'vitest';
import { createInitialGameState, gameReducer } from '../board';
import type { GameAction, Player } from '../types';

const playMoves = (
  boardSize: number,
  startingPlayer: Player,
  moves: Array<{ player: Player; row: number; col: number }>,
) => {
  let state = createInitialGameState(boardSize, startingPlayer);

  for (const move of moves) {
    const action: GameAction = {
      type: 'MOVE_PLAYED',
      payload: move,
    };
    state = gameReducer(state, action);
  }

  return state;
};

describe('gameReducer - win detection', () => {
  const N = 15;

  it('detects a simple horizontal win for black', () => {
    const moves = [
      { player: 'black' as Player, row: 7, col: 3 },
      { player: 'white' as Player, row: 0, col: 0 },
      { player: 'black' as Player, row: 7, col: 4 },
      { player: 'white' as Player, row: 0, col: 1 },
      { player: 'black' as Player, row: 7, col: 5 },
      { player: 'white' as Player, row: 0, col: 2 },
      { player: 'black' as Player, row: 7, col: 6 },
      { player: 'white' as Player, row: 0, col: 3 },
      { player: 'black' as Player, row: 7, col: 7 },
    ];

    const state = playMoves(N, 'black', moves);

    expect(state.outcome.status).toBe('black_wins');
  });

  it('detects a simple vertical win', () => {
    const moves = [
      { player: 'black' as Player, row: 0, col: 0 },
      { player: 'white' as Player, row: 3, col: 5 },
      { player: 'black' as Player, row: 1, col: 0 },
      { player: 'white' as Player, row: 4, col: 5 },
      { player: 'black' as Player, row: 2, col: 0 },
      { player: 'white' as Player, row: 5, col: 5 },
      { player: 'black' as Player, row: 3, col: 0 },
      { player: 'white' as Player, row: 6, col: 5 },
      { player: 'black' as Player, row: 4, col: 0 },
      { player: 'white' as Player, row: 7, col: 5 },
    ];

    const state = playMoves(N, 'black', moves);

    expect(state.outcome.status).toBe('black_wins');
  });

  it('detects a simple diagonal win (top-left to bottom-right)', () => {
    const moves = [
      { player: 'black' as Player, row: 1, col: 1 },
      { player: 'white' as Player, row: 0, col: 0 },
      { player: 'black' as Player, row: 2, col: 2 },
      { player: 'white' as Player, row: 0, col: 1 },
      { player: 'black' as Player, row: 3, col: 3 },
      { player: 'white' as Player, row: 0, col: 2 },
      { player: 'black' as Player, row: 4, col: 4 },
      { player: 'white' as Player, row: 0, col: 3 },
      { player: 'black' as Player, row: 5, col: 5 },
    ];

    const state = playMoves(N, 'black', moves);

    expect(state.outcome.status).toBe('black_wins');
  });

  it('detects a simple anti-diagonal win (bottom-left to top-right)', () => {
    const moves = [
      { player: 'black' as Player, row: 5, col: 1 },
      { player: 'white' as Player, row: 0, col: 0 },
      { player: 'black' as Player, row: 4, col: 2 },
      { player: 'white' as Player, row: 0, col: 1 },
      { player: 'black' as Player, row: 3, col: 3 },
      { player: 'white' as Player, row: 0, col: 2 },
      { player: 'black' as Player, row: 2, col: 4 },
      { player: 'white' as Player, row: 0, col: 3 },
      { player: 'black' as Player, row: 1, col: 5 },
    ];

    const state = playMoves(N, 'black', moves);

    expect(state.outcome.status).toBe('black_wins');
  });

  it('treats overline (6 in a row) as win', () => {
    const moves: Array<{ player: Player; row: number; col: number }> = [];
    const row = 10;

    for (let i = 0; i < 6; i += 1) {
      moves.push({ player: 'black', row, col: i });
      if (i < 5) {
        moves.push({ player: 'white', row: 0, col: i });
      }
    }

    const state = playMoves(N, 'black', moves);

    expect(state.outcome.status).toBe('black_wins');
  });
});

describe('gameReducer - draw and illegal moves', () => {
  const N = 5;

  it('detects draw on full board with no winner', () => {
    // Manually construct a 5x5 board with no 5-in-a-row and exactly one empty cell,
    // then play the last move to fill the board and expect a draw.
    let state = createInitialGameState(N, 'black');

    const pattern: Player[][] = [
      ['black', 'black', 'white', 'white', 'black'],
      ['white', 'white', 'black', 'black', 'white'],
      ['black', 'black', 'white', 'white', 'black'],
      ['white', 'white', 'black', 'black', 'white'],
      ['black', 'black', 'white', 'white', 'white'], // last cell (4,4) will be set by final move
    ];

    // Fill all cells except (4,4)
    for (let r = 0; r < N; r += 1) {
      for (let c = 0; c < N; c += 1) {
        if (r === 4 && c === 4) continue;
        state.board.cells[r][c] = pattern[r][c] as any;
      }
    }

    // Set outcome to in_progress explicitly
    state.outcome.status = 'in_progress';
    state.currentPlayer = 'white';

    const finalState = gameReducer(state, {
      type: 'MOVE_PLAYED',
      payload: { player: 'white', row: 4, col: 4 },
    });

    expect(finalState.outcome.status).toBe('draw');
  });

  it('ignores moves that are out of bounds', () => {
    const state = createInitialGameState(N, 'black');

    const next = gameReducer(state, {
      type: 'MOVE_PLAYED',
      payload: { player: 'black', row: -1, col: 0 },
    });

    expect(next).toEqual(state);
  });

  it('ignores moves on occupied cells', () => {
    const state = createInitialGameState(N, 'black');

    const first = gameReducer(state, {
      type: 'MOVE_PLAYED',
      payload: { player: 'black', row: 0, col: 0 },
    });

    const second = gameReducer(first, {
      type: 'MOVE_PLAYED',
      payload: { player: 'white', row: 0, col: 0 },
    });

    expect(second).toEqual(first);
  });

  it('ignores moves after game has finished', () => {
    const moves = [
      { player: 'black' as Player, row: 0, col: 0 },
      { player: 'white' as Player, row: 1, col: 0 },
      { player: 'black' as Player, row: 0, col: 1 },
      { player: 'white' as Player, row: 1, col: 1 },
      { player: 'black' as Player, row: 0, col: 2 },
      { player: 'white' as Player, row: 1, col: 2 },
      { player: 'black' as Player, row: 0, col: 3 },
      { player: 'white' as Player, row: 1, col: 3 },
      { player: 'black' as Player, row: 0, col: 4 },
    ];

    let state = playMoves(N, 'black', moves);
    expect(state.outcome.status).toBe('black_wins');

    const afterExtraMove = gameReducer(state, {
      type: 'MOVE_PLAYED',
      payload: { player: 'white', row: 2, col: 2 },
    });

    expect(afterExtraMove).toEqual(state);
  });
});


