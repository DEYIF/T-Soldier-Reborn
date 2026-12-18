import type { Zone } from '../levels/castle.ts'

export type Cue = Zone | 'title'
type Reed = 'flute' | 'felt' | 'glass' | 'brass'
type Arrangement = {
  tonic: number
  bpm: number
  mode: number[]
  reed: Reed
  air: number
  answer: number[]
}

const minor = [0, 2, 3, 5, 7, 8, 10]
const dorian = [0, 2, 3, 5, 7, 9, 10]
const major = [0, 2, 4, 5, 7, 9, 11]
const dusk = [0, 1, 3, 5, 7, 8, 10]
// The same four-note knock is answered by a different instrument in each wing.
const parts: Record<Cue, Arrangement> = {
  title: { tonic: 62, bpm: 84, mode: dorian, reed: 'felt', air: 520, answer: [7, 9, 8, 7, 4, 5] },
  hub: { tonic: 62, bpm: 92, mode: dorian, reed: 'felt', air: 290, answer: [2, 4, 7, 6, 4, 2] },
  bath: { tonic: 65, bpm: 76, mode: major, reed: 'glass', air: 1150, answer: [7, 4, 2, 1, 4, 7] },
  forge: { tonic: 57, bpm: 106, mode: dusk, reed: 'brass', air: 145, answer: [0, 1, 4, 3, 2, 1] },
  garden: { tonic: 60, bpm: 87, mode: major, reed: 'flute', air: 770, answer: [4, 5, 7, 8, 9, 7] },
  mine: { tonic: 59, bpm: 73, mode: minor, reed: 'felt', air: 175, answer: [0, 4, 3, 2, 1, -3] },
  mill: { tonic: 64, bpm: 98, mode: dorian, reed: 'flute', air: 430, answer: [5, 7, 9, 11, 9, 8] },
  ice: { tonic: 67, bpm: 70, mode: minor, reed: 'glass', air: 830, answer: [11, 9, 8, 7, 4, 6] },
  storm: { tonic: 61, bpm: 102, mode: dorian, reed: 'brass', air: 360, answer: [2, 6, 5, 4, 3, 7] },
  core: { tonic: 58, bpm: 82, mode: dusk, reed: 'felt', air: 110, answer: [4, 2, 1, 0, -3, 0] },
}

