/**
 * 轻量提示音：用 Web Audio API 现场合成，不依赖任何音频资源文件。
 * 浏览器要求 AudioContext 必须在用户手势（点击开始）之后创建/恢复，
 * 所以这里懒加载单例，并在每次播放时尝试 resume。
 */

let audioCtx = null

function getContext() {
  if (!audioCtx) {
    const Ctor = window.AudioContext || window.webkitAudioContext
    if (!Ctor) return null
    audioCtx = new Ctor()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

/**
 * 播放一段简单的琶音
 * @param {'start'|'finish'|'break'} [type='finish']
 */
export function playChime(type = 'finish') {
  try {
    const ctx = getContext()
    if (!ctx) return

    const melodies = {
      start: [523.25], // C5
      break: [523.25, 659.25], // C5 -> E5
      finish: [659.25, 783.99, 1046.5] // E5 -> G5 -> C6
    }
    const notes = melodies[type] || melodies.finish

    notes.forEach((frequency, index) => {
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.value = frequency

      const startAt = ctx.currentTime + index * 0.18
      gain.gain.setValueAtTime(0.0001, startAt)
      gain.gain.exponentialRampToValueAtTime(0.16, startAt + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.5)

      oscillator.connect(gain)
      gain.connect(ctx.destination)
      oscillator.start(startAt)
      oscillator.stop(startAt + 0.55)
    })
  } catch (error) {
    // 音频不可用（如无设备 / 被策略阻止）时静默降级，不影响主流程
    console.warn('[sound] 播放失败：', error)
  }
}
