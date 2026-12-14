import { useEffect, useMemo, useState, type MouseEvent } from 'react'
import { ExternalLink, Smartphone } from 'lucide-react'
import type { StoryItem } from '../types'
import {
  getTiebaWebUrl,
  shouldAttemptTiebaApp,
  type DeviceEnv,
  type LinkOpenMode,
} from '../utils/tiebaLink'
import { BookCard } from './BookCard'

interface BookshelfGridProps {
  stories: StoryItem[]
  isMainRanking: boolean
  readSet: Set<number>
  deviceEnv: DeviceEnv
  openMode: LinkOpenMode
  onSelectStory: (story: StoryItem) => void
  onOpenTieba: (tid: number, event?: MouseEvent<HTMLAnchorElement>, storyTid?: number) => void
  onMarkRead: (storyTid: number) => void
}

function getShelfColumns(): number {
  if (typeof window === 'undefined') return 5
  const width = window.innerWidth
  if (width >= 1280) return 5
  if (width >= 1024) return 4
  if (width >= 640) return 3
  return 2
}

export function useShelfColumns(): number {
  const [columns, setColumns] = useState<number>(getShelfColumns)

  useEffect(() => {
    const queries = [
      window.matchMedia('(min-width: 1280px)'),
      window.matchMedia('(min-width: 1024px)'),
      window.matchMedia('(min-width: 640px)'),
    ]

    const sync = () => {
      setColumns(getShelfColumns())
    }

    sync()
    for (const mq of queries) {
      mq.addEventListener('change', sync)
    }
    return () => {
      for (const mq of queries) {
        mq.removeEventListener('change', sync)
      }
    }
  }, [])

  return columns
}

export function BookshelfGrid({
  stories,
  isMainRanking,
  readSet,
  deviceEnv,
  openMode,
  onSelectStory,
  onOpenTieba,
  onMarkRead,
}: BookshelfGridProps) {
  const columns = useShelfColumns()
  const useAppLabel = shouldAttemptTiebaApp(openMode, deviceEnv)

  const rows = useMemo(() => {
    const result: StoryItem[][] = []
    for (let i = 0; i < stories.length; i += columns) {
      result.push(stories.slice(i, i + columns))
    }
    return result
  }, [stories, columns])

  const gridStyle = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }

  return (
    <section
      className="space-y-6 sm:space-y-8"
      aria-label="EVE 贴吧故事书架"
    >
      {rows.map((row, rowIndex) => (
        <div key={row[0]?.id ?? rowIndex} className="bookshelf-tier">
          {/* Books Standing on the Shelf Deck */}
          <div
            className="relative z-10 grid items-end gap-x-3.5 px-2.5 pt-2.5 sm:gap-x-5 sm:px-5 sm:pt-3 lg:gap-x-6 lg:px-6 xl:gap-x-7"
            style={gridStyle}
          >
            {row.map((story, colIdx) => {
              const displayRank = rowIndex * columns + colIdx + 1
              return (
                <BookCard
                  key={story.id}
                  story={story}
                  displayRank={displayRank}
                  isMainRanking={isMainRanking}
                  isRead={readSet.has(story.tid)}
                  onSelectStory={onSelectStory}
                />
              )
            })}
          </div>

          {/* Physical 3D Shelf Plank: Top Deck + Front Fascia with Aligned Catalog Plates */}
          <div className="relative -mt-[4px] sm:-mt-[5px]">
            <div aria-hidden="true" className="bookshelf-deck w-full" />
            <div className="bookshelf-fascia px-2.5 py-1.5 sm:px-5 sm:py-2 lg:px-6">
              <div
                className="grid items-center gap-x-3.5 sm:gap-x-5 lg:gap-x-6 xl:gap-x-7"
                style={gridStyle}
              >
                {row.map((story) => (
                  <div
                    key={story.id}
                    className="shelf-plate flex min-w-0 items-center justify-between gap-1.5 rounded-[3px] px-2 py-1 text-[10.5px] sm:px-2.5 sm:text-[11px] leading-none"
                  >
                    <span
                      className="tabular-nums truncate font-mono opacity-85"
                      title={`发帖日期：${story.createDate} · 楼主：${story.author}`}
                    >
                      {story.createDate}
                    </span>
                    <a
                      href={getTiebaWebUrl(story.tid)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => onOpenTieba(story.tid, e, story.tid)}
                      onAuxClick={(e) => {
                        if (e.button === 1) onMarkRead(story.tid)
                      }}
                      aria-label={`打开《${story.displayTitle}》原帖`}
                      title={useAppLabel ? '使用贴吧 App 阅读原帖' : '前往百度贴吧阅读原帖'}
                      className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-amber-900 hover:text-amber-700 dark:text-sky-300 dark:hover:text-amber-300 transition-colors whitespace-nowrap"
                    >
                      <span>原帖</span>
                      {useAppLabel ? (
                        <Smartphone className="h-3 w-3 shrink-0" aria-hidden="true" />
                      ) : (
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      )}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ))}
    </section>
  )
}
