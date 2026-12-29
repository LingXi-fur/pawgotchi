import './style.css'
import { MAX_BACKUP_SIZE, parseBackup, readPet, serializeBackup, wearLook } from './core/petBackup'
import {
  isSfxMuted,
  setSfxMuted,
  sfxBeep,
  sfxBrush,
  sfxCatch,
  sfxEat,
  sfxHappy,
  sfxLevelUp,
  sfxMiss,
} from './core/chipAudio'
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
  type CareActionId,
  type PetSpeciesId,
  type PetState,
} from './core/petEngine'
import {
  renderAdoptionCertBlob,
  renderLcdFrame,
  type FloatingFx,
  type MiniGameState,
} from './core/petRenderer'

const STORAGE_KEY = 'pawgotchi:pet:v1'
const REPO_URL = 'https://github.com/LingXi-fur/pawgotchi'
const DISCUSSIONS_URL = `${REPO_URL}/discussions`
const FEEDBACK_URL = 'https://lingxi-fur.github.io/?app=pawgotchi#feedback'
const HUB_URL = 'https://lingxi-fur.github.io/'
const LOGO_URL = `${import.meta.env.BASE_URL}favicon.svg`

let visitorMode = false
let saveBlocked = false

function loadInitialPet(): PetState {
  const m = window.location.hash.match(/pet=([A-Za-z0-9_-]+)/)
  if (m?.[1]) {
    const shared = decodePetToken(m[1])
    if (shared) {
      visitorMode = true
      return shared
    }
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = readPet(JSON.parse(raw))
      if (!parsed) saveBlocked = true
      if (parsed) {
        return applyElapsedTime(parsed, Date.now())
      }
    }
  } catch {
    saveBlocked = true
  }
  return createDefaultPet('fox')
}

let pet: PetState = loadInitialPet()
let speechText =
  PET_SPECIES.find((s) => s.id === pet.species)?.greeting || '嗷呜！欢迎领养你的电子兽崽~'
let happyUntilSec = 0
const fxList: FloatingFx[] = []

const miniGame: MiniGameState = {
  active: false,
  petX: 120,
  score: 0,
  timeLeft: 20,
  items: [],
  spawnTimer: 0,
}

const keysHeld = { left: false, right: false }

function savePet() {
  refresh()
  if (visitorMode || saveBlocked) return
  try {
    previousPet = null
    undoRestore.hidden = true
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pet))
  } catch {
    saveHint.textContent = '自动存档失败，关闭页面前请导出备份。'
  }
}

function spawnFx(kind: FloatingFx['kind'], count = 4) {
  for (let i = 0; i < count; i++) {
    fxList.push({
      x: 110 + Math.random() * 100,
      y: 115 + Math.random() * 35,
      vy: -34 - Math.random() * 24,
      life: 0,
      kind,
    })
  }
}

