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

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

export function isValidDateStr(value) {
  return typeof value === 'string' && ISO_DATE_RE.test(value)
}

function toNonNegInt(value) {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.floor(n)
}

function toOptionalNonNegInt(value) {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0) return null
  return Math.floor(n)
}

export function isDetailThreadRecord(record) {
  if (!record || typeof record !== 'object') return false
  if (record._hasDetailCreateDate) return true
  if (toOptionalNonNegInt(record.collect_num) !== null) return true
  if (record.author_preview) return true
  if (
    Array.isArray(record.sources) &&
    record.sources.some((src) => src === 'manual_tid' || String(src).startsWith('get_posts'))
  ) {
    return true
  }
  return false
}

export function mergeForumMeta(prev, next) {
  if (!next || !next.fname) return prev ? { ...prev } : null
  const nextMember = toNonNegInt(next.member_num)
  const nextPost = toNonNegInt(next.post_num)
  return {
    fname: next.fname,
    member_num: nextMember > 0 ? nextMember : toNonNegInt(prev?.member_num),
    post_num: nextPost > 0 ? nextPost : toNonNegInt(prev?.post_num),
  }
}

function pickCreateDate(prev, next) {
  const prevDate = isValidDateStr(prev.create_date) ? prev.create_date : ''
  const nextDate = isValidDateStr(next.create_date) ? next.create_date : ''
  const prevDetail = Boolean(prevDate) && isDetailThreadRecord(prev)
  const nextDetail = Boolean(nextDate) && isDetailThreadRecord(next)

  if (prevDetail && !nextDetail) {
    return { create_date: prevDate, _hasDetailCreateDate: true }
  }
  if (nextDetail && !prevDetail) {
    return { create_date: nextDate, _hasDetailCreateDate: true }
  }
  const chosen =
    prevDate && nextDate ? (prevDate < nextDate ? prevDate : nextDate) : prevDate || nextDate || ''
  return {
    create_date: chosen,
    _hasDetailCreateDate: Boolean(chosen) && (prevDetail || nextDetail),
  }
}

function pickLastDate(prevDateRaw, nextDateRaw) {
  const prevDate = isValidDateStr(prevDateRaw) ? prevDateRaw : ''
  const nextDate = isValidDateStr(nextDateRaw) ? nextDateRaw : ''
  return prevDate && nextDate
    ? nextDate > prevDate
      ? nextDate
      : prevDate
    : nextDate || prevDate || ''
}

function normalizeFinalLastDate(lastDateRaw, createDate) {
  const lastDate = isValidDateStr(lastDateRaw) ? lastDateRaw : ''
  if (!lastDate) return createDate
  if (createDate && lastDate < createDate) return createDate
  return lastDate
}

function mergeCollectNum(prevVal, nextVal) {
  const prevNum = toOptionalNonNegInt(prevVal)
  const nextNum = toOptionalNonNegInt(nextVal)
  if (prevNum !== null && nextNum !== null) {
    return Math.max(prevNum, nextNum)
  }
  return nextNum ?? prevNum ?? null
}

function mergeAuthor(prevAuthor, nextAuthor) {
  const showName =
    nextAuthor?.show_name ||
    prevAuthor?.show_name ||
    nextAuthor?.user_name ||
    prevAuthor?.user_name ||
    ''
  const userName = nextAuthor?.user_name || prevAuthor?.user_name || ''
  const level = Math.max(toNonNegInt(prevAuthor?.level), toNonNegInt(nextAuthor?.level))
  return {
    ...(prevAuthor || {}),
    ...(nextAuthor || {}),
    show_name: showName,
    user_name: userName,
    level,
  }
}

export function mergeThreadRecord(prev, next) {
  if (!prev) {
    const createDate = isValidDateStr(next.create_date) ? next.create_date : ''
    return {
      ...next,
      tid: Number(next.tid),
      fname: next.fname || 'eve',
      title: next.title || '',
      author: mergeAuthor(null, next.author),
      is_good: Boolean(next.is_good),
      reply_num: toNonNegInt(next.reply_num),
      agree: toNonNegInt(next.agree),
      view_num: toNonNegInt(next.view_num),
      share_num: toNonNegInt(next.share_num),
      collect_num: toOptionalNonNegInt(next.collect_num),
      create_date: createDate,
      last_date: pickLastDate('', next.last_date),
      _hasDetailCreateDate: Boolean(createDate) && isDetailThreadRecord(next),
    }
  }

  const { create_date: createDate, _hasDetailCreateDate } = pickCreateDate(prev, next)
  return {
    ...prev,
    ...next,
    tid: Number(next.tid || prev.tid),
    fname: next.fname || prev.fname || 'eve',
    title: next.title || prev.title || '',
    author: mergeAuthor(prev.author, next.author),
    is_good: Boolean(prev.is_good || next.is_good),
    reply_num: Math.max(toNonNegInt(prev.reply_num), toNonNegInt(next.reply_num)),
    agree: Math.max(toNonNegInt(prev.agree), toNonNegInt(next.agree)),
    view_num: Math.max(toNonNegInt(prev.view_num), toNonNegInt(next.view_num)),
    share_num: Math.max(toNonNegInt(prev.share_num), toNonNegInt(next.share_num)),
    collect_num: mergeCollectNum(prev.collect_num, next.collect_num),
    create_date: createDate,
    last_date: pickLastDate(prev.last_date, next.last_date),
    _hasDetailCreateDate,
  }
}

