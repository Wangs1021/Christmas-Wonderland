// Original celesta / harp setting of the public-domain melody “Silent Night”.
// Time is in eighth notes. Each row has six beats, with a second chord when
// the harmony changes mid-bar. Numbers are MIDI pitches, not samples.
const C = [36, 48, 55, 60, 64, 67], F = [41, 48, 53, 57, 60, 65]
const G7 = [43, 47, 53, 55, 59, 62], CG = [43, 48, 52, 55, 60, 64]
const C9 = [36, 48, 55, 62, 64, 67], FM7 = [41, 48, 53, 57, 60, 64]
const opening = [[67, 1.5], [69, 0.5], [67, 1], [64, 3]]
const answer = [[69, 2], [69, 1], [72, 1.5], [71, 0.5], [69, 1]]
const score = [
  [C, opening],
  [C, opening],
  [G7, [[74, 2], [74, 1], [71, 3]]],
  [C, [[72, 2], [72, 1], [67, 3]]],
  [F, answer],
  [C, opening],
  [F, answer],
  [C, opening],
  [G7, [[74, 2], [74, 1], [77, 1.5], [74, 0.5], [71, 1]]],
  [C, [[72, 3], [76, 3]]],
  [CG, [[72, 1], [67, 1], [64, 1], [67, 1.5], [65, 0.5], [62, 1]], G7],
  [C, [[60, 6]]],
  [FM7, [[76, 2], [72, 1], [69, 2], [65, 1]]],
  [C9, [[67, 3], [74, 1.5], [72, 1.5]]],
]

const eighth = 0.432
const cycle = score.length * 2 * 6 * eighth
const notes = []
function compose() {
  const note = (at, key, beats, level, voice) => {
    notes.push({ time: at * eighth, key, duration: beats * eighth, level, voice })
  }
  for (let verse = 0; verse < 2; verse++) {
    score.forEach(([chord, tune, change = chord], bar) => {
      const start = (verse * score.length + bar) * 6
      let at = start
      for (const [key, length] of tune) {
        const level = bar >= 12 ? 0.046 : 0.09
        note(at, key, length + 1.7, level, 'celesta')
        if (verse && length >= 1.5) note(at + 0.035, key + 12, length + 1, 0.022, 'harp')
        at += length
      }
      note(start, chord[0], chord === change ? 7 : 4, 0.065, 'bass')
      if (chord !== change) note(start + 3, change[0], 4, 0.05, 'bass')
      const pattern = verse ? [1, 3, 4, 5, 4, 2] : [1, 2, 4, 3, 2, 4]
      pattern.forEach((i, beat) => {
        const delay = 0.025 + 0.02 * Math.sin(beat * 1.2 + bar)
        note(start + beat + delay, (beat < 3 ? chord : change)[i],
          3.6, [0.045, 0.035, 0.028, 0.04, 0.03, 0.022][beat], 'harp')
      })
      // A sustained, gently swelling upper voice in the second variation.
      if (verse) note(start, chord[3], 7.5, 0.021, 'pad')
    })
  }
  notes.sort((a, b) => a.time - b.time)
}
compose()

function createHall(context) {
  const convolver = context.createConvolver()
  const length = Math.floor(context.sampleRate * 2.7)
  const response = context.createBuffer(2, length, context.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const wave = response.getChannelData(channel)
    let smooth = 0
    for (let i = 0; i < length; i++) {
      smooth = smooth * 0.7 + (Math.random() * 2 - 1) * 0.3
      wave[i] = smooth * Math.min(1, i / 850) * (1 - i / length) ** 3.4
    }
  }
  convolver.buffer = response
  return convolver
}