const root = document.getElementById('app')!
root.innerHTML = `
  <div class="wrap">
    <header class="topbar">
      <div class="brand">
        <img src="${LOGO_URL}" alt="PawGotchi" />
        <div>
          <div>
            <span class="brand-title">PawGotchi</span>
            <span class="badge">零依赖 · 掌上电子兽崽</span>
          </div>
          <div class="sub">复古透明果冻掌机 · 6 物种换色异瞳 · 喂奶茶梳毛 · 内置 8-bit 接星星小游戏</div>
        </div>
      </div>
      <div class="row">
        <button id="btnMute" class="btn">🔊 8-bit 音效开</button>
        <button id="btnCert" class="btn primary">🖼️ 保存领养证书 PNG</button>
        <button id="btnShare" class="btn sky">🔗 复制云串门链接</button>
      </div>
    </header>

    <div id="visitorBanner" class="visitor-banner" style="display:none">
      <span>串门预览 · 本次互动不会改写你或好友的存档。</span>
      <button id="bringLook" class="btn">套用这个造型</button>
      <button id="btnAdoptMine" class="btn primary">回到我的兽崽</button>
    </div>

    <div class="row save-row">
      <div id="saveTools" class="row">
        <button id="exportPet" class="btn">导出存档</button>
        <button id="importPet" class="btn">恢复存档</button>
        <button id="undoRestore" class="btn" hidden>撤销替换</button>
        <input id="backupPicker" type="file" accept=".json,application/json" hidden />
        <span id="saveHint" class="sub" role="status">进度保存在当前浏览器，换机或清理数据前请备份。</span>
      </div>
      <input id="linkFallback" aria-label="串门链接" class="input" readonly hidden />
    </div>
    <dialog id="restoreDialog" aria-labelledby="restoreTitle">
      <h2 id="restoreTitle"></h2>
      <p id="restoreSummary"></p>
      <div class="row">
        <button class="btn" id="cancelRestore" autofocus>取消</button>
        <button class="btn primary" id="confirmRestore">确认替换</button>
      </div>
    </dialog>
    <main class="layout">
      <!-- Left: Collectible Translucent Jelly Handheld -->
      <section id="handheld" class="handheld">
        <div class="handheld-head">
          <span><span class="led-dot"></span>PAWGOTCHI COLOR</span>
          <span id="stageChip">🐾 Lv.1</span>
        </div>

        <div class="screen-bezel">
          <canvas id="lcdCanvas" width="320" height="256"></canvas>
        </div>

        <div id="speechBox" class="speech"></div>
        <button id="pauseGame" class="btn" hidden>暂停</button>

        <div class="hw-buttons">
          <div class="hw-btn-col">
            <button id="hwLeft" class="hw-btn" title="左移 / 喂奶茶">◀</button>
            <span class="hw-label">左移 / 奶茶</span>
          </div>
          <div class="hw-btn-col">
            <button id="hwCenter" class="hw-btn" style="width:58px;height:58px" title="摸摸头 / Boop">🐾</button>
            <span class="hw-label">摸头 / Boop</span>
          </div>
          <div class="hw-btn-col">
            <button id="hwRight" class="hw-btn" title="右移 / 梳毛">▶</button>
            <span class="hw-label">右移 / 梳毛</span>
          </div>
        </div>
      </section>

      <!-- Right: Care, Stats & Fursona Customizer -->
      <aside style="display:grid;gap:14px">
        <div class="card">
          <div class="row" style="justify-content:space-between;margin-bottom:10px">
            <h3 style="margin:0">📊 兽崽状态 & 成长进化</h3>
            <span id="metaCounters" class="sub" style="font-family:ui-monospace,monospace"></span>
          </div>

          <div class="stat-grid">
            <div class="stat-item">
              <div class="stat-head"><span>🍖 饱食度</span><span id="valHunger"></span></div>
              <div class="bar"><div id="barHunger" class="bar-fill" style="background:#f59e0b"></div></div>
            </div>
            <div class="stat-item">
              <div class="stat-head"><span>💕 开心值</span><span id="valMood"></span></div>
              <div class="bar"><div id="barMood" class="bar-fill" style="background:#ec4899"></div></div>
            </div>
            <div class="stat-item">
              <div class="stat-head"><span>🧼 蓬松度</span><span id="valFluff"></span></div>
              <div class="bar"><div id="barFluff" class="bar-fill" style="background:#38bdf8"></div></div>
            </div>
            <div class="stat-item">
              <div class="stat-head"><span>⚡ 精力值</span><span id="valEnergy"></span></div>
              <div class="bar"><div id="barEnergy" class="bar-fill" style="background:#10b981"></div></div>
            </div>
          </div>

          <div class="stat-item" style="margin-bottom:12px">
            <div class="stat-head"><span id="stageTitle">Lv.1</span><span id="valExp"></span></div>
            <div class="bar"><div id="barExp" class="bar-fill" style="background:linear-gradient(90deg,#a855f7,#ec4899)"></div></div>
          </div>

          <h3>🎮 照料互动 & 内置小游戏</h3>
          <div class="care-grid">
            <button data-care="feed_boba" class="btn">🧋 喂珍珠奶茶</button>
            <button data-care="feed_fish" class="btn">🍡 喂小鱼干</button>
            <button data-care="pet" class="btn">🤚 摸头 Boop</button>
            <button data-care="brush" class="btn">🧼 刷毛洗澡</button>
            <button data-care="sleep_toggle" id="btnSleep" class="btn">💤 哄睡觉</button>
            <button id="btnPlayGame" class="btn primary">⭐ 接星星小游戏</button>
          </div>
        </div>

        <div class="card">
          <h3>🧬 定制兽崽外观 & 掌机外壳</h3>
          <div class="row" style="margin-bottom:10px">
            <input id="petNameInput" aria-label="兽崽名字" class="input" maxlength="14" style="flex:1;min-width:140px" placeholder="给你的电子兽崽起名..." />
            <button id="btnLcdMode" class="btn">📺 全彩屏</button>
          </div>

          <div id="speciesRow" class="row" style="margin-bottom:10px"></div>

          <div class="color-row" style="margin-bottom:12px">
            <label class="color-box"><span>主毛色</span><input id="colFur" type="color" /></label>
            <label class="color-box"><span>副色/耳内</span><input id="colAcc" type="color" /></label>
            <label class="color-box"><span>左眼异瞳</span><input id="colEyeL" type="color" /></label>
            <label class="color-box"><span>右眼异瞳</span><input id="colEyeR" type="color" /></label>
          </div>

          <div class="sub" style="margin-bottom:6px;font-weight:800">💎 切换透明果冻掌机外壳：</div>
          <div id="shellRow" class="row"></div>
        </div>
      </aside>
    </main>

    <footer class="footer">
      <div>🐾 <strong>PawGotchi v1.1</strong> — 零框架零运行时依赖 · 本地存档和换机备份 · 8-bit 纯 Web Audio 合成</div>
      <div class="row" style="gap:12px">
        <a href="${FEEDBACK_URL}" target="_blank" rel="noopener noreferrer" style="color:#d8b4fe;font-weight:800">💡 反馈 / 许愿新物种</a>
        <a href="${DISCUSSIONS_URL}" target="_blank" rel="noopener noreferrer">💬 晒崽交流区</a>
        <a href="${HUB_URL}" target="_blank" rel="noopener noreferrer">🌐 全部开源项目总站</a>
        <a href="${REPO_URL}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
      </div>
    </footer>
  </div>
  <div id="toast" class="toast" role="status"></div>
`

