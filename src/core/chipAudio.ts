let audioCtx: AudioContext | null = null
let muted = false

export function isSfxMuted(): boolean {
  return muted
}

export function setSfxMuted(val: boolean): void {
  muted = val
}

function getCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null
  try {
    if (!audioCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return null
      audioCtx = new Ctor()
    }
    if (audioCtx.state === 'suspended') void audioCtx.resume()
    return audioCtx
  } catch {
    return null
  }
}

function playNotes(notes: Array<[number, number, number]>, type: OscillatorType = 'square') {
  const ctx = getCtx()
  if (!ctx) return
  try {
    let t = ctx.currentTime
    for (const [freq, dur, vol] of notes) {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, t)
      g.gain.setValueAtTime(vol, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + dur)
      osc.connect(g)
      g.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + dur + 0.01)
      t += dur * 0.85
    }
  } catch {
    // ignore audio block
  }
}

export function sfxBeep() {
  playNotes([[880, 0.045, 0.07]], 'square')
}
export function sfxEat() {
  playNotes(
    [
      [440, 0.06, 0.08],
      [587, 0.06, 0.08],
      [784, 0.09, 0.08],
    ],
    'triangle',
  )
}
export function sfxHappy() {
  playNotes(
    [
      [659, 0.06, 0.07],
      [880, 0.06, 0.07],
      [1046, 0.12, 0.08],
    ],
    'square',
  )
}
export function sfxBrush() {
  playNotes(
    [
      [523, 0.05, 0.06],
      [659, 0.05, 0.06],
      [587, 0.05, 0.06],
      [784, 0.09, 0.07],
    ],
    'triangle',
  )
}
export function sfxCatch() {
  playNotes(
    [
      [987, 0.05, 0.08],
      [1318, 0.09, 0.08],
    ],
    'square',
  )
}
export function sfxMiss() {
  playNotes(
    [
      [260, 0.08, 0.08],
      [190, 0.12, 0.08],
    ],
    'sawtooth',
  )
}
export function sfxLevelUp() {
  playNotes(
    [
      [523, 0.08, 0.09],
      [659, 0.08, 0.09],
      [784, 0.08, 0.09],
      [1046, 0.22, 0.1],
    ],
    'square',
  )
}
