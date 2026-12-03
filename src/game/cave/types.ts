// port of src/cave.h — minimal square / feat for M1

/** Port of FEAT_* — только то, что нужно для Milestone 1. */
export const FEAT_FLOOR = 1 as const
export const FEAT_WALL = 2 as const

/** Лестница вверх (C: FEAT_LESS). */
export const FEAT_LESS = 3 as const
/** Лестница вниз (C: FEAT_MORE). */
export const FEAT_MORE = 4 as const

export type Feat =
  | typeof FEAT_FLOOR
  | typeof FEAT_WALL
  | typeof FEAT_LESS
  | typeof FEAT_MORE

/**
 * Port of struct square.
 * Пока только feat — без info / light / mon / obj / trap.
 */
export type Square = {
  feat: Feat
}

export type Chunk = {
    height: number
    width: number
    depth: number
    squares: Square[][]
  }