const lcdCanvas = document.getElementById('lcdCanvas') as HTMLCanvasElement
const lcdCtx = lcdCanvas.getContext('2d')!
const handheldEl = document.getElementById('handheld')!
const speechBox = document.getElementById('speechBox')!
const visitorBanner = document.getElementById('visitorBanner')!
const petNameInput = document.getElementById('petNameInput') as HTMLInputElement
const colFur = document.getElementById('colFur') as HTMLInputElement
const colAcc = document.getElementById('colAcc') as HTMLInputElement
const colEyeL = document.getElementById('colEyeL') as HTMLInputElement
const colEyeR = document.getElementById('colEyeR') as HTMLInputElement
const btnLcdMode = document.getElementById('btnLcdMode')!
const btnSleep = document.getElementById('btnSleep')!
const btnMute = document.getElementById('btnMute')!
const btnPlayGame = document.getElementById('btnPlayGame')!
const hwLeft = document.getElementById('hwLeft')!
const hwCenter = document.getElementById('hwCenter')!
const hwRight = document.getElementById('hwRight')!
const toastEl = document.getElementById('toast')!

let toastTimer: number | null = null
function showToast(msg: string) {
  toastEl.textContent = msg
  toastEl.classList.add('show')
  if (toastTimer) window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 2200)
}

