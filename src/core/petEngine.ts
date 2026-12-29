export type PetSpeciesId = 'fox' | 'leopard' | 'dragon' | 'bunny' | 'shiba' | 'redpanda'
export type LcdMode = 'color' | 'retro'
export type CareActionId = 'feed_boba' | 'feed_fish' | 'pet' | 'brush' | 'sleep_toggle'

export interface SpeciesPreset {
  id: PetSpeciesId
  emoji: string
  name: string
  furColor: string
  accentColor: string
  eyeL: string
  eyeR: string
  greeting: string
}

export interface ShellTheme {
  id: string
  name: string
  shellBg: string
  shellGlow: string
  btnA: string
  btnB: string
  btnC: string
}

export interface PetState {
  name: string
  species: PetSpeciesId
  furColor: string
  accentColor: string
  eyeL: string
  eyeR: string
  shellId: string
  lcdMode: LcdMode
  hunger: number // 0..100
  mood: number // 0..100
  fluff: number // 0..100
  energy: number // 0..100
  exp: number
  boops: number
  highScore: number
  sleeping: boolean
  bornAt: number
  lastTickAt: number
}

export interface PetStageInfo {
  level: 1 | 2 | 3
  title: string
  badge: string
  nextExp: number | null
  progressPct: number
}

export const PET_SPECIES: SpeciesPreset[] = [
  {
    id: 'fox',
    emoji: '🦊',
    name: '异瞳白茶狐',
    furColor: '#F4F6FA',
    accentColor: '#F9A8D4',
    eyeL: '#38BDF8',
    eyeR: '#F59E0B',
    greeting: '嗷呜！今天也要贴贴喝奶茶！',
  },
  {
    id: 'leopard',
    emoji: '🐆',
    name: '云绒雪豹',
    furColor: '#E2E8F0',
    accentColor: '#94A3B8',
    eyeL: '#38BDF8',
    eyeR: '#38BDF8',
    greeting: '呼噜…大尾巴借你靠一下~',
  },
  {
    id: 'dragon',
    emoji: '🐉',
    name: '薄荷小龙',
    furColor: '#5EEAD4',
    accentColor: '#FDE047',
    eyeL: '#2563EB',
    eyeR: '#10B981',
    greeting: '嘎呜！闪亮无料都归我收藏！',
  },
  {
    id: 'bunny',
    emoji: '🐰',
    name: '垂耳奶兔',
    furColor: '#FFF5E1',
    accentColor: '#F9A8D4',
    eyeL: '#EC4899',
    eyeR: '#EC4899',
    greeting: '耳朵晃呀晃，求摸摸头✨',
  },
  {
    id: 'shiba',
    emoji: '🐕',
    name: '元气柴犬',
    furColor: '#F59E0B',
    accentColor: '#FFF5E1',
    eyeL: '#18181B',
    eyeR: '#18181B',
    greeting: '汪！快带我去接小星星玩！',
  },
  {
    id: 'redpanda',
    emoji: '🐼',
    name: '团子小熊猫',
    furColor: '#D46028',
    accentColor: '#FFF5E1',
    eyeL: '#18181B',
    eyeR: '#18181B',
    greeting: '举起双爪威慑——其实是求抱抱！',
  },
]

export const SHELL_THEMES: ShellTheme[] = [
  {
    id: 'atomic-purple',
    name: '探索透紫',
    shellBg: 'linear-gradient(155deg, rgba(139,92,246,0.92), rgba(76,29,149,0.95))',
    shellGlow: 'rgba(139,92,246,0.42)',
    btnA: '#fde047',
    btnB: '#f472b6',
    btnC: '#38bdf8',
  },
  {
    id: 'ice-cyan',
    name: '冰透极光',
    shellBg: 'linear-gradient(155deg, rgba(14,165,233,0.9), rgba(15,118,110,0.94))',
    shellGlow: 'rgba(56,189,248,0.4)',
    btnA: '#fbbf24',
    btnB: '#f472b6',
    btnC: '#e0f2fe',
  },
  {
    id: 'sakura-pink',
    name: '樱花果冻',
    shellBg: 'linear-gradient(155deg, rgba(244,114,182,0.92), rgba(190,24,93,0.94))',
    shellGlow: 'rgba(244,114,182,0.42)',
    btnA: '#fef08a',
    btnB: '#ffffff',
    btnC: '#67e8f9',
  },
  {
    id: 'amber-soda',
    name: '琥珀汽水',
    shellBg: 'linear-gradient(155deg, rgba(245,158,11,0.94), rgba(180,83,9,0.95))',
    shellGlow: 'rgba(245,158,11,0.42)',
    btnA: '#fef9c3',
    btnB: '#fb7185',
    btnC: '#34d399',
  },
  {
    id: 'mint-tea',
    name: '薄荷奶绿',
    shellBg: 'linear-gradient(155deg, rgba(20,184,166,0.92), rgba(6,95,70,0.95))',
    shellGlow: 'rgba(45,212,191,0.38)',
    btnA: '#fde047',
    btnB: '#f9a8d4',
    btnC: '#ffffff',
  },
  {
    id: 'obsidian',
    name: '暗夜黑透',
    shellBg: 'linear-gradient(155deg, rgba(39,39,42,0.96), rgba(9,9,11,0.98))',
    shellGlow: 'rgba(245,158,11,0.28)',
    btnA: '#f59e0b',
    btnB: '#ec4899',
    btnC: '#22d3ee',
  },
]

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

