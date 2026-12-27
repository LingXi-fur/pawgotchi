import {
  getPetStage,
  PET_SPECIES,
  type PetSpeciesId,
  type PetState,
} from './petEngine'

// 16x16 pixel templates per species (key: K=outline, F=fur, A=accent, W=belly/muzzle, L=leftEye, R=rightEye, B=blush)
const SPRITE_MAPS: Record<PetSpeciesId, string[]> = {
  fox: [
    '..K..........K..',
    '.KFK........KFK.',
    '.KFAK......KAFK.',
    '.KFAFK....KFAFK.',
    '.KFFAFKKKKFAFFK.',
    '..KFFFFFFFFFFK..',
    '.KFFFFFFFFFFFFK.',
    '.KFFLFFFFFFRFFK.',
    '.KFFLFFFFFFRFFK.',
    'KFFBWWWKKWWWBFFK',
    '.KFFWWWWWWWWFFK.',
    '..KWWWWKKWWWWK..',
    '...KFFWWWWFFK...',
    '...KFFWWWWFFK...',
    '....KK....KK....',
    '................',
  ],
  leopard: [
    '..KKK......KKK..',
    '.KFFFK....KFFFK.',
    '.KFAFK....KFAFK.',
    '.KFFFKKKKKKFFFK.',
    '.KFFAFFKFFAFFFk.',
    '.KFFFFFFFFFFFFK.',
    '.KFFLFFFFFFRFFK.',
    '.KFFLFFFFFFRFFK.',
    'KFFBWWWKKWWWBFFK',
    '.KFFWWWWWWWWFFK.',
    '..KWWWWKKWWWWK..',
    '...KFFWWWWFFKK..',
    '...KFFWWWWFFKAK.',
    '...KFFWWWWFFKFK.',
    '....KK....KKKK..',
    '................',
  ],
  dragon: [
    '...AA......AA...',
    '..KAK......KAK..',
    '..KFAK....KAFK..',
    'KKFFFAKKKKAF FFK'.replace(' ', 'F'),
    '.KAAFFFFFFFFAAK.',
    '..KFFFFFFFFFFK..',
    '..KFFLFFFFRFFK..',
    '..KFFLFFFFRFFK..',
    '..KFFBWWWWBFFK..',
    '..KFFWWKKWWFFK..',
    '...KWWWWWWWWK...',
    '...KFFAAAAFFK...',
    '...KFFAAAAFFK...',
    '....KK....KK....',
    '................',
    '................',
  ],
  bunny: [
    '....KKKKKKKK....',
    '...KFFFFFFFFK...',
    '..KFFFFFFFFFFK..',
    '.KFFKFFFFFFKFFK.',
    'KFAKFFFFFFFFKAFK',
    'KFAKFFLFFRFFKAFK',
    'KFAKFFLFFRFFKAFK',
    'KFAKFBWWWWBFKAFK',
    'KFAKFFWAAWFFKAFK',
    'KFAKKWWWWWWKKAFK',
    '.KAK.KFFFFK.KAK.',
    '.KK..KFFWWK..KK.',
    '....KFFWWFFK....',
    '.....KK..KK.....',
    '................',
    '................',
  ],
  shiba: [
    '..KK........KK..',
    '.KFFK......KFFK.',
    '.KFAFK....KFAFK.',
    '.KFFFKKKKKKFFFK.',
    '.KFFFFFFFFFFFFK.',
    'KFFFFFFFFFFFFFFK',
    'KFFFLFFFFFFRFFFK',
    'KFFFLFFFFFFRFFFK',
    'KWWBWWWKKWWWBWWK',
    '.KWWWWWWWWWWWWK.',
    '..KWWWWKKWWWWK..',
    '...KFFWWWWFFK...',
    '...KFFWWWWFFK...',
    '....KK....KK....',
    '................',
    '................',
  ],
  redpanda: [
    '..KKK......KKK..',
    '.KWWWK....KWWWK.',
    '.KWFFKKKKKKFFWK.',
    '.KFFFFFFFFFFFFK.',
    '.KFFWWFFFFWWFFK.',
    'KFFFLFFFFFFRFFFK',
    'KFWFLFFFFFFRFWFK',
    'KWWBWWWKKWWWBWWK',
    '.KWWWWWWWWWWWWK.',
    '..KWWKK..KKWWK..',
    '...KFFFFFFFFK...',
    '...KFFWWWWFFK...',
    '....KK....KK....',
    '................',
    '................',
    '................',
  ],
}