function syncUI() {
  const stage = getPetStage(pet.exp)
  const theme = SHELL_THEMES.find((t) => t.id === pet.shellId) || SHELL_THEMES[0]

  handheldEl.style.background = theme.shellBg
  handheldEl.style.boxShadow = `0 24px 60px ${theme.shellGlow}`
  hwLeft.style.background = theme.btnA
  hwCenter.style.background = theme.btnB
  hwRight.style.background = theme.btnC

  document.getElementById('saveTools')!.hidden = visitorMode
  pauseButton.hidden = !miniGame.active
  if (saveBlocked) saveHint.textContent = '无法读取原存档，已暂停自动保存。请先导出本次进度。'
  refresh()
  visitorBanner.style.display = visitorMode ? 'flex' : 'none'
  speechBox.textContent = speechText
  document.getElementById('stageChip')!.textContent = stage.badge
  document.getElementById('stageTitle')!.textContent = stage.title
  document.getElementById('valExp')!.textContent = stage.nextExp
    ? `${pet.exp} / ${stage.nextExp} EXP`
    : `${pet.exp} EXP (MAX)`
  ;(document.getElementById('barExp') as HTMLElement).style.width = `${stage.progressPct}%`

  document.getElementById('metaCounters')!.textContent =
    `Boop ${pet.boops} · 最高分 ${pet.highScore}`

  const setMeter = (id: string, val: number) => {
    document.getElementById(`val${id}`)!.textContent = `${val}%`
    ;(document.getElementById(`bar${id}`) as HTMLElement).style.width = `${val}%`
  }
  setMeter('Hunger', pet.hunger)
  setMeter('Mood', pet.mood)
  setMeter('Fluff', pet.fluff)
  setMeter('Energy', pet.energy)

  btnSleep.textContent = pet.sleeping ? '☀️ 叫醒兽崽' : '💤 哄睡觉'
  btnPlayGame.textContent = miniGame.active ? '⏹ 结束小游戏' : '⭐ 接星星小游戏'
  btnLcdMode.textContent = pet.lcdMode === 'color' ? '📺 全彩屏' : '📟 复古绿屏'

  if (document.activeElement !== petNameInput) petNameInput.value = pet.name
  colFur.value = pet.furColor
  colAcc.value = pet.accentColor
  colEyeL.value = pet.eyeL
  colEyeR.value = pet.eyeR

  document.querySelectorAll<HTMLButtonElement>('[data-sp]').forEach((b) => {
    b.classList.toggle('active', b.dataset.sp === pet.species)
  })
  document.querySelectorAll<HTMLButtonElement>('[data-shell]').forEach((b) => {
    b.classList.toggle('active', b.dataset.shell === pet.shellId)
  })
}

function triggerCare(action: CareActionId) {
  if (miniGame.active) return
  const out = performCareAction(pet, action)
  pet = out.next
  speechText = out.message
  happyUntilSec = performance.now() / 1000 + 2.2
  spawnFx(out.fx, out.leveledUp ? 8 : 5)

  if (out.leveledUp) sfxLevelUp()
  else if (action === 'feed_boba' || action === 'feed_fish') sfxEat()
  else if (action === 'brush') sfxBrush()
  else if (action === 'pet') sfxHappy()
  else sfxBeep()

  savePet()
  syncUI()
}

function startMiniGame() {
  if (miniGame.active) {
    finishMiniGame()
    return
  }
  pet.sleeping = false
  miniGame.active = true
  pauseGame(false)
  previousPet = null
  undoRestore.hidden = true
  handheldEl.scrollIntoView({ block: 'center', behavior: 'instant' })
  miniGame.petX = 120
  miniGame.score = 0
  miniGame.timeLeft = 20
  miniGame.items = []
  miniGame.spawnTimer = 0.2
  speechText = '🎮 用 ◀ / ▶ 键、键盘方向键或拖动屏幕接住 ⭐ 和 🧋，躲开 🌧️！'
  sfxBeep()
  syncUI()
}

function finishMiniGame() {
  miniGame.active = false
  pauseGame(false)
  resetKeys()
  const out = applyMiniGameReward(pet, miniGame.score)
  pet = out.next
  speechText = out.message
  happyUntilSec = performance.now() / 1000 + 3
  spawnFx('star', 8)
  if (out.leveledUp) sfxLevelUp()
  else sfxHappy()
  savePet()
  syncUI()
}

// Build Species & Shell Buttons
const speciesRow = document.getElementById('speciesRow')!
for (const sp of PET_SPECIES) {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'btn'
  b.dataset.sp = sp.id
  b.textContent = `${sp.emoji} ${sp.name}`
  b.onclick = () => {
    pet.species = sp.id as PetSpeciesId
    pet.furColor = sp.furColor
    pet.accentColor = sp.accentColor
    pet.eyeL = sp.eyeL
    pet.eyeR = sp.eyeR
    speechText = sp.greeting
    sfxBeep()
    savePet()
    syncUI()
  }
  speciesRow.appendChild(b)
}

