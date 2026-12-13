import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  FORMULA_ID,
  WEIGHTS,
  buildTiebaWebUrl,
  compareRankedStories,
  computeHeatScore,
} from './score.mjs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')
const DATA_DIR = path.join(ROOT_DIR, 'data')
const SNAPSHOTS_DIR = path.join(DATA_DIR, 'snapshots')
const PUBLIC_METRICS_FILE = path.join(DATA_DIR, 'public-metrics.json')
const OUT_FILE = path.join(ROOT_DIR, 'public', 'data', 'ranking.json')

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

function mergeThreadRecord(prev, next) {
  if (!prev) return { ...next }
  return {
    ...prev,
    ...next,
    fname: prev.fname || next.fname,
    title: prev.title || next.title,
    author: prev.author?.show_name ? prev.author : next.author,
    is_good: Boolean(prev.is_good || next.is_good),
    reply_num: Math.max(Number(prev.reply_num || 0), Number(next.reply_num || 0)),
    agree: Math.max(Number(prev.agree || 0), Number(next.agree || 0)),
    view_num: Math.max(Number(prev.view_num || 0), Number(next.view_num || 0)),
    share_num: Math.max(Number(prev.share_num || 0), Number(next.share_num || 0)),
    collect_num:
      next.collect_num !== null && next.collect_num !== undefined
        ? Number(next.collect_num)
        : prev.collect_num !== null && prev.collect_num !== undefined
          ? Number(prev.collect_num)
          : 0,
    create_date: prev.create_date || next.create_date || '',
    last_date:
      (next.last_date || '') > (prev.last_date || '')
        ? next.last_date
        : prev.last_date || next.last_date || '',
  }
}

function normalizeForumKey(fname) {
  if (fname === 'eve欧服') return 'eve欧服'
  return 'eve'
}

function sanitizePublicThread(raw) {
  return {
    tid: Number(raw.tid),
    fname: raw.fname || 'eve',
    title: raw.title || '',
    author: {
      show_name: raw.author?.show_name || raw.author?.user_name || '匿名飞行员',
      level: Number(raw.author?.level || 0),
    },
    is_good: Boolean(raw.is_good),
    reply_num: Number(raw.reply_num || 0),
    agree: Number(raw.agree || 0),
    collect_num: Number(raw.collect_num || 0),
    view_num: Number(raw.view_num || 0),
    share_num: Number(raw.share_num || 0),
    create_date: raw.create_date || '',
    last_date: raw.last_date || raw.create_date || '',
  }
}