export interface FloatingFx {
  x: number
  y: number
  vy: number
  life: number
  kind: 'heart' | 'boba' | 'bubble' | 'zzz' | 'star'
}

export interface FallingItem {
  x: number // 0..144
  y: number
  speed: number
  kind: 'star' | 'boba' | 'cloud'
}

export interface MiniGameState {
  active: boolean
  petX: number // 0..112
  score: number
  timeLeft: number
  items: FallingItem[]
  spawnTimer: number
}

function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  state: PetState,
  ox: number,
  oy: number,
  pxSize: number,
  blink: boolean,
  happy: boolean,
) {
  const rows = SPRITE_MAPS[state.species] || SPRITE_MAPS.fox
  const isRetro = state.lcdMode === 'retro'
  const stage = getPetStage(state.exp).level

  const colorFor = (ch: string): string | null => {
    if (ch === '.' || ch === ' ') return null
    if (isRetro) {
      if (ch === 'K' || ch === 'k' || ch === 'L' || ch === 'R') return '#1a2e05'
      if (ch === 'A' || ch === 'B') return '#4d7c0f'
      if (ch === 'W') return '#bef264'
      return '#65a30d'
    }
    switch (ch) {
      case 'K':
      case 'k':
        return '#18181B'
      case 'F':
        return state.furColor
      case 'A':
        return state.accentColor
      case 'W':
        return '#FFFFFF'
      case 'L':
        return state.eyeL
      case 'R':
        return state.eyeR
      case 'B':
        return happy ? '#FB7185' : state.accentColor
      default:
        return null
    }
  }

  for (let y = 0; y < 16; y++) {
    const row = rows[y]
    for (let x = 0; x < 16; x++) {
      let ch = row[x]
      // Blinking or sleeping closes eyes cleanly
      if ((blink || state.sleeping) && (ch === 'L' || ch === 'R')) {
        ch = y % 2 === 0 ? 'F' : 'K'
      }
      const c = colorFor(ch)
      if (!c) continue
      ctx.fillStyle = c
      ctx.fillRect(ox + x * pxSize, oy + y * pxSize, pxSize, pxSize)
    }
  }

  // Lv.2 Scarf or Lv.3 Golden Crown evolution accessory!
  if (stage >= 2) {
    ctx.fillStyle = isRetro ? '#365314' : '#EC4899'
    ctx.fillRect(ox + 5 * pxSize, oy + 12 * pxSize, 6 * pxSize, pxSize)
  }
  if (stage >= 3) {
    ctx.fillStyle = isRetro ? '#1a2e05' : '#FACC15'
    ctx.fillRect(ox + 6 * pxSize, oy - 2 * pxSize, 4 * pxSize, 2 * pxSize)
    ctx.fillRect(ox + 5 * pxSize, oy - 3 * pxSize, pxSize, 2 * pxSize)
    ctx.fillRect(ox + 7.5 * pxSize, oy - 3.5 * pxSize, pxSize, 2 * pxSize)
    ctx.fillRect(ox + 10 * pxSize, oy - 3 * pxSize, pxSize, 2 * pxSize)
  }
}