const shellRow = document.getElementById('shellRow')!
for (const sh of SHELL_THEMES) {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'btn'
  b.dataset.shell = sh.id
  b.textContent = sh.name
  b.onclick = () => {
    pet.shellId = sh.id
    sfxBeep()
    savePet()
    syncUI()
  }
  shellRow.appendChild(b)
}

// Care & Customizer Bindings
document.querySelectorAll<HTMLButtonElement>('[data-care]').forEach((btn) => {
  btn.onclick = () => triggerCare(btn.dataset.care as CareActionId)
})
btnPlayGame.onclick = startMiniGame

petNameInput.oninput = () => {
  pet.name = petNameInput.value.trim() || '小灵汐'
  savePet()
  syncUI()
}
colFur.oninput = () => {
  pet.furColor = colFur.value
  savePet()
}
colAcc.oninput = () => {
  pet.accentColor = colAcc.value
  savePet()
}
colEyeL.oninput = () => {
  pet.eyeL = colEyeL.value
  savePet()
}
colEyeR.oninput = () => {
  pet.eyeR = colEyeR.value
  savePet()
}
btnLcdMode.onclick = () => {
  pet.lcdMode = pet.lcdMode === 'color' ? 'retro' : 'color'
  sfxBeep()
  savePet()
  syncUI()
}
btnMute.onclick = () => {
  setSfxMuted(!isSfxMuted())
  btnMute.textContent = isSfxMuted() ? '🔇 音效已静音' : '🔊 8-bit 音效开'
}

// Handheld Physical Buttons + Direct LCD Boop / Drag Control
hwLeft.onpointerdown = () => {
  if (miniGame.active) keysHeld.left = true
  else triggerCare('feed_boba')
}
hwLeft.onpointerup = () => (keysHeld.left = false)
hwLeft.onpointerleave = () => (keysHeld.left = false)

hwRight.onpointerdown = () => {
  if (miniGame.active) keysHeld.right = true
  else triggerCare('brush')
}
hwRight.onpointerup = () => (keysHeld.right = false)
hwRight.onpointerleave = () => (keysHeld.right = false)

hwCenter.onclick = () => {
  if (!miniGame.active) triggerCare('pet')
}

lcdCanvas.addEventListener('pointerdown', (e) => {
  if (miniGame.active) {
    const rect = lcdCanvas.getBoundingClientRect()
    miniGame.petX = Math.max(0, Math.min(240, ((e.clientX - rect.left) / rect.width) * 320 - 40))
  } else {
    triggerCare('pet')
  }
})
lcdCanvas.addEventListener('pointermove', (e) => {
  if (miniGame.active && e.buttons > 0) {
    const rect = lcdCanvas.getBoundingClientRect()
    miniGame.petX = Math.max(0, Math.min(240, ((e.clientX - rect.left) / rect.width) * 320 - 40))
  }
})

window.addEventListener('keydown', (e) => {
  if (!miniGame.active || paused || e.target instanceof HTMLInputElement) return
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') e.preventDefault()
  if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keysHeld.left = true
  if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keysHeld.right = true
})
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keysHeld.left = false
  if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keysHeld.right = false
})

// Full progress only travels via a local file. A visitor can copy appearance only.
const restoreDialog = document.querySelector<HTMLDialogElement>('#restoreDialog')!
const backupPicker = document.querySelector<HTMLInputElement>('#backupPicker')!
const undoRestore = document.getElementById('undoRestore')!
const saveHint = document.getElementById('saveHint')!
let previousPet: PetState | null = null
let proposed: PetState | null = null
let sourceSnapshot: string | null = null

function homePet(): PetState {
  if (!visitorMode) return pet
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const own = readPet(JSON.parse(raw))
      if (!own) throw new Error('invalid save')
      return applyElapsedTime(own, Date.now())
    }
  } catch {
    throw new Error('unavailable save')
  }
  return createDefaultPet()
}

