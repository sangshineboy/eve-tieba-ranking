/**
 * EVE 贴吧榜综合热度计分引擎（tieba-heat-v1）
 *
 * 公式：Score = round(reply * 12 + agree * 5 + collect * 18 + view * 0.08)
 * - 回复数 (×12)：反映连载讨论深度与持续热度
 * - 点赞数 (×5)：反映读者认同与出圈传播力
 * - 收藏数 (×18)：反映长文故事的“值得留档/反复回看”含金量
 * - 浏览量 (×0.08)：反映整体触达广度
 */

export const FORMULA_ID = 'tieba-heat-v1'

export const WEIGHTS = Object.freeze({
  reply: 12,
  agree: 5,
  collect: 18,
  view: 0.08,
})

export function computeHeatScore(metrics) {
  const reply = Math.max(0, Number(metrics?.reply_num ?? 0) || 0)
  const agree = Math.max(0, Number(metrics?.agree ?? 0) || 0)
  const collect = Math.max(0, Number(metrics?.collect_num ?? 0) || 0)
  const view = Math.max(0, Number(metrics?.view_num ?? 0) || 0)

  const replyPart = reply * WEIGHTS.reply
  const agreePart = agree * WEIGHTS.agree
  const collectPart = collect * WEIGHTS.collect
  const viewPart = view * WEIGHTS.view
  const rawTotal = replyPart + agreePart + collectPart + viewPart
  const score = Math.round(rawTotal)

  const denom = rawTotal > 0 ? rawTotal : 1
  return {
    score,
    breakdown: {
      reply: Math.round(replyPart),
      agree: Math.round(agreePart),
      collect: Math.round(collectPart),
      view: Math.round(viewPart),
    },
    shares: {
      reply: Number(((replyPart / denom) * 100).toFixed(1)),
      agree: Number(((agreePart / denom) * 100).toFixed(1)),
      collect: Number(((collectPart / denom) * 100).toFixed(1)),
      view: Number(((viewPart / denom) * 100).toFixed(1)),
    },
  }
}

export function compareRankedStories(a, b) {
  if (b.heatScore !== a.heatScore) return b.heatScore - a.heatScore
  if (b.metrics.reply_num !== a.metrics.reply_num) return b.metrics.reply_num - a.metrics.reply_num
  if (b.metrics.agree !== a.metrics.agree) return b.metrics.agree - a.metrics.agree
  return a.tid - b.tid
}

export function buildTiebaWebUrl(tid) {
  return `https://tieba.baidu.com/p/${tid}`
}
