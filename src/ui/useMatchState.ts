import { useReducer } from "react";
import { createInitialMatchState, matchReducer } from "../game/matchReducer";
import type { MatchAction, MatchState } from "../game/matchTypes";

export const useMatchState = (): {
  state: MatchState;
  dispatch: (action: MatchAction) => void;
} => {
  const [state, dispatch] = useReducer(matchReducer, undefined, () =>
    createInitialMatchState()
  );

  return { state, dispatch };
};