function proposeChange(imported?: PetState) {
  if (miniGame.active) return showToast('请先结束小游戏')
  try {
    sourceSnapshot = localStorage.getItem(STORAGE_KEY)
    const own = homePet()
    const next = imported || wearLook(own, pet)
    document.getElementById('restoreTitle')!.textContent = imported ? '恢复完整存档？' : '将造型带回家？'
    document.getElementById('restoreSummary')!.textContent =
      '当前 · ' + own.name + ' · ' + own.exp + ' EXP · 最高分 ' + own.highScore +
      '\n变更后 · ' + next.name + ' · ' + next.exp + ' EXP · 最高分 ' + next.highScore + '\n' +
      (imported ? '本机养成进度会被备份中的进度替换。' : '只带回名字、物种、毛色和眼睛，保留你的进度和掌机设置。') +
      '下次照料或修改前可撤销。'
    proposed = next
    restoreDialog.showModal()
  } catch {
    showToast('无法读取当前存档，已保留原样')
  }
}

function replaceOwn(next: PetState, undo: boolean) {
  try {
    if (localStorage.getItem(STORAGE_KEY) !== sourceSnapshot) {
      return showToast('其他窗口改过存档，请刷新后重试')
    }
    const own = homePet()
    const raw = JSON.stringify(next)
    localStorage.setItem(STORAGE_KEY, raw)
    sourceSnapshot = raw
    previousPet = undo ? null : { ...own }
  } catch {
    showToast('存储不可用，未更改存档')
    return
  }
  miniGame.active = false
  pauseGame(false)
  resetKeys()
  fxList.length = 0
  saveBlocked = false
  visitorMode = false
  window.history.replaceState(null, '', window.location.pathname)
  pet = { ...next }
  fxList.length = 0
  happyUntilSec = 0
  speechText = undo ? '已撤销，原来的兽崽回来了！' : '欢迎回家，' + pet.name + '！'
  undoRestore.hidden = !previousPet
  saveHint.textContent = '已保存到这台设备。换机前请导出备份。'
  syncUI()
  showToast(speechText)
}

document.getElementById('confirmRestore')!.onclick = () => {
  restoreDialog.close()
  if (proposed) replaceOwn(proposed, false)
  proposed = null
}
document.getElementById('cancelRestore')!.onclick = () => restoreDialog.close()
document.getElementById('bringLook')!.onclick = () => proposeChange()
undoRestore.onclick = () => {
  if (miniGame.active) return showToast('请先结束小游戏')
  if (previousPet) replaceOwn(previousPet, true)
}

document.getElementById('exportPet')!.onclick = () => {
  if (visitorMode) return
  const a = document.createElement('a')
  const file = new Blob([serializeBackup(pet)], { type: 'application/json' })
  a.download = 'PawGotchi-' + new Date().toISOString().slice(0,10) + '.json'
  a.href = URL.createObjectURL(file)
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
document.getElementById('importPet')!.onclick = () => backupPicker.click()
backupPicker.onchange = async () => {
  const file = backupPicker.files?.[0]
  backupPicker.value = ''
  if (!file || visitorMode) return
  try {
    const incoming = file.size <= MAX_BACKUP_SIZE && parseBackup(await file.text())
    if (!incoming) throw new Error('invalid backup')
    proposeChange(applyElapsedTime(incoming, Date.now()))
  } catch {
    showToast('备份格式或内容无效，当前存档未更改')
  }
}

// Visitor exit -> back to own pet
document.getElementById('btnAdoptMine')!.onclick = () => {
  miniGame.active = false
  pauseGame(false)
  resetKeys()
  fxList.length = 0
  saveBlocked = false
  visitorMode = false
  window.history.replaceState(null, '', window.location.pathname)
  pet = loadInitialPet()
  speechText = `🐾 欢迎回来照顾你的 ${pet.name}！`
  syncUI()
}

// Export 1080x1350 Adoption Certificate PNG
document.getElementById('btnCert')!.onclick = async () => {
  try {
    const blob = await renderAdoptionCertBlob(pet)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `PawGotchi_${pet.name}_领养证书.png`
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1500)
    showToast('🖼️ 已保存 1080p 电子兽崽领养证书！')
  } catch {
    showToast('导出证书失败，请重试')
  }
}

