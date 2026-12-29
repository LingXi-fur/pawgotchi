import { PET_SPECIES, SHELL_THEMES, createDefaultPet, type PetState } from './petEngine'

export const MAX_BACKUP_SIZE = 16 * 1024
export function serializeBackup(pet: PetState): string {
  return JSON.stringify({ format: 'pawgotchi', version: 1, pet }, null, 2)
}

function whole(v: unknown, max = Number.MAX_SAFE_INTEGER): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max
}

export function readPet(raw: unknown, now = Date.now()): PetState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const obj = raw as PetState
  if (typeof obj.name !== 'string' || !obj.name.trim() || obj.name.length > 14 || /[\u0000-\u001f]/.test(obj.name)
    || !PET_SPECIES.some(s => s.id === obj.species) || !SHELL_THEMES.some(s => s.id === obj.shellId)
    || ![obj.furColor, obj.accentColor, obj.eyeL, obj.eyeR].every(c => typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c))
    || !['color', 'retro'].includes(obj.lcdMode) || typeof obj.sleeping !== 'boolean'
    || ![obj.hunger, obj.fluff, obj.mood, obj.energy].every(v => whole(v, 100))
    || ![obj.boops, obj.exp, obj.highScore].every(v => whole(v, 1_000_000_000))
    || !whole(obj.bornAt, now + 86400000) || !whole(obj.lastTickAt, now + 86400000)
    || obj.lastTickAt < obj.bornAt) return null
  // Only persist the known keys, including when reading older local storage.
  return Object.fromEntries(Object.keys(createDefaultPet()).map(key => [key, obj[key as keyof PetState]])) as unknown as PetState
}

export function parseBackup(text: string): PetState | null {
  if (text.length > MAX_BACKUP_SIZE) return null
  try {
    const file = JSON.parse(text)
    return file?.format === 'pawgotchi' && file.version === 1 ? readPet(file.pet) : null
  } catch {
    return null
  }
}

export function wearLook(own: PetState, guest: PetState): PetState {
  const { name, species, furColor, accentColor, eyeL, eyeR } = guest
  return { ...own, name, species, furColor, accentColor, eyeL, eyeR }
}
