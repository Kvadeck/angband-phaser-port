import { describe, expect, it } from 'vitest'
import {
  loc,
  locDiff,
  locEq,
  locIsZero,
  locOffset,
  locSum,
  randLoc,
  randStateInit,
} from '@/game/z'

describe('loc (port of z-type)', () => {
  it('Builds a coordinate pair', () => {
    expect(loc(3, 7)).toEqual({ x: 3, y: 7 })
  })

  it('Compares equality', () => {
    expect(locEq(loc(1, 2), loc(1, 2))).toBe(true)
    expect(locEq(loc(1, 2), loc(2, 1))).toBe(false)
  })

  it('Detects the zero grid', () => {
    expect(locIsZero(loc(0, 0))).toBe(true)
    expect(locIsZero(loc(1, 0))).toBe(false)
  })

  it('Sums and diffs without mutating inputs', () => {
    const a = loc(4, 5)
    const b = loc(1, 2)

    expect(locSum(a, b)).toEqual({ x: 5, y: 7 })
    expect(locDiff(a, b)).toEqual({ x: 3, y: 3 })
    expect(a).toEqual({ x: 4, y: 5 })
    expect(b).toEqual({ x: 1, y: 2 })
  })

  it('Offsets by dx/dy', () => {
    expect(locOffset(loc(10, 20), -3, 4)).toEqual({ x: 7, y: 24 })
  })

  describe('randLoc', () => {
    it('returns points within x/y spread of the centre', () => {
      const centre = loc(10, 20)
      randStateInit(11)
      for (let i = 0; i < 200; i++) {
        const p = randLoc(centre, 2, 3)
        expect(p.x).toBeGreaterThanOrEqual(8)
        expect(p.x).toBeLessThanOrEqual(12)
        expect(p.y).toBeGreaterThanOrEqual(17)
        expect(p.y).toBeLessThanOrEqual(23)
      }
    })

    it('same seed gives the same sequence', () => {
      const centre = loc(5, 5)

      randStateInit(99)
      const a = [randLoc(centre, 1, 1), randLoc(centre, 1, 1)]

      randStateInit(99)
      const b = [randLoc(centre, 1, 1), randLoc(centre, 1, 1)]

      expect(a).toEqual(b)
    })

    it('does not mutate the input grid', () => {
      const centre = loc(4, 4)
      randStateInit(1)
      randLoc(centre, 2, 2)
      expect(centre).toEqual({ x: 4, y: 4 })
    })
  })
})