export function renderLcdFrame(
  ctx: CanvasRenderingContext2D,
  state: PetState,
  timeSec: number,
  fxList: FloatingFx[],
  game: MiniGameState,
  happyUntilSec: number,
) {
  const W = 320
  const H = 256
  const isRetro = state.lcdMode === 'retro'

  // Screen background
  if (isRetro) {
    ctx.fillStyle = '#d9f99d'
    ctx.fillRect(0, 0, W, H)
    // Retro LCD pixel grid
    ctx.fillStyle = 'rgba(26, 46, 5, 0.06)'
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1)
    for (let x = 0; x < W; x += 4) ctx.fillRect(x, 0, 1, H)
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    if (state.sleeping) {
      bg.addColorStop(0, '#1e1b4b')
      bg.addColorStop(1, '#312e81')
    } else {
      bg.addColorStop(0, '#bae6fd')
      bg.addColorStop(0.68, '#e0f2fe')
      bg.addColorStop(0.68, '#bbf7d0')
      bg.addColorStop(1, '#86efac')
    }
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
  }

  // Pixel clouds or stars
  ctx.fillStyle = isRetro ? 'rgba(26,46,5,0.14)' : state.sleeping ? '#fef08a' : 'rgba(255,255,255,0.85)'
  const cloudX = ((timeSec * 14) % (W + 80)) - 40
  if (state.sleeping && !isRetro) {
    ctx.fillRect(42, 34, 6, 6)
    ctx.fillRect(248, 28, 8, 8)
    ctx.fillRect(184, 52, 5, 5)
  } else {
    ctx.fillRect(Math.round(cloudX), 34, 34, 10)
    ctx.fillRect(Math.round(cloudX) + 8, 26, 18, 8)
    ctx.fillRect(Math.round((cloudX + 170) % (W + 60)) - 30, 52, 26, 8)
  }

  // Top Status Bar inside LCD
  ctx.fillStyle = isRetro ? '#1a2e05' : '#0f172a'
  ctx.font = 'bold 13px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  const stage = getPetStage(state.exp)
  if (game.active) {
    ctx.fillText(`⭐ SCORE: ${game.score}`, 10, 8)
    ctx.textAlign = 'right'
    ctx.fillText(`⏱ ${Math.ceil(game.timeLeft)}s`, W - 10, 8)
  } else {
    ctx.fillText(`${state.name} ${stage.badge}`, 10, 8)
    ctx.textAlign = 'right'
    ctx.fillText(`♥ ${state.mood}%  🍖 ${state.hunger}%`, W - 10, 8)
  }

  const blink = Math.sin(timeSec * 1.4) > 0.96
  const happy = timeSec < happyUntilSec

  if (game.active) {
    // Mini-game ground + pet + falling collectibles
    const px = Math.round(game.petX)
    drawPixelSprite(ctx, state, px, 156, 5, blink, true)

    ctx.font = '24px "Apple Color Emoji", "Segoe UI Emoji", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const item of game.items) {
      const icon = item.kind === 'star' ? '⭐' : item.kind === 'boba' ? '🧋' : '🌧️'
      ctx.fillText(icon, item.x, item.y)
    }
    return
  }

  // Normal Tamagotchi room idle animation
  const wanderX = state.sleeping ? 0 : Math.sin(timeSec * 1.15) * 34
  const hopY = state.sleeping
    ? Math.sin(timeSec * 2) * 2
    : happy
      ? -Math.abs(Math.sin(timeSec * 12)) * 18
      : -Math.abs(Math.sin(timeSec * 3.8)) * 8

  const petX = Math.round(W / 2 - 48 + wanderX)
  const petY = Math.round(124 + hopY)

  // Cute ground shadow
  ctx.fillStyle = isRetro ? 'rgba(26,46,5,0.22)' : 'rgba(15,23,42,0.16)'
  ctx.beginPath()
  ctx.ellipse(petX + 48, 218, 36, 8, 0, 0, Math.PI * 2)
  ctx.fill()

  drawPixelSprite(ctx, state, petX, petY, 6, blink, happy)

  // Sleeping Zzz animation
  if (state.sleeping) {
    ctx.fillStyle = isRetro ? '#1a2e05' : '#fde047'
    ctx.font = 'bold 18px ui-monospace, monospace'
    ctx.textAlign = 'left'
    const zOff = (timeSec * 18) % 24
    ctx.fillText('Zzz', petX + 86, petY + 12 - zOff)
  }

  // Floating particles
  ctx.font = '22px "Apple Color Emoji", "Segoe UI Emoji", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const fx of fxList) {
    const icon =
      fx.kind === 'heart'
        ? '💕'
        : fx.kind === 'boba'
          ? '🧋'
          : fx.kind === 'bubble'
            ? '🫧'
            : fx.kind === 'star'
              ? '✨'
              : '💤'
    ctx.save()
    ctx.globalAlpha = Math.max(0, Math.min(1, 1 - fx.life))
    ctx.fillText(icon, fx.x, fx.y)
    ctx.restore()
  }
}

