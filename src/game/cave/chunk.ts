// port of src/cave.c & src/cave-square.c — minimal chunk and square accessors

import { FEAT_WALL, type Chunk, type Feat, type Square, FEAT_FLOOR, FEAT_MORE, FEAT_LESS } from './types'
import { type Loc } from '../z'

export const caveNew = (height: number, width: number, depth = 1): Chunk => {
  if (height <= 0 || width <= 0) {
    throw new Error('Wrong height or width')
  }

  const squares: Square[][] = []

  for (let y = 0; y < height; y++) {
    const row: Square[] = []

    for (let x = 0; x < width; x++) {
      row.push({ feat: FEAT_WALL })
    }

    squares.push(row)
  }

  return { height, width, depth, squares }
}

export const squareInBounds = (c: Chunk, grid: Loc): boolean => {
    return grid.x >= 0 && grid.x < c.width && grid.y >= 0 && grid.y < c.height
}

export const square = (c: Chunk, grid: Loc): Square => {
 if(!squareInBounds(c, grid)) throw new Error('Square out of bounds')
 return c.squares[grid.y]![grid.x]!
}

export const squareSetFeat = (c: Chunk, grid: Loc, feat: Feat): void => {
    const sq = square(c, grid);
    sq.feat = feat;
}

export const squareIsFloor = (c: Chunk, grid: Loc) => square(c, grid).feat === FEAT_FLOOR
export const squareIsWall = (c: Chunk, grid: Loc) => square(c, grid).feat === FEAT_WALL

export const squareIsStairs = (c: Chunk, grid: Loc): boolean => {
    const { feat } = square(c, grid)
    return feat === FEAT_LESS || feat === FEAT_MORE
}