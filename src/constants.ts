import type { StoryCategory, StoryFormat, StoryStatus } from './types'

export interface CategoryTheme {
  label: string
  shortLabel: string
  badgeClass: string
  darkBadgeClass: string
  dotClass: string
  spineClass: string
  coverClass: string
  accentTextClass: string
  ruleClass: string
  sealClass: string
}

export const CATEGORY_META: Record<StoryCategory, CategoryTheme> = {
  history: {
    label: '星海编年',
    shortLabel: '编年史',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    darkBadgeClass: 'dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    dotClass: 'bg-amber-600 dark:bg-amber-400',
    spineClass: 'bg-amber-800 dark:bg-amber-700/90',
    coverClass:
      'bg-[#fbf6ea] border-[#e6d7b9] hover:border-amber-600/60 dark:bg-[#191612] dark:border-amber-500/25 dark:hover:border-amber-400/55',
    accentTextClass: 'text-amber-900 dark:text-amber-300',
    ruleClass: 'bg-amber-600/70 dark:bg-amber-400/70',
    sealClass:
      'bg-amber-900/8 text-amber-900/85 border-amber-800/15 dark:bg-amber-400/12 dark:text-amber-200 dark:border-amber-400/20',
  },
  memoir: {
    label: '个人与军团',
    shortLabel: '回忆录',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    darkBadgeClass: 'dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
    dotClass: 'bg-sky-600 dark:bg-sky-400',
    spineClass: 'bg-sky-800 dark:bg-sky-700/90',
    coverClass:
      'bg-[#f2f7fb] border-[#cddde9] hover:border-sky-600/60 dark:bg-[#111924] dark:border-sky-500/25 dark:hover:border-sky-400/55',
    accentTextClass: 'text-sky-900 dark:text-sky-300',
    ruleClass: 'bg-sky-600/70 dark:bg-sky-400/70',
    sealClass:
      'bg-sky-900/8 text-sky-900/85 border-sky-800/15 dark:bg-sky-400/12 dark:text-sky-200 dark:border-sky-400/20',
  },
  warfare: {
    label: '史诗战报',
    shortLabel: '战报',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    darkBadgeClass: 'dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
    dotClass: 'bg-rose-600 dark:bg-rose-400',
    spineClass: 'bg-rose-900 dark:bg-rose-800/90',
    coverClass:
      'bg-[#fcf3f3] border-[#ebd2d5] hover:border-rose-600/60 dark:bg-[#1c1317] dark:border-rose-500/25 dark:hover:border-rose-400/55',
    accentTextClass: 'text-rose-900 dark:text-rose-300',
    ruleClass: 'bg-rose-700/70 dark:bg-rose-400/70',
    sealClass:
      'bg-rose-900/8 text-rose-900/85 border-rose-800/15 dark:bg-rose-400/12 dark:text-rose-200 dark:border-rose-400/20',
  },
  drama: {
    label: '联盟吃瓜',
    shortLabel: '吃瓜',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
    darkBadgeClass: 'dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30',
    dotClass: 'bg-purple-600 dark:bg-purple-400',
    spineClass: 'bg-purple-900 dark:bg-purple-800/90',
    coverClass:
      'bg-[#f8f4fc] border-[#dfd2ec] hover:border-purple-600/60 dark:bg-[#181322] dark:border-purple-500/25 dark:hover:border-purple-400/55',
    accentTextClass: 'text-purple-900 dark:text-purple-300',
    ruleClass: 'bg-purple-700/70 dark:bg-purple-400/70',
    sealClass:
      'bg-purple-900/8 text-purple-900/85 border-purple-800/15 dark:bg-purple-400/12 dark:text-purple-200 dark:border-purple-400/20',
  },
  culture: {
    label: '人物与吧史',
    shortLabel: '人物/吧史',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    darkBadgeClass: 'dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    dotClass: 'bg-emerald-600 dark:bg-emerald-400',
    spineClass: 'bg-emerald-800 dark:bg-emerald-700/90',
    coverClass:
      'bg-[#f2f8f5] border-[#cde1d7] hover:border-emerald-600/60 dark:bg-[#101c18] dark:border-emerald-500/25 dark:hover:border-emerald-400/55',
    accentTextClass: 'text-emerald-900 dark:text-emerald-300',
    ruleClass: 'bg-emerald-700/70 dark:bg-emerald-400/70',
    sealClass:
      'bg-emerald-900/8 text-emerald-900/85 border-emerald-800/15 dark:bg-emerald-400/12 dark:text-emerald-200 dark:border-emerald-400/20',
  },
}

export const FORMAT_LABEL: Record<StoryFormat, string> = {
  'long-text': '纯文长篇',
  'image-story': '长图/图文',
  series: '多帖合辑',
  interview: '访谈纪实',
}

export const STATUS_LABEL: Record<StoryStatus, string> = {
  ongoing: '持续连载',
  classic: '经典口碑',
  archived: '历史档案',
}

export type SortKey = 'heat' | 'reply' | 'agree' | 'collect' | 'newest' | 'oldest'

export const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: 'heat', label: '综合热度' },
  { key: 'reply', label: '回复最多' },
  { key: 'agree', label: '点赞最高' },
  { key: 'collect', label: '收藏最多' },
  { key: 'newest', label: '最新发布' },
  { key: 'oldest', label: '最早发布' },
]

export function formatCompactNumber(num: number): string {
  if (num >= 10000) {
    const val = num / 10000
    return `${val >= 10 ? val.toFixed(1) : val.toFixed(2)}万`
  }
  return num.toLocaleString('zh-CN')
}

export function splitBookTitle(story: {
  displayTitle: string
  highlights?: string[]
}): { main: string; sub: string } {
  const raw = story.displayTitle.trim()
  const fallbackSub = story.highlights?.[0]?.trim() || ''

  const colonIdx = raw.indexOf('：')
  if (colonIdx >= 4 && colonIdx <= raw.length - 3) {
    const left = raw.slice(0, colonIdx).trim()
    const right = raw.slice(colonIdx + 1).trim()
    if (/^《[^》]+》$/.test(right) && left.length <= 10) {
      return { main: right, sub: left }
    }
    return { main: left, sub: right }
  }

  const dashIdx = raw.indexOf('——')
  if (dashIdx >= 4 && dashIdx <= raw.length - 3) {
    return { main: raw.slice(0, dashIdx).trim(), sub: raw.slice(dashIdx + 2).trim() }
  }

  const qIdx = raw.indexOf('？')
  if (qIdx >= 5 && qIdx <= raw.length - 4) {
    return { main: raw.slice(0, qIdx + 1).trim(), sub: raw.slice(qIdx + 1).trim() }
  }

  const parenMatch = raw.match(/^(.{4,}?)（([^（）]{3,})）$/)
  if (parenMatch) {
    const inner = parenMatch[2].trim()
    const isSeriesTagOnly = /^[二两三四五六七八九十\d]+帖(合辑|串联)$/.test(inner)
    return {
      main: parenMatch[1].trim(),
      sub: isSeriesTagOnly ? fallbackSub || inner : inner,
    }
  }

  return { main: raw, sub: fallbackSub }
}
