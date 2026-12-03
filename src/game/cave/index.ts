/**
 * Cave layer: dungeon level grid, squares, and terrain accessors.
 * Ports of Angband `src/cave*.c` land here.
 */
export {
  FEAT_FLOOR,
  FEAT_LESS,
  FEAT_MORE,
  FEAT_WALL,
  type Chunk,
  type Feat,
  type Square,
} from './types'

export {
  caveNew,
  square,
  squareInBounds,
  squareIsFloor,
  squareIsStairs,
  squareIsWall,
  squareSetFeat,
} from './chunk'