function build() {
  const siteConfig = readJson(path.join(DATA_DIR, 'site-config.json'))
  const editorial = readJson(path.join(DATA_DIR, 'editorial.json'))

  const threadMap = new Map()
  const forumMetaMap = new Map()

  // 1. 优先读取公开精简指标快照（供公开仓库与 CI 独立构建，不含楼层原文）
  if (fs.existsSync(PUBLIC_METRICS_FILE)) {
    const pub = readJson(PUBLIC_METRICS_FILE)
    for (const f of pub.forums || []) {
      if (f.fname) forumMetaMap.set(f.fname, f)
    }
    for (const t of pub.threads || []) {
      if (t.tid) threadMap.set(Number(t.tid), mergeThreadRecord(threadMap.get(Number(t.tid)), t))
    }
  }

  // 2. 若本地工作区存在原始快照（已加入 .gitignore），则合并最新指标并刷新公开精简快照
  const snapshotFiles = siteConfig.snapshotFiles || []
  let loadedLocalSnapshot = false
  for (const fileName of snapshotFiles) {
    const filePath = path.join(SNAPSHOTS_DIR, fileName)
    if (!fs.existsSync(filePath)) continue
    loadedLocalSnapshot = true
    const snap = readJson(filePath)
    for (const f of snap.forums || []) {
      if (f.fname && !forumMetaMap.has(f.fname)) {
        forumMetaMap.set(f.fname, {
          fname: f.fname,
          member_num: Number(f.member_num || 0),
          post_num: Number(f.post_num || 0),
        })
      }
    }
    for (const t of snap.threads || []) {
      if (!t.tid) continue
      const tid = Number(t.tid)
      threadMap.set(tid, mergeThreadRecord(threadMap.get(tid), t))
    }
  }

  if (threadMap.size === 0) {
    throw new Error('未找到可用数据源（缺少 data/public-metrics.json 或本地 data/snapshots/）')
  }

  const curatedTids = new Set()
  const builtStories = []
  for (const entry of editorial) {
    curatedTids.add(Number(entry.tid))
    const raw = threadMap.get(Number(entry.tid))
    if (!raw) {
      throw new Error(`Editorial tid=${entry.tid} (${entry.id}) not found in metrics/snapshots!`)
    }

    // 多帖合辑聚合各关联帖数据（去重 tid）
    const relatedTids = new Set([Number(entry.tid)])
    const aggMetrics = {
      reply_num: Number(raw.reply_num || 0),
      agree: Number(raw.agree || 0),
      collect_num: Number(raw.collect_num || 0),
      view_num: Number(raw.view_num || 0),
      share_num: Number(raw.share_num || 0),
    }

    if (Array.isArray(entry.relatedPosts)) {
      for (const rel of entry.relatedPosts) {
        const relTid = Number(rel.tid)
        if (!relTid || relatedTids.has(relTid)) continue
        relatedTids.add(relTid)
        curatedTids.add(relTid)
        const relRaw = threadMap.get(relTid)
        if (relRaw) {
          aggMetrics.reply_num += Number(relRaw.reply_num || 0)
          aggMetrics.agree += Number(relRaw.agree || 0)
          aggMetrics.collect_num += Number(relRaw.collect_num || 0)
          aggMetrics.view_num += Number(relRaw.view_num || 0)
          aggMetrics.share_num += Number(relRaw.share_num || 0)
        }
      }
    }

    const { score, breakdown, shares } = computeHeatScore(aggMetrics)
    const forumKey = normalizeForumKey(raw.fname)
    const createDate = raw.create_date || '2020-01-01'
    const lastDate = raw.last_date || createDate
    const year = Number(createDate.slice(0, 4)) || 2020

    builtStories.push({
      rank: 0,
      id: entry.id,
      tid: Number(entry.tid),
      title: raw.title,
      displayTitle: entry.displayTitle || raw.title,
      forum: forumKey,
      forumLabel: forumKey === 'eve欧服' ? 'EVE 欧服吧' : 'EVE 吧',
      serverScope: entry.serverScope || (forumKey === 'eve欧服' ? '欧服 / 宁静' : '国服 / 晨曦'),
      author: raw.author?.show_name || raw.author?.user_name || '匿名飞行员',
      authorLevel: Number(raw.author?.level || 0),
      category: entry.category,
      format: entry.format || 'long-text',
      status: entry.status || 'classic',
      createDate,
      lastDate,
      year,
      isGood: Boolean(raw.is_good),
      summary: entry.summary,
      quote: entry.quote || undefined,
      highlights: entry.highlights || [],
      tags: entry.tags || [],
      readHint: entry.readHint || '故事阅读',
      webUrl: buildTiebaWebUrl(entry.tid),
      metrics: aggMetrics,
      heatScore: score,
      scoreBreakdown: breakdown,
      scoreShares: shares,
      relatedPosts: entry.relatedPosts || undefined,
      timeline: entry.timeline || undefined,
      memeGuideRef: entry.memeGuideRef || undefined,
    })
  }

  // 同步输出脱敏后的公开精简指标快照（仅保留已收录 tid 的公开数字指标，不含任何楼层原文或预览）
  if (loadedLocalSnapshot || !fs.existsSync(PUBLIC_METRICS_FILE)) {
    const publicForums = ['eve', 'eve欧服'].map((fname) => {
      const meta = forumMetaMap.get(fname)
      return {
        fname,
        member_num: Number(meta?.member_num || 0),
        post_num: Number(meta?.post_num || 0),
      }
    })
    const publicThreads = [...curatedTids]
      .sort((a, b) => a - b)
      .map((tid) => threadMap.get(tid))
      .filter(Boolean)
      .map(sanitizePublicThread)

    const publicSnapshot = {
      schemaVersion: 'eve-tieba-public-metrics-v1',
      snapshotDate: siteConfig.snapshotDate,
      note: '仅包含已收录主题帖的公开计数指标与标题元数据，不含楼层正文或采集脚本。',
      forums: publicForums,
      threads: publicThreads,
    }
    fs.writeFileSync(PUBLIC_METRICS_FILE, JSON.stringify(publicSnapshot, null, 2) + '\n', 'utf8')
  }

  builtStories.sort(compareRankedStories)
  builtStories.forEach((story, idx) => {
    story.rank = idx + 1
  })

  const eveCount = builtStories.filter((s) => s.forum === 'eve').length
  const serenityCount = builtStories.filter((s) => s.forum === 'eve欧服').length
  const seriesCount = builtStories.filter((s) => s.format === 'series').length
  const totalReplies = builtStories.reduce((acc, s) => acc + s.metrics.reply_num, 0)
  const totalViews = builtStories.reduce((acc, s) => acc + s.metrics.view_num, 0)

  const forums = ['eve', 'eve欧服'].map((fname) => {
    const meta = forumMetaMap.get(fname)
    return {
      fname,
      label: fname === 'eve欧服' ? 'EVE 欧服吧' : 'EVE 吧',
      member_num: Number(meta?.member_num || 0),
      post_num: Number(meta?.post_num || 0),
      story_count: builtStories.filter((s) => s.forum === fname).length,
    }
  })

  const payload = {
    schemaVersion: 'eve-tieba-ranking-v1',
    formulaId: FORMULA_ID,
    formulaText: `综合热度 = 回复 × ${WEIGHTS.reply} + 点赞 × ${WEIGHTS.agree} + 收藏 × ${WEIGHTS.collect} + 浏览 × ${WEIGHTS.view}`,
    generatedAt: new Date().toISOString(),
    snapshotDate: siteConfig.snapshotDate,
    site: {
      name: siteConfig.name,
      siteEn: siteConfig.siteEn || 'EVE Tieba Ranking',
      subtitle: siteConfig.subtitle,
      description: siteConfig.description,
      footerIntro: siteConfig.footerIntro || '',
      githubUrl: siteConfig.githubUrl || '',
      feedback: siteConfig.feedback || undefined,
      friendLinks: siteConfig.friendLinks || [],
    },
    stats: {
      totalStories: builtStories.length,
      eveCount,
      serenityCount,
      seriesCount,
      totalReplies,
      totalViews,
    },
    forums,
    stories: builtStories,
  }

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true })
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2) + '\n', 'utf8')
  console.log(
    `[data:build] 生成 ${OUT_FILE} 成功：共 ${builtStories.length} 条故事（EVE吧 ${eveCount} / EVE欧服吧 ${serenityCount}）`,
  )
}

build()