// Print a stereo loop asynchronously. Replaying a cue then costs one source node,
// independent of frame rate. No sample files, timers or live oscillator scheduler.
async function render(zone: Cue, boss: boolean) {
  const { tonic, bpm, mode, reed, answer, air } = parts[zone]
  const scale = boss && mode === major ? minor : mode
  const beat = 60 / (boss ? bpm + 42 : bpm)
  const rate = 22050
  const length = Math.round(16 * 4 * beat * rate)
  const ctx = new OfflineAudioContext(2, length, rate)
  const seconds = length / rate
  const pitch = (degree: number) =>
    440 * 2 ** ((tonic - 69 + scale[((degree % 7) + 7) % 7] + Math.floor(degree / 7) * 12) / 12)
  const wave = (...levels: number[]) =>
    ctx.createPeriodicWave(new Float32Array(levels.length + 1), new Float32Array([0, ...levels]))
  const voices = {
    flute: wave(1, 0.13, 0.062, 0.027),
    felt: wave(1, 0.32, 0.045, 0.087, 0.025),
    glass: wave(1, 0.055, 0, 0.34, 0, 0.02, 0.045),
    brass: wave(1, 0.47, 0.22, 0.11, 0.051),
  }
  const hall = ctx.createGain()
  hall.connect(ctx.destination)
  // Staggered early reflections and one distant return down the pipe.
  for (const [lag, level, pan] of [
    [0.083, 0.16, -0.6],
    [0.131, 0.12, 0.7],
    [beat * 0.75, zone === 'mine' ? 0.29 : 0.17, -0.27],
  ]) {
    const echo = ctx.createDelay(1)
    echo.delayTime.value = lag
    const send = ctx.createGain()
    send.gain.value = level
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = pan
    hall.connect(echo).connect(stereo).connect(send).connect(ctx.destination)
  }
  function note(
    at: number,
    degree: number,
    span: number,
    level: number,
    pan: number,
    instrument: Reed | 'bass' | 'kick' | 'pad' | 'drip',
  ) {
    const start = at * beat
    const end = start + span * beat
    const hz = pitch(degree)
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    gain.gain.value = 0
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = pan
    let attack = 0.011
    if (instrument === 'pad') {
      attack = 0.35
      osc.detune.value = pan * 8
    } else if (instrument === 'bass') {
      osc.type = 'triangle'
    } else if (instrument === 'kick' || instrument === 'drip') {
      osc.frequency.setValueAtTime(hz, start)
      osc.frequency.exponentialRampToValueAtTime(instrument === 'kick' ? 44 : hz * 1.54, start + 0.091)
    } else {
      osc.setPeriodicWave(voices[instrument])
      if (instrument === 'flute') attack = 0.067
    }
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(level, start + attack)
    gain.gain.exponentialRampToValueAtTime(0.00004, end)
    osc
      .connect(gain)
      .connect(stereo)
      .connect(instrument === 'kick' || instrument === 'bass' ? ctx.destination : hall)
    osc.start(start)
    osc.stop(end)
  }

  // Two softly filtered, independent air currents. Reuse the noise for dry taps.
  const noise = ctx.createBuffer(2, rate * 4, rate)
  let seed = 971 * tonic
  for (let c = 0; c < 2; c++) {
    const data = noise.getChannelData(c)
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      data[i] = seed / 2147483648 - 1
    }
  }
  const breeze = ctx.createBufferSource()
  breeze.buffer = noise
  breeze.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = air
  filter.Q.value = 1.14
  const movement = ctx.createGain()
  const strength = 0.016 * Math.sqrt(500 / air)
  movement.gain.setValueAtTime(0, 0)
  for (let i = 1; i < 32; i++)
    movement.gain.linearRampToValueAtTime(strength * (1 + 0.44 * Math.sin(i * 2.36)), (seconds * i) / 32)
  movement.gain.linearRampToValueAtTime(0, seconds)
  breeze.connect(filter).connect(movement).connect(ctx.destination)
  breeze.start()
  function click(at: number, level: number) {
    const tap = ctx.createBufferSource()
    tap.buffer = noise
    const start = at * beat
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, 0)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(level, start + 0.003)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.082)
    tap.connect(gain).connect(hall)
    tap.start(start, at % 3, 0.089)
  }

  const roots = boss
    ? [0, 0, 5, 4, 0, 2, 5, 4, 3, 5, 0, 4, 5, 3, 4, 0]
    : [0, 3, 5, 4, 0, 2, 3, 4, 5, 3, 0, 2, 3, 4, 0, 0]
  const knock = [4, 7, 8, 4]
  for (const [bar, root] of roots.entries()) {
    const at = bar * 4
    const tail = bar === 15
    const side = bar % 2 ? -1 : 1
    // Alternate a muted bass with slow organ fifths. Let every fourth bar breathe.
    note(at, root - 14, tail ? 2.5 : 3.8, 0.029, 0, 'bass')
    note(at + 0.06, root - 7, tail ? 2.9 : 4.48, 0.013, -0.38, 'pad')
    note(at + 0.16, root - 3, tail ? 2.8 : 4.31, 0.011, 0.46, 'pad')
    if (tail) continue
    if (boss) {
      for (const pulse of [0, 1.5, 2, 3.5]) {
        note(at + pulse, -7, 0.62, 0.036, 0, 'kick')
        note(at + pulse + 0.035, root - (pulse === 1.5 ? 3 : 7), 0.54, 0.021, 0.12, 'brass')
      }
      click(at + 1, 0.024)
      click(at + 3, 0.025)
      if (bar % 2) click(at + 3.25, 0.013)
    } else if (bar % 4 !== 3) {
      note(at + 1.54, root - 3, 1.26, 0.011, side * 0.48, 'felt')
      if (zone === 'forge' || zone === 'mill' || zone === 'storm') {
        click(at + 1, 0.014)
        click(at + 2.54, 0.009)
        note(at + 3, root - 10, 0.74, 0.022, 0, 'bass')
      }
      if (zone === 'bath' || zone === 'garden' || zone === 'mine')
        note(at + 3.31, root + 4, 0.51, 0.008, side * 0.72, 'drip')
    }

    if (bar % 4 === 0) {
      knock.forEach((degree, i) =>
        note(
          at + [0.04, 0.8, 1.56, 2.54][i],
          degree + (bar === 8 ? -3 : 0),
          i === 3 ? 2.12 : 1.44,
          0.023,
          -0.18,
          reed,
        ),
      )
    } else if (bar % 4 === 1) {
      // An answering line spans two bars. The reprise inverts the order.
      const phrase = bar === 9 ? [...answer].reverse() : answer
      phrase.forEach((degree, i) =>
        note(
          at + [0.51, 1.03, 2.08, 3.6, 4.06, 5.53][i],
          degree + (bar === 5 ? -2 : 0),
          i === 5 ? 2.3 : 1.52,
          i % 2 ? 0.017 : 0.021,
          0.22,
          reed,
        ),
      )
    } else if (bar === 7 || bar === 14) {
      note(at + 0.04, 7, 2.9, 0.018, 0, 'glass')
    }
  }
  return ctx.startRendering()
}

