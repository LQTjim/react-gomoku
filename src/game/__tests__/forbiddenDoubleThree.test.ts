import { describe, it, expect } from "vitest";
import { createInitialGameState } from "../board";
import { isForbiddenDoubleThreeMove } from "../forbiddenDoubleThree";
import type { Player } from "../types";

describe("forbidden double-three helper", () => {
  it("returns false when flag is disabled or player is white", () => {
    const state = createInitialGameState(15, "black");

    expect(
      isForbiddenDoubleThreeMove(state.board, 7, 7, "black", false)
    ).toBe(false);
    expect(
      isForbiddenDoubleThreeMove(state.board, 7, 7, "white", true)
    ).toBe(false);
  });

  it("detects a simple double-three for black", () => {
    const size = 15;
    const state = createInitialGameState(size, "black");
    const { cells } = state.board;

    // Horizontal: row 7, cols 5..9 => 0 1 1 1 0 with candidate at (7,7)
    cells[7][6] = "black";
    cells[7][8] = "black";

    // Vertical: col 7, rows 5..9 => 0 1 1 1 0 with candidate at (7,7)
    cells[6][7] = "black";
    cells[8][7] = "black";

    const result = isForbiddenDoubleThreeMove(
      state.board,
      7,
      7,
      "black",
      true
    );

    expect(result).toBe(true);
  });

  it("allows move when only a single open-three is created", () => {
    const size = 15;
    const state = createInitialGameState(size, "black");
    const { cells } = state.board;

    // Only a horizontal open three around (7,7)
    cells[7][6] = "black";
    cells[7][8] = "black";

    const result = isForbiddenDoubleThreeMove(
      state.board,
      7,
      7,
      "black",
      true
    );

    expect(result).toBe(false);
  });
});

describe("match integration for forbidden double-three (smoke via helper)", () => {
  it("does not treat white's move as forbidden even if shape matches", () => {
    const size = 15;
    const state = createInitialGameState(size, "white");
    const { cells } = state.board;

    // Same cross pattern but for white.
    cells[7][6] = "white";
    cells[7][8] = "white";
    cells[6][7] = "white";
    cells[8][7] = "white";

    const result = isForbiddenDoubleThreeMove(
      state.board,
      7,
      7,
      "white",
      true
    );

    expect(result).toBe(false);
  });
});