export function sortSnapshotEntries(entries) {
  return [...entries].sort((a, b) => {
    const aTime = typeof a.data?.fetched_at === 'string' ? a.data.fetched_at : ''
    const bTime = typeof b.data?.fetched_at === 'string' ? b.data.fetched_at : ''
    if (aTime && bTime && aTime !== bTime) {
      return aTime.localeCompare(bTime)
    }
    return a.fileName.localeCompare(b.fileName)
  })
}

export function normalizeForumKey(fname) {
  if (fname === 'eve欧服') return 'eve欧服'
  return 'eve'
}

export function sanitizePublicText(text) {
  if (typeof text !== 'string' || !text) return ''
  return text
    .replace(/开发商\s*ccp(?![A-Za-z0-9])/gi, 'EVE开发商')
    .replace(/(?<![A-Za-z0-9])ccp(?![A-Za-z0-9])/gi, 'EVE开发商')
    .replace(/(?<![A-Za-z0-9])pla\s*军团/gi, '蜜蜂中文军团')
    .replace(/(?<![A-Za-z0-9])pla(?![A-Za-z0-9])/gi, '蜜蜂中文团')
}

export function sanitizePublicThread(raw) {
  const createDate = isValidDateStr(raw.create_date) ? raw.create_date : ''
  const lastDate = normalizeFinalLastDate(raw.last_date, createDate)
  return {
    tid: Number(raw.tid),
    fname: raw.fname || 'eve',
    title: sanitizePublicText(raw.title || ''),
    author: {
      show_name: raw.author?.show_name || raw.author?.user_name || '匿名飞行员',
      level: toNonNegInt(raw.author?.level),
    },
    is_good: Boolean(raw.is_good),
    reply_num: toNonNegInt(raw.reply_num),
    agree: toNonNegInt(raw.agree),
    collect_num: toNonNegInt(raw.collect_num),
    view_num: toNonNegInt(raw.view_num),
    share_num: toNonNegInt(raw.share_num),
    create_date: createDate,
    last_date: lastDate,
  }
}

export function build() {
  const siteConfig = readJson(path.join(DATA_DIR, 'site-config.json'))
  const editorial = readJson(path.join(DATA_DIR, 'editorial.json'))

  const threadMap = new Map()
  const forumMetaMap = new Map()

  // 1. 若本地工作区存在原始快照目录（已加入 .gitignore），按抓取时间正序从快照重建指标，避免旧 public-metrics 粘滞
  let loadedLocalSnapshot = false
  if (fs.existsSync(SNAPSHOTS_DIR)) {
    const snapshotEntries = sortSnapshotEntries(
      fs
        .readdirSync(SNAPSHOTS_DIR)
        .filter((name) => name.endsWith('.json'))
        .map((fileName) => ({
          fileName,
          data: readJson(path.join(SNAPSHOTS_DIR, fileName)),
        })),
    )

    for (const { data: snap } of snapshotEntries) {
      loadedLocalSnapshot = true
      for (const f of snap.forums || []) {
        if (!f?.fname) continue
        const merged = mergeForumMeta(forumMetaMap.get(f.fname), f)
        if (merged) forumMetaMap.set(f.fname, merged)
      }
      for (const t of snap.threads || []) {
        if (!t?.tid) continue
        const tid = Number(t.tid)
        threadMap.set(tid, mergeThreadRecord(threadMap.get(tid), t))
      }
    }
  }

  // 2. 公开仓库/CI 无本地快照时读取 public-metrics.json；有本地快照时仅补齐快照中缺失的贴吧或 tid
  if (fs.existsSync(PUBLIC_METRICS_FILE)) {
    const pub = readJson(PUBLIC_METRICS_FILE)
    for (const f of pub.forums || []) {
      if (!f?.fname) continue
      const existing = forumMetaMap.get(f.fname)
      if (!loadedLocalSnapshot || !existing) {
        const merged = mergeForumMeta(existing, f)
        if (merged) forumMetaMap.set(f.fname, merged)
      } else if (existing.member_num === 0 || existing.post_num === 0) {
        forumMetaMap.set(f.fname, {
          fname: existing.fname,
          member_num: existing.member_num || toNonNegInt(f.member_num),
          post_num: existing.post_num || toNonNegInt(f.post_num),
        })
      }
    }
    for (const t of pub.threads || []) {
      if (!t?.tid) continue
      const tid = Number(t.tid)
      if (!loadedLocalSnapshot || !threadMap.has(tid)) {
        threadMap.set(tid, mergeThreadRecord(threadMap.get(tid), t))
      }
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
    const createDate = isValidDateStr(raw.create_date) ? raw.create_date : '2020-01-01'
    const lastDate = normalizeFinalLastDate(raw.last_date, createDate)
    const year = Number(createDate.slice(0, 4)) || 2020

    builtStories.push({
      rank: 0,
      id: entry.id,
      tid: Number(entry.tid),
      title: sanitizePublicText(raw.title || ''),
      displayTitle: sanitizePublicText(entry.displayTitle || raw.title || ''),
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
    formulaText: `原帖综合热度 = 原帖回复 × ${WEIGHTS.reply} + 原帖点赞 × ${WEIGHTS.agree} + 原帖收藏 × ${WEIGHTS.collect} + 原帖浏览 × ${WEIGHTS.view}`,
    generatedAt: new Date().toISOString(),
    snapshotDate: siteConfig.snapshotDate,
    site: {
      name: siteConfig.name,
      siteEn: siteConfig.siteEn || 'Xinghai Notes · Story List',
      subtitle: siteConfig.subtitle,
      description: siteConfig.description,
      footerIntro: siteConfig.footerIntro || '',
      githubUrl: siteConfig.githubUrl || '',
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

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)
if (isDirectRun) {
  build()
}
