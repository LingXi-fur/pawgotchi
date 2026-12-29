import { describe, expect, it } from 'vitest'
import { createDefaultPet, PET_SPECIES, performCareAction } from '../petEngine'
import { parseBackup, readPet, serializeBackup, wearLook } from '../petBackup'

describe('local pet backup', () => {
  it('round trips all presets and progress without hidden keys', () => {
    for (const sp of PET_SPECIES) {
      const pet = performCareAction(createDefaultPet(sp.id), 'pet').next
      expect(parseBackup(serializeBackup(pet))).toEqual(pet)
      expect(readPet({ ...pet, extra: 'private' })).toEqual(pet)
    }
  })
  it('rejects corrupt or future files', () => {
    const pet = createDefaultPet()
    for (const bad of [{eyeR:'url()'}, {name:''}, {exp:-1}, {mood:110}, {highScore:1.3}, {species:'x'}, {bornAt:Date.now()+1e10}, {sleeping:1}]) {
      expect(readPet({...pet,...bad})).toBeNull()
    }
    expect(parseBackup('not json')).toBeNull()
    expect(parseBackup(JSON.stringify(pet))).toBeNull()
    expect(parseBackup(JSON.stringify({format:'pawgotchi',version:2,pet}))).toBeNull()
  })
  it('copies looks without borrowing points or changing the original object', () => {
    const pet = { ...createDefaultPet('bunny'), exp: 100, highScore: 21, boops: 6 }
    const guest = { ...createDefaultPet('dragon'), name: '海盐', exp: 999, lcdMode:'retro' as const }
    const copy = wearLook(pet, guest)
    expect(copy).toMatchObject({name:'海盐', species:'dragon', eyeL:guest.eyeL, exp:100, highScore:21, boops:6, lcdMode:'color'})
    expect(pet.species).toBe('bunny')
  })
})
