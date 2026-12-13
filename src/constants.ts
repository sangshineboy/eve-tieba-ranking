import type { StoryCategory, StoryFormat, StoryStatus } from './types'

export const CATEGORY_META: Record<
  StoryCategory,
  { label: string; shortLabel: string; badgeClass: string; darkBadgeClass: string }
> = {
  history: {
    label: '星海编年',
    shortLabel: '编年史',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    darkBadgeClass: 'dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
  memoir: {
    label: '个人与军团',
    shortLabel: '回忆录',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    darkBadgeClass: 'dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  },
  warfare: {
    label: '史诗战报',
    shortLabel: '战报',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    darkBadgeClass: 'dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  },
  drama: {
    label: '联盟吃瓜',
    shortLabel: '吃瓜',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
    darkBadgeClass: 'dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30',
  },
  culture: {
    label: '人物与吧史',
    shortLabel: '人物/吧史',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    darkBadgeClass: 'dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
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

export type SortKey = 'heat' | 'reply' | 'agree' | 'collect' | 'newest'

export const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: 'heat', label: '综合热度' },
  { key: 'reply', label: '回复最多' },
  { key: 'agree', label: '点赞最高' },
  { key: 'collect', label: '收藏最多' },
  { key: 'newest', label: '最新发布' },
]

export function formatCompactNumber(num: number): string {
  if (num >= 10000) {
    const val = num / 10000
    return `${val >= 10 ? val.toFixed(1) : val.toFixed(2)}万`
  }
  return num.toLocaleString('zh-CN')
}