/**
 * Export a 1080x1350 official pixel Furry Virtual Pet Adoption Certificate PNG!
 */
export async function renderAdoptionCertBlob(state: PetState): Promise<Blob> {
  const W = 1080
  const H = 1350
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false

  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#0c0e1c')
  bg.addColorStop(1, '#181533')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  ctx.strokeStyle = '#a855f7'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.roundRect(32, 32, W - 64, H - 64, 40)
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.fillStyle = '#c4b5fd'
  ctx.font = '800 28px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText('🐾 PAWGOTCHI OFFICIAL ADOPTION CERTIFICATE', W / 2, 108)

  ctx.fillStyle = '#ffffff'
  ctx.font = '900 58px system-ui, -apple-system, "PingFang SC", sans-serif'
  ctx.fillText(`电子兽崽领养证书 · ${state.name}`, W / 2, 186)

  // Retro LCD Preview Frame
  ctx.fillStyle = '#7c3aed'
  ctx.beginPath()
  ctx.roundRect(W / 2 - 230, 236, 460, 410, 44)
  ctx.fill()

  ctx.fillStyle = state.lcdMode === 'retro' ? '#d9f99d' : '#e0f2fe'
  ctx.beginPath()
  ctx.roundRect(W / 2 - 190, 276, 380, 310, 22)
  ctx.fill()

  drawPixelSprite(ctx, state, W / 2 - 112, 324, 14, false, true)

  // Three classic handheld buttons
  const btns = [
    [W / 2 - 90, 614, '#fde047'],
    [W / 2, 622, '#f472b6'],
    [W / 2 + 90, 614, '#38bdf8'],
  ] as const
  for (const [bx, by, col] of btns) {
    ctx.beginPath()
    ctx.arc(bx, by, 16, 0, Math.PI * 2)
    ctx.fillStyle = col
    ctx.fill()
  }

  const sp = PET_SPECIES.find((s) => s.id === state.species) || PET_SPECIES[0]
  const stage = getPetStage(state.exp)
  const bornDate = new Date(state.bornAt).toISOString().slice(0, 10)

  ctx.fillStyle = 'rgba(255,255,255,0.06)'
  ctx.beginPath()
  ctx.roundRect(84, 696, W - 168, 520, 30)
  ctx.fill()

  const rows: Array<[string, string]> = [
    ['🐾 物种原型', `${sp.emoji} ${sp.name}`],
    ['✨ 当前成长阶段', `${stage.title} (${state.exp} EXP)`],
    ['💕 累计摸头 Boop', `${state.boops} 次`],
    ['⭐ 接星星最高分', `${state.highScore} 分`],
    ['🎂 领养日期', bornDate],
    ['🎨 毛色 / 异瞳', `${state.furColor} · ${state.eyeL} / ${state.eyeR}`],
  ]

  ctx.textAlign = 'left'
  rows.forEach(([k, v], idx) => {
    const ry = 768 + idx * 74
    ctx.font = '800 28px system-ui, -apple-system, "PingFang SC", sans-serif'
    ctx.fillStyle = '#a1a1aa'
    ctx.fillText(k, 134, ry)
    ctx.textAlign = 'right'
    ctx.fillStyle = '#ffffff'
    ctx.fillText(v, W - 134, ry)
    ctx.textAlign = 'left'
  })

  ctx.textAlign = 'center'
  ctx.font = '700 22px ui-monospace, monospace'
  ctx.fillStyle = '#71717a'
  ctx.fillText('免费开源 · 快来领养你的专属电子兽崽 · https://lingxi-fur.github.io/pawgotchi/', W / 2, H - 58)

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export failed'))), 'image/png')
  })
}