export function createMusic({ onEnd = () => {} } = {}) {
  let context, analyser, master, bins, previous, waves, channels
  let volume = 0.55, muted = false, playing = false, track = null
  let offset = 0, origin = 0, timer, next = 0, loop = 0
  let command = 0, pending = null
  let lastSample = 0, lastBeat = -1, energy = 0, averageFlux = 0
  const voices = new Set()

  function createGraph() {
    if (context) return
    const Context = window.AudioContext || window.webkitAudioContext
    if (!Context) throw new Error('浏览器不支持 Web Audio')
    context = new Context()
    master = context.createGain()
    master.gain.value = muted ? 0 : volume
    master.connect(context.destination)
    analyser = context.createAnalyser()
    analyser.fftSize = 1024
    analyser.smoothingTimeConstant = 0.32
    bins = new Float32Array(analyser.frequencyBinCount)
    previous = new Float32Array(bins.length)
    analyser.connect(master)

    // Route live instruments through the room. Uploaded music stays dry.
    const instruments = context.createGain()
    instruments.gain.value = 1.95
    instruments.connect(analyser)
    const room = createHall(context)
    instruments.connect(room)
    const wet = context.createGain()
    wet.gain.value = 0.35
    room.connect(wet).connect(analyser)
    const wave = (harmonics) => context.createPeriodicWave(
      new Float32Array(harmonics.length), Float32Array.from(harmonics)
    )
    waves = {
      celesta: wave([0, 1, 0.28, 0.045, 0.076, 0, 0.012]),
      harp: wave([0, 1, 0.34, 0.11, 0.04, 0.025]),
      pad: wave([0, 1, 0.31, 0.08]),
      bass: wave([0, 1, 0.38, 0.15, 0.04]),
    }
    channels = {}
    for (const [key, pan] of Object.entries({ celesta: 0.12, harp: -0.3, pad: 0.39, bass: 0 })) {
      const bus = context.createStereoPanner()
      bus.pan.value = pan
      bus.connect(instruments)
      channels[key] = bus
    }
  }

  function sound({ key, duration, level, voice }, when, flourish = false) {
    const frequency = 440 * 2 ** ((key - 69) / 12)
    function strike(ratio, amp, length, attack) {
      const osc = context.createOscillator()
      const env = context.createGain()
      if (ratio === 1) osc.setPeriodicWave(waves[voice])
      osc.frequency.value = frequency * ratio
      env.gain.setValueAtTime(0, when)
      env.gain.linearRampToValueAtTime(amp, when + attack)
      env.gain.exponentialRampToValueAtTime(amp * 0.24, when + length * 0.56)
      env.gain.exponentialRampToValueAtTime(0.00001, when + length)
      osc.connect(env).connect(channels[voice])
      osc.start(when)
      osc.stop(when + length + 0.01)
      const pair = { osc, env }
      if (!flourish) voices.add(pair)
      osc.onended = () => {
        voices.delete(pair)
        osc.disconnect()
        env.disconnect()
      }
    }
    strike(1, level, duration, { celesta: 0.012, harp: 0.019, bass: 0.09, pad: 0.62 }[voice])
    if (voice === 'celesta') strike(2.756, level * 0.113, 0.42, 0.005)
  }

  function schedule() {
    const time = context.currentTime - origin
    // Skip elapsed measures after background tab throttling.
    loop = Math.max(loop, Math.floor(time / cycle))
    while (loop * cycle + notes[next].time < time + 0.38) {
      const note = notes[next++]
      const at = loop * cycle + note.time
      if (at >= time - 0.035) sound(note, Math.max(context.currentTime, origin + at))
      if (next === notes.length) {
        next = 0
        loop++
      }
    }
  }
  async function play() {
    if (playing) return
    const token = ++command
    createGraph()
    await context.resume()
    if (token !== command) return
    if (track) {
      await track.audio.play()
      if (token !== command) return
    } else {
      origin = context.currentTime + 0.028 - offset
      loop = next = 0
      schedule()
      timer = setInterval(schedule, 105)
    }
    playing = true
  }

  function pause() {
    command++
    if (track) track.audio.pause()
    if (!playing) return
    playing = false
    if (!track) {
      clearInterval(timer)
      const time = context.currentTime
      offset = Math.max(0, time - origin) % cycle
      for (const { osc, env } of voices) {
        const gain = env.gain
        if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(time)
        else {
          const value = gain.value
          gain.cancelScheduledValues(time)
          gain.setValueAtTime(value, time)
        }
        gain.linearRampToValueAtTime(0, time + 0.04)
        osc.stop(time + 0.05)
      }
      voices.clear()
    }
    previous.fill(0)
    averageFlux = energy = 0
  }

  function release(item) {
    if (!item) return
    item.audio.onended = item.audio.onerror = item.audio.onloadedmetadata = null
    item.audio.pause()
    item.node?.disconnect()
    item.audio.removeAttribute('src')
    item.audio.load()
    URL.revokeObjectURL(item.url)
  }

  async function load(file) {
    pending?.cancel()
    let candidate = null
    if (file) {
      createGraph()
      const audio = new Audio()
      candidate = { audio, url: URL.createObjectURL(file) }
      const valid = await new Promise((resolve, reject) => {
        pending = candidate
        candidate.cancel = () => {
          release(candidate)
          resolve(false)
        }
        audio.preload = 'metadata'
        audio.onloadedmetadata = () => resolve(true)
        audio.onerror = () => {
          release(candidate)
          pending = null
          reject(new Error('无法读取这首音乐，请更换文件'))
        }
        audio.src = candidate.url
      })
      if (!valid || pending !== candidate) return
      audio.onloadedmetadata = null
      candidate.node = context.createMediaElementSource(audio)
      candidate.node.connect(analyser)
      audio.onerror = audio.onended = () => {
        if (track === candidate) {
          pause()
          onEnd()
        }
      }
    }
    pending = null
    const resume = playing
    pause()
    release(track)
    track = candidate
    offset = 0
    if (resume) await play()
  }

  function updateVolume() {
    if (master) master.gain.setTargetAtTime(muted ? 0 : volume, context.currentTime, 0.018)
  }
  function chime() {
    createGraph()
    context.resume().catch(() => {})
    const now = context.currentTime + 0.018
    ;[60, 67, 72, 76, 79, 84, 88, 91, 96].forEach((key, i) => {
      sound({ key, voice: 'celesta', level: 0.075 - i * 0.004, duration: 2.6 },
        now + i * 0.145, true)
    })
  }
  function sample() {
    if (!playing) return { energy: 0, beat: false }
    const now = context.currentTime
    const dt = Math.max(0, Math.min(0.15, now - lastSample))
    lastSample = now
    analyser.getFloatFrequencyData(bins)
    let power = 0, flux = 0
    const step = context.sampleRate / analyser.fftSize
    for (let i = 1; i < bins.length && i * step < 4800; i++) {
      const amplitude = 10 ** (bins[i] / 20)
      const weight = i * step < 225 ? 1.7 : 1
      power += weight * amplitude * amplitude
      flux += weight * Math.max(0, amplitude - previous[i])
      previous[i] = amplitude
    }
    const target = 1 - Math.exp(-11 * Math.sqrt(power))
    energy += (target - energy) * (1 - Math.exp(-dt * (target > energy ? 25 : 6)))
    const beat = flux > Math.max(0.014, averageFlux * 2.8) && now - lastBeat > 0.29
    if (beat) lastBeat = now
    averageFlux += (flux - averageFlux) * (1 - Math.exp(-dt * 2.8))
    return { energy, beat }
  }
  return {
    play, pause, load, sample, chime,
    setVolume(value) { volume = Math.max(0, Math.min(1, value)); updateVolume() },
    setMuted(value) { muted = Boolean(value); updateVolume() },
    get playing() { return playing },
  }
}