// Share Visit Link
document.getElementById('btnShare')!.onclick = async () => {
  const token = encodePetToken(pet)
  const url = `${window.location.origin}${window.location.pathname}#pet=${token}`
  try {
    await navigator.clipboard.writeText(
      `🐾 来云摸摸我的电子兽崽「${pet.name}」(${getPetStage(pet.exp).title})！点击打开掌机串门：${url}`,
    )
    showToast('🔗 已复制云串门链接！发给好友来摸摸你的崽')
  } catch {
    const field = document.getElementById('linkFallback') as HTMLInputElement
    field.hidden = false
    field.value = url
    field.select()
    showToast('请手动复制串门链接')
  }
}

// While idle, render at 8 fps (2 asleep). No idle loop for reduced motion.
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let lastTs = performance.now()
let inView = true
let timer = 0
let paused = false
const pauseButton = document.getElementById('pauseGame')!
function resetKeys() {
  keysHeld.left = false
  keysHeld.right = false
}
function halt() {
  clearTimeout(timer)
  resetKeys()
}
function refresh() {
  clearTimeout(timer)
  if (!inView || document.hidden || paused) return
  lastTs = performance.now()
  timer = window.setTimeout(() => tick(performance.now()), 0)
}
function requestNext() {
  clearTimeout(timer)
  if (!inView || document.hidden || paused || (!miniGame.active && reduced.matches)) return
  const delay = miniGame.active ? 32 : fxList.length ? 50 : pet.sleeping ? 500 : 125
  timer = window.setTimeout(() => tick(performance.now()), delay)
}
function pauseGame(value: boolean) {
  paused = value
  pauseButton.textContent = paused ? '继续小游戏' : '暂停'
  if (paused) halt()
  else refresh()
}
pauseButton.onclick = () => pauseGame(!paused)
document.addEventListener('visibilitychange', () => document.hidden ? halt() : refresh())
window.addEventListener('pagehide', halt)
window.addEventListener('pageshow', refresh)
window.addEventListener('blur', resetKeys)
reduced.addEventListener('change', refresh)
if ('IntersectionObserver' in window) {
  new IntersectionObserver(entries => {
    inView = entries[entries.length - 1].isIntersecting
    if (inView) refresh()
    else halt()
  }).observe(lcdCanvas)
}
function tick(now: number) {
  if (!inView || paused || document.hidden) return
  const dt = Math.min(.1, (now - lastTs) / 1000)
  lastTs = now

  if (!document.hidden) {
    // Update floating particles
    for (let i = fxList.length - 1; i >= 0; i--) {
      fxList[i].y += fxList[i].vy * dt
      fxList[i].life += dt * 0.9
      if (fxList[i].life >= 1) fxList.splice(i, 1)
    }

    // Update mini-game physics
    if (miniGame.active) {
      miniGame.timeLeft -= dt
      if (keysHeld.left) miniGame.petX = Math.max(0, miniGame.petX - 210 * dt)
      if (keysHeld.right) miniGame.petX = Math.min(240, miniGame.petX + 210 * dt)

      miniGame.spawnTimer -= dt
      if (miniGame.spawnTimer <= 0) {
        miniGame.spawnTimer = 0.55 + Math.random() * 0.35
        const r = Math.random()
        miniGame.items.push({
          x: 24 + Math.random() * 272,
          y: 26,
          speed: 95 + Math.random() * 65,
          kind: r < 0.62 ? 'star' : r < 0.85 ? 'boba' : 'cloud',
        })
      }

      for (let i = miniGame.items.length - 1; i >= 0; i--) {
        const it = miniGame.items[i]
        it.y += it.speed * dt
        const caught =
          it.y >= 162 && it.y <= 228 && it.x >= miniGame.petX + 4 && it.x <= miniGame.petX + 76
        if (caught) {
          if (it.kind === 'cloud') {
            miniGame.score = Math.max(0, miniGame.score - 2)
            sfxMiss()
          } else {
            miniGame.score += it.kind === 'boba' ? 3 : 1
            sfxCatch()
          }
          miniGame.items.splice(i, 1)
        } else if (it.y > 265) {
          miniGame.items.splice(i, 1)
        }
      }

      if (miniGame.timeLeft <= 0) {
        finishMiniGame()
      }
    }

    const still = reduced.matches && !miniGame.active
    if (still) fxList.length = 0
    renderLcdFrame(lcdCtx, pet, still ? 0 : now / 1000, fxList, miniGame, still ? 0 : happyUntilSec)
  }

  requestNext()
}

syncUI()
