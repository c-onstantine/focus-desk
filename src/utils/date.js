/**
 * 日期工具：全部按「本地时区」处理。
 *
 * 关键坑：不要用 toISOString() 切日期——它输出 UTC 时间，
 * 北京时间凌晨 0-8 点会被切到「前一天」，统计就错了。
 * 正确做法是用 getFullYear/getMonth/getDate 拼本地日期键。
 */

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * 把时间戳格式化为本地日期键 YYYY-MM-DD
 * @param {number} ts 毫秒时间戳
 * @returns {string}
 */
export function toDateKey(ts) {
  const d = new Date(ts)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 今天的日期键 */
export function todayKey() {
  return toDateKey(Date.now())
}

/**
 * 生成最近 n 天的日期键数组（含今天，按时间升序）
 * @param {number} n 天数
 * @returns {string[]}
 */
export function lastNDaysKeys(n) {
  const keys = []
  const now = new Date()
  // 先把时间归零到当天 00:00，避免时分秒干扰
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  for (let i = n - 1; i >= 0; i--) {
    keys.push(toDateKey(base - i * DAY_MS))
  }
  return keys
}

/**
 * 友好日期：今天 / 明天 / 昨天 / M月D日
 * @param {string} key YYYY-MM-DD
 * @returns {string}
 */
export function friendlyDay(key) {
  if (!key) return '未设置'
  const today = todayKey()
  if (key === today) return '今天'
  const tomorrow = toDateKey(Date.now() + DAY_MS)
  if (key === tomorrow) return '明天'
  const yesterday = toDateKey(Date.now() - DAY_MS)
  if (key === yesterday) return '昨天'
  const [, m, d] = key.split('-')
  return `${Number(m)}月${Number(d)}日`
}

/**
 * 秒数格式化为 mm:ss（计时器用），超过 1 小时为 hh:mm:ss
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(sec).padStart(2, '0')
  return h > 0 ? `${String(h).padStart(2, '0')}:${mm}:${ss}` : `${mm}:${ss}`
}

/**
 * 秒数格式化为「1小时23分」「45分钟」「30秒」（统计卡片用）
 * @param {number} seconds
 * @returns {string}
 */
export function formatDuration(seconds) {
  const s = Math.round(seconds)
  if (s < 60) return `${s}秒`
  const h = Math.floor(s / 3600)
  const m = Math.round((s % 3600) / 60)
  if (h === 0) return `${m}分钟`
  if (m === 0) return `${h}小时`
  return `${h}小时${m}分`
}

/**
 * 把日期键转成图表用的短标签，如 12-09
 * @param {string} key
 * @returns {string}
 */
export function shortLabel(key) {
  const [, m, d] = key.split('-')
  return `${m}-${d}`
}

/**
 * 判断日期键是否已过期（早于今天）
 * @param {string} key
 * @returns {boolean}
 */
export function isOverdue(key) {
  return Boolean(key) && key < todayKey()
}
