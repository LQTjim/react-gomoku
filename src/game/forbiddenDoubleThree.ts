import type { BoardState, CellState, Player } from "./types";

const directions: Array<[number, number]> = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1]
];

const isPlayerStone = (value: CellState, player: Player): boolean =>
  (player === "black" && value === "black") ||
  (player === "white" && value === "white");

const inBounds = (size: number, row: number, col: number): boolean =>
  row >= 0 && row < size && col >= 0 && col < size;

export const isForbiddenDoubleThreeMove = (
  board: BoardState,
  row: number,
  col: number,
  player: Player,
  forbidDoubleThree: boolean
): boolean => {
  if (!forbidDoubleThree) return false;
  if (player !== "black") return false;

  const { size, cells } = board;

  if (!inBounds(size, row, col)) return false;
  if (cells[row][col] !== "empty") return false;

  let openThreeCount = 0;

  for (const [dRow, dCol] of directions) {
    // windows where candidate is among indices 1..3 (s = -3..-1)
    for (let s = -3; s <= -1; s += 1) {
      const positions: Array<[number, number]> = [];
      let inRange = true;

      for (let i = 0; i < 5; i += 1) {
        const r = row + (s + i) * dRow;
        const c = col + (s + i) * dCol;
        if (!inBounds(size, r, c)) {
          inRange = false;
          break;
        }
        positions.push([r, c]);
      }

      if (!inRange) continue;

      // Ensure candidate is within indices 1..3
      const candidateIndex = -s;
      if (candidateIndex < 1 || candidateIndex > 3) continue;

      // Build sequence with hypothetical stone at (row,col)
      const seq: CellState[] = positions.map(([r, c]) => {
        if (r === row && c === col) return player;
        return cells[r][c];
      });

      // Match pattern 0 1 1 1 0 for this player
      if (
        seq[0] !== "empty" ||
        !isPlayerStone(seq[1], player) ||
        !isPlayerStone(seq[2], player) ||
        !isPlayerStone(seq[3], player) ||
        seq[4] !== "empty"
      ) {
        continue;
      }

      // Exclude longer lines: neighbors outside the window must not be player
      const beforeR = row + (s - 1) * dRow;
      const beforeC = col + (s - 1) * dCol;
      if (inBounds(size, beforeR, beforeC)) {
        const v = cells[beforeR][beforeC];
        if (isPlayerStone(v, player)) continue;
      }

      const afterR = row + (s + 5) * dRow;
      const afterC = col + (s + 5) * dCol;
      if (inBounds(size, afterR, afterC)) {
        const v = cells[afterR][afterC];
        if (isPlayerStone(v, player)) continue;
      }

      openThreeCount += 1;
      if (openThreeCount >= 2) {
        return true;
      }
    }
  }

  return false;
};