export function createDefaultPet(speciesId: PetSpeciesId = 'fox', nowMs = Date.now()): PetState {
  const sp = PET_SPECIES.find((s) => s.id === speciesId) || PET_SPECIES[0]
  return {
    name: '小灵汐',
    species: sp.id,
    furColor: sp.furColor,
    accentColor: sp.accentColor,
    eyeL: sp.eyeL,
    eyeR: sp.eyeR,
    shellId: 'atomic-purple',
    lcdMode: 'color',
    hunger: 82,
    mood: 88,
    fluff: 90,
    energy: 86,
    exp: 20,
    boops: 0,
    highScore: 0,
    sleeping: false,
    bornAt: nowMs,
    lastTickAt: nowMs,
  }
}

export function getPetStage(exp: number): PetStageInfo {
  if (exp >= 300) {
    return {
      level: 3,
      title: 'Lv.3 兽聚明星大毛',
      badge: '👑 MAX',
      nextExp: null,
      progressPct: 100,
    }
  }
  if (exp >= 100) {
    return {
      level: 2,
      title: 'Lv.2 活力成长兽',
      badge: '🧣 Lv.2',
      nextExp: 300,
      progressPct: Math.round(((exp - 100) / 200) * 100),
    }
  }
  return {
    level: 1,
    title: 'Lv.1 软萌毛绒幼崽',
    badge: '🐾 Lv.1',
    nextExp: 100,
    progressPct: Math.round((Math.max(0, exp) / 100) * 100),
  }
}

/**
 * Cozy zero-guilt offline time simulation: stats decay gently and bottom out safely (pet never dies!).
 */
export function applyElapsedTime(state: PetState, nowMs: number): PetState {
  const elapsedHours = Math.max(0, (nowMs - state.lastTickAt) / 3_600_000)
  if (elapsedHours < 0.02) return { ...state, lastTickAt: nowMs }

  const cappedHours = Math.min(24, elapsedHours)
  const hungerLoss = cappedHours * (state.sleeping ? 2.5 : 5.5)
  const fluffLoss = cappedHours * 3.5
  const moodLoss = cappedHours * (state.sleeping ? 1.5 : 4.0)
  const energyDelta = state.sleeping ? cappedHours * 18 : -cappedHours * 4.5

  return {
    ...state,
    hunger: Math.round(clamp(state.hunger - hungerLoss, 15, 100)),
    fluff: Math.round(clamp(state.fluff - fluffLoss, 20, 100)),
    mood: Math.round(clamp(state.mood - moodLoss, 25, 100)),
    energy: Math.round(clamp(state.energy + energyDelta, 15, 100)),
    lastTickAt: nowMs,
  }
}

export interface CareOutcome {
  next: PetState
  message: string
  leveledUp: boolean
  fx: 'heart' | 'boba' | 'bubble' | 'zzz' | 'star'
}

