/**
 * A short three-note pearl chime, synthesised with the Web Audio API — no
 * asset to download, no credits spent, silent when the user muted the app.
 */
let ctx = null

export function playPearlChime(enabled = true) {
  if (!enabled) return
  try {
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
    if (!AC) return
    if (!ctx) ctx = new AC()
    if (ctx.state === 'suspended') {
      const resumed = ctx.resume()
      if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {})
    }
    const now = ctx.currentTime
    // A5 → D6 → G6, a bright rising arpeggio
    const notes = [880, 1174.66, 1567.98]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      const start = now + i * 0.085
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(0.12, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.6)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.62)
    })
  } catch {
    /* no audio available — the visual burst still confirms the claim */
  }
}