type Playing = { key: string; source: AudioBufferSourceNode; gain: GainNode; start: number }

export class CastleMusic {
  private cache = new Map<string, AudioBuffer>()
  private positions = new Map<string, number>()
  private current?: Playing
  private fading?: Playing
  private wanted = ''
  private rendering = false
  private disabled = false

  request(ctx: AudioContext, zone: Cue, boss: boolean) {
    if (this.disabled || typeof OfflineAudioContext === 'undefined') return
    const key = boss ? zone + '-fight' : zone
    this.wanted = key
    if (this.current?.key === key || this.rendering) return
    const ready = this.cache.get(key)
    if (ready) {
      this.start(ctx, key, ready)
      return
    }
    this.rendering = true
    // Keep at most one render in flight, even while passing through doorways.
    render(zone, boss)
      .then((buffer) => {
        if (this.cache.size >= 3) this.cache.delete(this.cache.keys().next().value!)
        this.cache.set(key, buffer)
        if (key === this.wanted && ctx.state === 'running') this.start(ctx, key, buffer)
      })
      .catch(() => {
        this.disabled = true
        this.stop()
      })
      .finally(() => {
        this.rendering = false
      })
  }

  private start(ctx: AudioContext, key: string, buffer: AudioBuffer) {
    this.release(0.75)
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    const now = ctx.currentTime
    const offset = this.positions.get(key) ?? 0
    source.buffer = buffer
    source.loop = true
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(1.08, now + 0.76)
    source.connect(gain).connect(ctx.destination)
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      if (this.fading?.source === source) this.fading = undefined
    }
    source.start(now, offset)
    this.current = { key, source, gain, start: now - offset }
  }

  private release(fade: number) {
    if (!this.current) return
    const { key, source, gain, start } = this.current
    const now = source.context.currentTime
    this.positions.set(key, (now - start) % source.buffer!.duration)
    if (this.fading) {
      this.fading.gain.disconnect()
      this.fading.source.stop()
    }
    const volume = gain.gain.value
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(volume, now)
    gain.gain.linearRampToValueAtTime(0, now + fade)
    source.stop(now + fade + 0.01)
    this.fading = this.current
    this.current = undefined
  }

  stop() {
    this.wanted = ''
    this.release(0.085)
  }
}
