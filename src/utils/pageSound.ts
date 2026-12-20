let audio: AudioContext | undefined
const soundKey = 'eve-tieba:page-sound:v1'

export function soundEnabled() {
  try { return localStorage.getItem(soundKey) !== 'off' } catch { return true }
}

export function saveSound(enabled: boolean) {
  try { localStorage.setItem(soundKey, enabled ? 'on' : 'off') } catch { /* session only */ }
}

export function playPageTurn() {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
    const start = audio.currentTime
    const source = audio.createBufferSource()
    const paper = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.34), audio.sampleRate)
    const samples = paper.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    source.buffer = paper
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(3700, start)
    filter.frequency.exponentialRampToValueAtTime(850, start + 0.32)
    const volume = audio.createGain()
    volume.gain.setValueAtTime(0, start)
    volume.gain.linearRampToValueAtTime(0.09, start + 0.03)
    volume.gain.linearRampToValueAtTime(0.025, start + 0.09)
    volume.gain.linearRampToValueAtTime(0.14, start + 0.16)
    volume.gain.linearRampToValueAtTime(0, start + 0.33)
    source.connect(filter).connect(volume).connect(audio.destination)
    source.start()
  } catch { /* Reading remains available when audio is blocked. */ }
}
