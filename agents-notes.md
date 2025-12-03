## Context

- 專案：React Gomoku + match 管理
- Tech stack：React, TypeScript, Vitest

## Decisions

- 2025-12-03：棋盤 / 勝負判定以 `gameReducer` 為唯一 source of truth，UI 一律透過 action 驅動。
- 2025-12-03：Undo 以「一輪兩手」為單位（需要至少兩手才可悔棋），不允許同一玩家連續 undo。
- 2025-12-03：Match 層以 best-of-three 管理 series，決勝局（Game 3）預設禁止 undo。
- 2025-12-03：Game state 內維護 `moves` history，所有悔棋一律透過重播 history 重建棋盤，不做 in-place 倒推。

## Contracts

- Engine 對其他層提供的介面：
  - `gameReducer(state, action): GameState`
  - `matchReducer(state, action): MatchState`
- 這些介面的行為以以下測試為準：
  - `src/game/__tests__/gameReducer.test.ts`
  - `src/game/__tests__/matchReducer.test.ts`

## Tasks

- [ ] (Engine) 實作 forbidden double-three / overline 規則（如果要開啟禁手）
- [ ] (UI) 把 forbidden 狀態透過 React UI 呈現
- [ ] （新增）...

## Agent A (Engine)

- 請在這裡紀錄每次對底層規則 / reducer / 型別的變更：
  - 格式建議：`YYYY-MM-DD HH:mm - 變更摘要`
  - 範例：
    - 2025-12-03 17:20 - 完成 basic win/draw，型別在 `src/game/types.ts`，實作於 `src/game/board.ts`。
    - 2025-12-03 17:40 - 新增 series 管理與 basic series flow（best-of-three）於 `src/game/matchTypes.ts`, `src/game/matchReducer.ts`。
    - 2025-12-03 18:10 - 新增 `moves` history 與 round-based undo，實作於 `src/game/board.ts`, `src/game/matchReducer.ts`，測試於 `src/game/__tests__/matchReducer.test.ts`。

## Agent B (UI / Integration)

- 請在這裡紀錄每次對 React UI / hooks / 狀態管理的變更：
  - 格式建議：`YYYY-MM-DD HH:mm - 變更摘要`
  - 範例：
    - 2025-12-03 13:00 - 建立 `useMatchState` hook，串接 `matchReducer`。

## Notes / Scratch

- 這區可以隨便寫草稿、討論、TODO，不保證長期乾淨。
- 建議：完成後有價值的內容，搬到上面的 `Decisions` 或 `Context`。
