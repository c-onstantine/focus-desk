/**
 * 生成唯一 ID。
 * 优先使用浏览器原生 crypto.randomUUID()（安全上下文可用），
 * 不可用时退回到「时间戳 + 随机串」，保证本地场景唯一即可。
 *
 * @param {string} [prefix='id'] 前缀，便于在 localStorage 里辨认数据类型
 * @returns {string}
 */
export function uid(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}
