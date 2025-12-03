import React from "react";
import type { BoardState, CellState } from "../game/types";

interface BoardProps {
  board: BoardState;
  onCellClick?: (row: number, col: number) => void;
  disabled?: boolean;
}

const renderCell = (
  cell: CellState,
  row: number,
  col: number,
  onClick?: (row: number, col: number) => void,
  disabled?: boolean
): JSX.Element => {
  const isEmpty = cell === "empty";
  const base =
    "flex items-center justify-center border border-gray-400 aspect-square text-xs sm:text-sm";
  const clickable = !disabled && isEmpty ? " cursor-pointer hover:bg-gray-100" : "";
  const stone =
    cell === "black"
      ? "rounded-full bg-black w-4 h-4 sm:w-5 sm:h-5"
      : cell === "white"
      ? "rounded-full bg-white border border-gray-500 w-4 h-4 sm:w-5 sm:h-5"
      : "";

  const handleClick = (): void => {
    if (!disabled && onClick && isEmpty) {
      onClick(row, col);
    }
  };

  return (
    <button
      key={`${row}-${col}`}
      type="button"
      className={base + clickable}
      onClick={handleClick}
    >
      {stone ? <div className={stone} /> : null}
    </button>
  );
};

export const Board: React.FC<BoardProps> = ({ board, onCellClick, disabled }) => {
  const size = board.size;

  return (
    <div
      className="grid w-full max-w-sm mx-auto"
      style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
    >
      {board.cells.map((row, r) =>
        row.map((cell, c) => renderCell(cell, r, c, onCellClick, disabled))
      )}
    </div>
  );
};


