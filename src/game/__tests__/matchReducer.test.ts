import { describe, it, expect } from 'vitest';
import { createInitialMatchState, matchReducer } from '../matchReducer';
import type { MatchSettings } from '../matchTypes';
import type { GameOutcome } from '../types';

const createDefaultSettings = (): MatchSettings => ({
  rule: {
    boardSize: 15,
    forbidDoubleThree: true,
    overlinePolicy: 'atLeastFiveWins',
  },
  undo: {
    undosPerPlayerPerGame: 3,
    deciderGameUndosEnabled: false,
  },
  series: {
    gamesPerSeries: 3,
  },
  ai: {
    mode: 'pvp',
    aiLevel: 1,
    humanColor: 'black',
  },
});

describe('matchReducer - series progression', () => {
  it('handles a simple 2-0 series', () => {
    let state = createInitialMatchState();

    state = matchReducer(state, {
      type: 'SETTINGS_CONFIRMED',
      payload: { settings: createDefaultSettings() },
    });

    state = matchReducer(state, { type: 'SERIES_START' });
    state = matchReducer(state, {
      type: 'COIN_FLIP_RESOLVED',
      payload: { firstPlayer: 'black' },
    });

    // Game 1: black wins
    let outcome: GameOutcome = { status: 'black_wins' };
    state = matchReducer(state, { type: 'GAME_FINISHED', payload: { outcome } });

    expect(state.score.blackWins).toBe(1);
    expect(state.seriesStatus).toBe('in_progress');
    expect(state.currentGame?.gameIndex).toBe(2);

    // Game 2: black wins again
    outcome = { status: 'black_wins' };
    state = matchReducer(state, { type: 'GAME_FINISHED', payload: { outcome } });

    expect(state.score.blackWins).toBe(2);
    expect(state.seriesStatus).toBe('finished');
  });

  it('handles 1-1 then decider', () => {
    let state = createInitialMatchState();
    state = matchReducer(state, {
      type: 'SETTINGS_CONFIRMED',
      payload: { settings: createDefaultSettings() },
    });
    state = matchReducer(state, { type: 'SERIES_START' });
    state = matchReducer(state, {
      type: 'COIN_FLIP_RESOLVED',
      payload: { firstPlayer: 'black' },
    });

    // Game 1: black wins
    state = matchReducer(state, {
      type: 'GAME_FINISHED',
      payload: { outcome: { status: 'black_wins' } },
    });
    expect(state.score).toEqual({ blackWins: 1, whiteWins: 0 });
    expect(state.seriesStatus).toBe('in_progress');
    expect(state.currentGame?.gameIndex).toBe(2);

    // Game 2: white wins
    state = matchReducer(state, {
      type: 'GAME_FINISHED',
      payload: { outcome: { status: 'white_wins' } },
    });
    expect(state.score).toEqual({ blackWins: 1, whiteWins: 1 });
    expect(state.seriesStatus).toBe('in_progress');
    expect(state.currentGame?.gameIndex).toBe(3);

    // Game 3: white wins again
    state = matchReducer(state, {
      type: 'GAME_FINISHED',
      payload: { outcome: { status: 'white_wins' } },
    });
    expect(state.score).toEqual({ blackWins: 1, whiteWins: 2 });
    expect(state.seriesStatus).toBe('finished');
  });

  it('handles draws in series and can end in finished_draw', () => {
    let state = createInitialMatchState();
    state = matchReducer(state, {
      type: 'SETTINGS_CONFIRMED',
      payload: { settings: createDefaultSettings() },
    });
    state = matchReducer(state, { type: 'SERIES_START' });
    state = matchReducer(state, {
      type: 'COIN_FLIP_RESOLVED',
      payload: { firstPlayer: 'black' },
    });

    // Game 1: draw
    state = matchReducer(state, {
      type: 'GAME_FINISHED',
      payload: { outcome: { status: 'draw' } },
    });
    expect(state.score).toEqual({ blackWins: 0, whiteWins: 0 });
    expect(state.currentGame?.gameIndex).toBe(2);

    // Game 2: black wins
    state = matchReducer(state, {
      type: 'GAME_FINISHED',
      payload: { outcome: { status: 'black_wins' } },
    });
    expect(state.score).toEqual({ blackWins: 1, whiteWins: 0 });
    expect(state.currentGame?.gameIndex).toBe(3);

    // Game 3: draw
    state = matchReducer(state, {
      type: 'GAME_FINISHED',
      payload: { outcome: { status: 'draw' } },
    });
    expect(state.score).toEqual({ blackWins: 1, whiteWins: 0 });
    expect(state.seriesStatus).toBe('finished_draw');
  });
});


