import { useRef } from 'react'
import { BarChart3, Info, MessageSquareWarning, Users } from 'lucide-react'
import type { SiteFeedbackConfig } from '../types'
import { SiteDialog } from './SiteDialog'

interface SiteNoticesProps {
  feedback?: SiteFeedbackConfig
  githubFeedbackHref?: string
}

export function SiteNotices({ feedback, githubFeedbackHref }: SiteNoticesProps) {
  const aboutDialog = useRef<HTMLDialogElement>(null)
  const feedbackDialog = useRef<HTMLDialogElement>(null)
  const hasFeedback = Boolean(feedback?.qqGroup || githubFeedbackHref)

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => aboutDialog.current?.showModal()}
        className="cursor-pointer hover:text-[var(--accent-primary)] transition-colors"
      >
        关于这个网站
      </button>

      {hasFeedback && (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => feedbackDialog.current?.showModal()}
          className="cursor-pointer hover:text-[var(--accent-primary)] transition-colors"
        >
          纠错与展示反馈
        </button>
      )}

      <SiteDialog
        ref={aboutDialog}
        title="关于这个网站"
        icon={<Info aria-hidden="true" className="size-5 shrink-0 text-[var(--accent-primary)]" />}
      >
        <div className="space-y-4 px-4 py-5 text-sm leading-relaxed text-[var(--text-secondary)] sm:px-5">
          <section className="space-y-1">
            <h3 className="font-semibold text-[var(--text-primary)]">建站初衷</h3>
            <p>
              EVE 贴吧榜是玩家独立维护的非官方、非营利项目。我们想把散落在 EVE 吧与 EVE 欧服吧里的经典故事、战报与军团往事整理成清晰书单，让新老飞行员更容易找到值得一读的好帖，把阅读与互动还给原帖和原作者。
            </p>
          </section>
          <section className="space-y-1">
            <h3 className="font-semibold text-[var(--text-primary)]">站点做什么</h3>
            <p>
              本站仅提供公开数据快照、透明综合热度排行、原创简短剧情梗概与双端智能跳转（桌面端跳贴吧网页版，手机端自动尝试唤起百度贴吧 App）。完整阅读、点赞、评论和支持作者请前往百度贴吧原帖，不提供全文镜像搬运，原帖内容权利归各自权利人所有。
            </p>
          </section>
          <section className="space-y-1">
            <h3 className="font-semibold text-[var(--text-primary)]">版权与适当引用</h3>
            <p>
              《中华人民共和国著作权法》第二十四条规定，为介绍、评论作品或说明问题，可以在符合法定条件时适当引用已发表作品。引用应标明作者与作品名，避免妨碍原作的正常使用或不合理地损害权利人的合法权益。
            </p>
            <a
              href="https://www.ncac.gov.cn/xxfb/flfg/flfg_532/202103/t20210309_50530.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-xs text-[var(--accent-secondary)] underline underline-offset-4 hover:opacity-85"
            >
              查阅著作权法原文
            </a>
          </section>
          <form method="dialog" className="flex justify-end">
            <button
              type="submit"
              className="min-h-10 cursor-pointer rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] px-4 text-xs sm:text-sm font-semibold text-[var(--accent-primary)] hover:opacity-90 transition-opacity"
            >
              了解了
            </button>
          </form>
        </div>
      </SiteDialog>

      {hasFeedback && (
        <SiteDialog
          ref={feedbackDialog}
          title="纠错与展示反馈"
          icon={
            <MessageSquareWarning
              aria-hidden="true"
              className="size-5 shrink-0 text-[var(--accent-primary)]"
            />
          }
        >
          <div className="space-y-4 px-4 py-5 text-sm leading-relaxed text-[var(--text-secondary)] sm:px-5">
            <p>
              投稿未收录的经典 EVE 贴吧故事、反馈失效原帖、纠错梗概，或申请隐藏/调整某条帖子展示时，请附上贴吧帖子 ID（<code className="rounded bg-[var(--bg-surface-muted)] px-1 py-0.5 text-xs">tid</code>）或原帖链接，并说明希望如何处理。
            </p>

            {feedback?.qqGroup && (
              <section className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-quote)] p-3.5">
                <h3 className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                  <Users aria-hidden="true" className="size-4 shrink-0 text-[var(--accent-secondary)]" />
                  <span>QQ 群反馈与投稿</span>
                </h3>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="whitespace-nowrap text-xs sm:text-sm">
                    群号{' '}
                    <span className="font-mono font-semibold text-[var(--text-primary)] select-all">
                      {feedback.qqGroup.number}
                    </span>
                  </p>
                  <a
                    href={feedback.qqGroup.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 shrink-0 items-center rounded-lg border border-[var(--accent-secondary)]/40 bg-[var(--accent-secondary-soft)] px-3 text-xs font-semibold text-[var(--accent-secondary)] hover:opacity-90 transition-opacity"
                  >
                    加入 QQ 群
                  </a>
                </div>
              </section>
            )}

            {githubFeedbackHref && (
              <p className="text-xs text-[var(--text-muted)]">
                也可在{' '}
                <a
                  href={githubFeedbackHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--accent-secondary)] underline underline-offset-4 hover:opacity-85"
                >
                  GitHub Issues 留言
                </a>
                。反馈内容会公开展示，请注意隐去私人信息。
              </p>
            )}
          </div>
        </SiteDialog>
      )}
    </>
  )
}

export function VisitorStatsNotice() {
  const statsDialog = useRef<HTMLDialogElement>(null)

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => statsDialog.current?.showModal()}
        className="whitespace-nowrap cursor-pointer text-xs text-[var(--text-muted)] underline decoration-[var(--border-strong)] underline-offset-4 hover:text-[var(--accent-primary)] hover:decoration-[var(--accent-primary)] transition-colors"
      >
        访问统计说明
      </button>

      <SiteDialog
        ref={statsDialog}
        title="访问统计说明"
        icon={<BarChart3 aria-hidden="true" className="size-5 shrink-0 text-[var(--accent-secondary)]" />}
      >
        <div className="space-y-4 px-4 py-5 text-sm leading-relaxed text-[var(--text-secondary)] sm:px-5">
          <p>
            页脚展示今日访问量、总访问量和总访问人数，今日数据按北京时间（UTC+8）划分。
          </p>
          <p>
            正式站点仅在页面前台可见时按 30 分钟冷却间隔上报一次匿名计数（首次访问或跨北京时间零点触发），本地通过浏览器存储去重，冷却期内仅做只读查询；请求不携带 Cookie 或 Referer，也不记录可识别个人身份的信息。本地预览环境仅作只读展示，不向线上写入测试计数。
          </p>
        </div>
      </SiteDialog>
    </>
  )
}
