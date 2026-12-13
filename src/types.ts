export type ForumKey = 'eve' | 'eve欧服'

export type StoryCategory =
  | 'history'
  | 'memoir'
  | 'warfare'
  | 'drama'
  | 'culture'

export type StoryFormat = 'long-text' | 'image-story' | 'series' | 'interview'

export type StoryStatus = 'ongoing' | 'classic' | 'archived'

export interface RelatedPostLink {
  tid: number
  label: string
  title: string
  date: string
  note?: string
}

export interface TimelineBeat {
  date: string
  event: string
  source?: string
}

export interface StoryMetrics {
  reply_num: number
  agree: number
  collect_num: number
  view_num: number
  share_num: number
}

export interface ScoreBreakdown {
  reply: number
  agree: number
  collect: number
  view: number
}

export interface StoryItem {
  rank: number
  id: string
  tid: number
  title: string
  displayTitle: string
  forum: ForumKey
  forumLabel: string
  serverScope: '国服 / 晨曦' | '欧服 / 宁静' | '跨服通用'
  author: string
  authorLevel: number
  category: StoryCategory
  format: StoryFormat
  status: StoryStatus
  createDate: string
  lastDate: string
  year: number
  isGood: boolean
  summary: string
  quote?: string
  highlights: string[]
  tags: string[]
  readHint: string
  webUrl: string
  metrics: StoryMetrics
  heatScore: number
  scoreBreakdown: ScoreBreakdown
  scoreShares: ScoreBreakdown
  relatedPosts?: RelatedPostLink[]
  timeline?: TimelineBeat[]
  memeGuideRef?: {
    label: string
    url: string
  }
}

export interface ForumStat {
  fname: string
  label: string
  member_num: number
  post_num: number
  story_count: number
}

export interface FriendLinkItem {
  name: string
  label?: string
  url: string
  displayHost?: string
  tag?: string
  desc?: string
  note?: string
}

export interface SiteFeedbackConfig {
  qqGroup?: {
    number: string
    url: string
  }
}

export interface RankingPayload {
  schemaVersion: string
  formulaId: string
  formulaText: string
  generatedAt: string
  snapshotDate: string
  site: {
    name: string
    siteEn: string
    subtitle: string
    description: string
    footerIntro: string
    githubUrl?: string
    feedback?: SiteFeedbackConfig
    friendLinks: FriendLinkItem[]
  }
  stats: {
    totalStories: number
    eveCount: number
    serenityCount: number
    seriesCount: number
    totalReplies: number
    totalViews: number
  }
  forums: ForumStat[]
  stories: StoryItem[]
}