export function performCareAction(
  state: PetState,
  action: CareActionId,
  nowMs = Date.now(),
): CareOutcome {
  const prevLevel = getPetStage(state.exp).level
  let next: PetState = { ...state, lastTickAt: nowMs }
  let message = ''
  let fx: CareOutcome['fx'] = 'heart'

  if (action === 'sleep_toggle') {
    next.sleeping = !state.sleeping
    if (next.sleeping) {
      next.energy = clamp(next.energy + 12, 0, 100)
      message = `💤 ${next.name} 蜷成毛球打呼噜睡觉啦…`
      fx = 'zzz'
    } else {
      message = `☀️ ${next.name} 伸了个大懒腰醒来啦！`
      fx = 'star'
    }
  } else {
    // Awake automatically if cared for
    next.sleeping = false
    if (action === 'feed_boba') {
      next.hunger = clamp(next.hunger + 22, 0, 100)
      next.mood = clamp(next.mood + 14, 0, 100)
      next.exp += 12
      message = `🧋 咕嘟咕嘟！${next.name} 喝到珍珠奶茶开心摇尾巴！(+12 EXP)`
      fx = 'boba'
    } else if (action === 'feed_fish') {
      next.hunger = clamp(next.hunger + 28, 0, 100)
      next.energy = clamp(next.energy + 10, 0, 100)
      next.exp += 10
      message = `🍡 咔嚓咔嚓！${next.name} 吃饱元气满满！(+10 EXP)`
      fx = 'boba'
    } else if (action === 'pet') {
      next.mood = clamp(next.mood + 16, 0, 100)
      next.boops += 1
      next.exp += 8
      message = `💕 摸摸头 & Boop 鼻尖！${next.name} 害羞地蹭了蹭你~ (+8 EXP)`
      fx = 'heart'
    } else if (action === 'brush') {
      next.fluff = clamp(next.fluff + 30, 0, 100)
      next.mood = clamp(next.mood + 10, 0, 100)
      next.exp += 10
      message = `🧼 刷刷梳毛！${next.name} 恢复 100% 蓬松柔顺！(+10 EXP)`
      fx = 'bubble'
    }
  }

  const nextLevel = getPetStage(next.exp).level
  const leveledUp = nextLevel > prevLevel
  if (leveledUp) {
    message = `🎉 进化成功！${next.name} 成长为「${getPetStage(next.exp).title}」啦！`
    fx = 'star'
  }
  return { next, message, leveledUp, fx }
}

export function applyMiniGameReward(state: PetState, score: number, nowMs = Date.now()): CareOutcome {
  const prevLevel = getPetStage(state.exp).level
  const earnedExp = Math.max(8, Math.min(60, score * 4))
  const next: PetState = {
    ...state,
    sleeping: false,
    mood: clamp(state.mood + 20, 0, 100),
    energy: clamp(state.energy - 10, 10, 100),
    hunger: clamp(state.hunger - 8, 10, 100),
    exp: state.exp + earnedExp,
    highScore: Math.max(state.highScore, score),
    lastTickAt: nowMs,
  }
  const leveledUp = getPetStage(next.exp).level > prevLevel
  return {
    next,
    leveledUp,
    fx: 'star',
    message: leveledUp
      ? `🏆 接住 ${score} 颗星星！${next.name} 进化为「${getPetStage(next.exp).title}」啦！`
      : `⭐ 小游戏得分 ${score}！获得 +${earnedExp} 成长经验！`,
  }
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(token: string): Uint8Array | null {
  try {
    const pad = (4 - (token.length % 4)) % 4
    const b64 = token.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(pad)
    const bin = atob(b64)
    const out = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
    return out
  } catch {
    return null
  }
}

export function encodePetToken(state: PetState): string {
  const compact = JSON.stringify({
    n: state.name.slice(0, 14),
    s: state.species,
    f: state.furColor,
    a: state.accentColor,
    l: state.eyeL,
    r: state.eyeR,
    h: state.shellId,
    e: Math.round(state.exp),
    b: Math.round(state.boops),
  })
  return toBase64Url(new TextEncoder().encode(compact))
}

export function decodePetToken(token: string): PetState | null {
  if (token.length > 2048) return null
  const color = (c: unknown, fallback: string) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : fallback
  const bytes = fromBase64Url(token.trim())
  if (!bytes) return null
  try {
    const obj = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>
    const validSpecies = PET_SPECIES.some((sp) => sp.id === obj.s)
    if (!validSpecies) return null
    const base = createDefaultPet(obj.s as PetSpeciesId)
    return {
      ...base,
      name: typeof obj.n === 'string' && obj.n.trim() ? obj.n.replace(/[\u0000-\u001f]/g, ' ').slice(0, 14) : base.name,
      furColor: color(obj.f, base.furColor),
      accentColor: color(obj.a, base.accentColor),
      eyeL: color(obj.l, base.eyeL),
      eyeR: color(obj.r, base.eyeR),
      shellId: SHELL_THEMES.some((th) => th.id === obj.h) ? String(obj.h) : base.shellId,
      exp: Math.max(0, Math.min(9999, Math.round(Number(obj.e) || 0))),
      boops: Math.max(0, Math.min(99999, Math.round(Number(obj.b) || 0))),
    }
  } catch {
    return null
  }
}
