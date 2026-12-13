import assert from 'node:assert/strict'
import test from 'node:test'
import { buildTiebaWebUrl, compareRankedStories, computeHeatScore } from './score.mjs'

test('computeHeatScore calculates weighted total and breakdown accurately', () => {
  const res = computeHeatScore({
    reply_num: 100,
    agree: 200,
    collect_num: 50,
    view_num: 10000,
  })
  // 100*12 + 200*5 + 50*18 + 10000*0.08 = 1200 + 1000 + 900 + 800 = 3900
  assert.equal(res.score, 3900)
  assert.deepEqual(res.breakdown, {
    reply: 1200,
    agree: 1000,
    collect: 900,
    view: 800,
  })
})

test('computeHeatScore handles null/missing collect_num gracefully', () => {
  const res = computeHeatScore({
    reply_num: 50,
    agree: 10,
    collect_num: null,
    view_num: 500,
  })
  // 600 + 50 + 0 + 40 = 690
  assert.equal(res.score, 690)
  assert.equal(res.breakdown.collect, 0)
})

test('compareRankedStories sorts deterministically by score, reply, agree, then tid asc', () => {
  const items = [
    { tid: 200, heatScore: 1000, metrics: { reply_num: 10, agree: 20 } },
    { tid: 100, heatScore: 1000, metrics: { reply_num: 10, agree: 20 } },
    { tid: 300, heatScore: 1500, metrics: { reply_num: 5, agree: 1 } },
    { tid: 400, heatScore: 1000, metrics: { reply_num: 50, agree: 1 } },
  ]
  const sorted = [...items].sort(compareRankedStories).map((x) => x.tid)
  assert.deepEqual(sorted, [300, 400, 100, 200])
})

test('buildTiebaWebUrl formats canonical tieba url', () => {
  assert.equal(buildTiebaWebUrl(7688600624), 'https://tieba.baidu.com/p/7688600624')
})
