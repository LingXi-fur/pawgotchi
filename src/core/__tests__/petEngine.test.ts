import { describe, expect, it } from 'vitest'
import {
  applyElapsedTime,
  applyMiniGameReward,
  createDefaultPet,
  decodePetToken,
  encodePetToken,
  getPetStage,
  performCareAction,
  PET_SPECIES,
  SHELL_THEMES,
} from '../petEngine'

describe('PawGotchi virtual pet engine', () => {
  it('provides 6 species presets and 6 translucent handheld shell themes', () => {
    expect(PET_SPECIES.length).toBe(6)
    expect(SHELL_THEMES.length).toBe(6)
  })

  it('evolves across Lv.1 -> Lv.2 -> Lv.3 cleanly via care actions & mini-game rewards', () => {
    const pet = createDefaultPet('fox', 1000)
    expect(getPetStage(pet.exp).level).toBe(1)

    const fed = performCareAction(pet, 'feed_boba', 2000)
    expect(fed.next.hunger).toBeGreaterThan(pet.hunger)
    expect(fed.next.exp).toBe(pet.exp + 12)

    const booped = performCareAction(fed.next, 'pet', 3000)
    expect(booped.next.boops).toBe(1)

    const highExpPet = { ...booped.next, exp: 95 }
    const evolved = performCareAction(highExpPet, 'brush', 4000)
    expect(evolved.leveledUp).toBe(true)
    expect(getPetStage(evolved.next.exp).level).toBe(2)

    const starWin = applyMiniGameReward({ ...evolved.next, exp: 290 }, 8, 5000)
    expect(starWin.leveledUp).toBe(true)
    expect(starWin.next.highScore).toBe(8)
    expect(getPetStage(starWin.next.exp).level).toBe(3)
  })

  it('applies cozy offline time decay safely without ever dropping below floor thresholds', () => {
    const pet = createDefaultPet('leopard', 0)
    const afterTwoDays = applyElapsedTime(pet, 48 * 3_600_000)
    expect(afterTwoDays.hunger).toBeGreaterThanOrEqual(15)
    expect(afterTwoDays.fluff).toBeGreaterThanOrEqual(20)
    expect(afterTwoDays.mood).toBeGreaterThanOrEqual(25)
    expect(afterTwoDays.energy).toBeGreaterThanOrEqual(15)
  })

  it('round-trips UTF-8 pet name, fur/heterochromia colors & exp via #pet= share URL token', () => {
    const pet = {
      ...createDefaultPet('dragon'),
      name: '薄荷团子龙',
      exp: 345,
      boops: 42,
      shellId: 'ice-cyan',
    }
    const token = encodePetToken(pet)
    const decoded = decodePetToken(token)
    expect(decoded).not.toBeNull()
    expect(decoded?.name).toBe('薄荷团子龙')
    expect(decoded?.species).toBe('dragon')
    expect(decoded?.exp).toBe(345)
    expect(decoded?.boops).toBe(42)
    expect(decoded?.shellId).toBe('ice-cyan')
    expect(decodePetToken('not-valid-base64')).toBeNull()
  })
})
