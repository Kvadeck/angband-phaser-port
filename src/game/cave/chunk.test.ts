import { describe, expect, it } from 'vitest'
import {
  caveNew,
  FEAT_FLOOR,
  FEAT_LESS,
  FEAT_MORE,
  FEAT_WALL,
  square,
  squareInBounds,
  squareIsFloor,
  squareIsStairs,
  squareIsWall,
  squareSetFeat,
} from '@/game/cave'
import { loc } from '@/game/z'

describe('cave (port of cave.c / cave-square.c)', () => {
  describe('caveNew', () => {
    it('creates a chunk with given dimensions, depth, and wall squares', () => {
      const c = caveNew(5, 8, 2)

      expect(c.height).toBe(5)
      expect(c.width).toBe(8)
      expect(c.depth).toBe(2)
      expect(c.squares).toHaveLength(5)
      expect(c.squares[0]).toHaveLength(8)

      for (let y = 0; y < c.height; y++) {
        for (let x = 0; x < c.width; x++) {
          expect(squareIsWall(c, loc(x, y))).toBe(true)
        }
      }
    })

    it('defaults depth to 1', () => {
      expect(caveNew(3, 4).depth).toBe(1)
    })

    it('throws when height or width <= 0', () => {
      expect(() => caveNew(0, 5)).toThrow()
      expect(() => caveNew(5, 0)).toThrow()
      expect(() => caveNew(-1, 5)).toThrow()
      expect(() => caveNew(5, -2)).toThrow()
    })
  })

  describe('squareInBounds', () => {
    it('returns true inside [0, width) x [0, height) and false outside', () => {
      const c = caveNew(5, 8)

      expect(squareInBounds(c, loc(0, 0))).toBe(true)
      expect(squareInBounds(c, loc(7, 4))).toBe(true)

      expect(squareInBounds(c, loc(-1, 0))).toBe(false)
      expect(squareInBounds(c, loc(0, -1))).toBe(false)
      expect(squareInBounds(c, loc(8, 0))).toBe(false)
      expect(squareInBounds(c, loc(0, 5))).toBe(false)
    })
  })

  describe('square and squareSetFeat', () => {
    it('updates only the target square without mutating neighbours', () => {
      const c = caveNew(5, 8)
      const target = loc(3, 2)

      squareSetFeat(c, target, FEAT_FLOOR)

      expect(square(c, target).feat).toBe(FEAT_FLOOR)
      expect(squareIsFloor(c, target)).toBe(true)
      expect(squareIsWall(c, loc(2, 2))).toBe(true)
      expect(squareIsWall(c, loc(4, 2))).toBe(true)
      expect(squareIsWall(c, loc(3, 1))).toBe(true)
      expect(squareIsWall(c, loc(3, 3))).toBe(true)
    })

    it('throws on out-of-bounds access', () => {
      const c = caveNew(5, 8)

      expect(() => square(c, loc(99, 99))).toThrow('Square out of bounds')
      expect(() => square(c, loc(8, 0))).toThrow('Square out of bounds')
      expect(() => square(c, loc(0, 5))).toThrow('Square out of bounds')
      expect(() => squareSetFeat(c, loc(-1, 0), FEAT_FLOOR)).toThrow('Square out of bounds')
    })
  })

  describe('predicates', () => {
    it('distinguishes floor, wall, and up/down stairs', () => {
      const c = caveNew(4, 4)
      const floorGrid = loc(0, 0)
      const wallGrid = loc(1, 0)
      const upStairsGrid = loc(2, 0)
      const downStairsGrid = loc(3, 0)

      squareSetFeat(c, floorGrid, FEAT_FLOOR)
      squareSetFeat(c, wallGrid, FEAT_WALL)
      squareSetFeat(c, upStairsGrid, FEAT_LESS)
      squareSetFeat(c, downStairsGrid, FEAT_MORE)

      expect(squareIsFloor(c, floorGrid)).toBe(true)
      expect(squareIsWall(c, floorGrid)).toBe(false)
      expect(squareIsStairs(c, floorGrid)).toBe(false)

      expect(squareIsFloor(c, wallGrid)).toBe(false)
      expect(squareIsWall(c, wallGrid)).toBe(true)
      expect(squareIsStairs(c, wallGrid)).toBe(false)

      expect(squareIsFloor(c, upStairsGrid)).toBe(false)
      expect(squareIsWall(c, upStairsGrid)).toBe(false)
      expect(squareIsStairs(c, upStairsGrid)).toBe(true)

      expect(squareIsFloor(c, downStairsGrid)).toBe(false)
      expect(squareIsWall(c, downStairsGrid)).toBe(false)
      expect(squareIsStairs(c, downStairsGrid)).toBe(true)
    })
  })
})
