import { useCallback, useRef, useState } from 'react'
import { Check, Copy, Info, Mail, MessageSquareWarning, Users } from 'lucide-react'
import {
  ABOUT_SITE_TEXT,
  CONTACT_EMAIL,
  GITHUB_REPO_URL,
  NOTICE_TITLE,
  QQ_GROUP_NUMBER,
  QQ_GROUP_URL,
} from '../config/siteCompliance'
import { SiteDialog } from './SiteDialog'

interface SiteNoticesProps {
  onShowFullNotice: () => void
}

export function SiteNotices({ onShowFullNotice }: SiteNoticesProps) {
  const aboutDialog = useRef<HTMLDialogElement>(null)
  const contactDialog = useRef<HTMLDialogElement>(null)
  const [copied, setCopied] = useState<'email' | 'qq' | null>(null)

  const copyText = useCallback(async (text: string, field: 'email' | 'qq') => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
      }
      setCopied(field)
    } catch {
      setCopied(null)
    }
  }, [])

  const githubIssueUrl = GITHUB_REPO_URL.trim()
    ? `${GITHUB_REPO_URL.trim().replace(/\/+$/, '')}/issues/new`
    : ''

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => aboutDialog.current?.showModal()}
        className="cursor-pointer hover:text-[var(--accent-primary)] transition-colors"
      >
        关于本站
      </button>
      <span aria-hidden="true" className="text-[var(--border-strong)]">
        ·
      </span>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={onShowFullNotice}
        className="cursor-pointer hover:text-[var(--accent-primary)] transition-colors"
      >
        {NOTICE_TITLE}
      </button>
      <span aria-hidden="true" className="text-[var(--border-strong)]">
        ·
      </span>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setCopied(null)
          contactDialog.current?.showModal()
        }}
        className="cursor-pointer hover:text-[var(--accent-primary)] transition-colors"
      >
        反馈与申诉
      </button>

      <SiteDialog
        ref={aboutDialog}
        title="关于本站"
        icon={<Info aria-hidden="true" className="size-5 shrink-0 text-[var(--accent-primary)]" />}
      >
        <div className="text-left space-y-4 px-4 py-5 text-sm leading-relaxed text-[var(--text-secondary)] sm:px-5">
          {ABOUT_SITE_TEXT.split('\n').map((paragraph) => (
            <p key={paragraph} className="break-words">
              {paragraph}
            </p>
          ))}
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

      <SiteDialog
        ref={contactDialog}
        title="反馈与申诉"
        subtitle="内容勘误、失效反馈与版权申诉"
        icon={<Mail aria-hidden="true" className="size-5 shrink-0 text-[var(--accent-primary)]" />}
        onClose={() => setCopied(null)}
      >
        <div className="space-y-3.5 px-4 py-5 text-sm leading-relaxed text-[var(--text-secondary)] sm:px-5">
          <p className="break-words">
            如发现内容有误、链接失效或涉及权利通知与版权申诉，请通过以下方式联系。
          </p>

          <section className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-quote)] p-3.5 sm:p-4">
            <h3 className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
              <Mail
                aria-hidden="true"
                className="size-4 shrink-0 text-[var(--accent-primary)]"
              />
              <span>电子邮箱（纠错与申诉首选）</span>
            </h3>
            <p className="break-all font-mono text-xs font-semibold text-[var(--text-primary)] select-all sm:text-sm">
              {CONTACT_EMAIL}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void copyText(CONTACT_EMAIL, 'email')}
                className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] px-3 text-xs font-semibold whitespace-nowrap text-[var(--accent-primary)] hover:opacity-90 transition-opacity"
              >
                {copied === 'email' ? (
                  <Check aria-hidden="true" className="size-3.5 shrink-0" />
                ) : (
                  <Copy aria-hidden="true" className="size-3.5 shrink-0" />
                )}
                <span>{copied === 'email' ? '已复制' : '复制邮箱'}</span>
              </button>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold whitespace-nowrap text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
              >
                <Mail aria-hidden="true" className="size-3.5 shrink-0" />
                <span>发送邮件</span>
              </a>
            </div>
            <p className="break-words text-[11px] leading-relaxed text-[var(--text-muted)]">
              涉及版权申诉或内容下架，请附权属证明与具体页面链接，核实后第一时间处理。
            </p>
          </section>

          <section className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-quote)] p-3.5 sm:p-4">
            <h3 className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
              <Users
                aria-hidden="true"
                className="size-4 shrink-0 text-[var(--accent-secondary)]"
              />
              <span>QQ 反馈群</span>
            </h3>
            <p className="break-words text-xs leading-relaxed text-[var(--text-secondary)]">
              用于反馈页面异常、链接失效或内容勘误（仅作站点维护反馈，群内禁止广告与违规内容）。
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <p className="whitespace-nowrap text-xs sm:text-sm">
                群号{' '}
                <span className="font-mono font-semibold text-[var(--text-primary)] select-all">
                  {QQ_GROUP_NUMBER}
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void copyText(QQ_GROUP_NUMBER, 'qq')}
                  className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold whitespace-nowrap text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
                >
                  {copied === 'qq' ? (
                    <Check aria-hidden="true" className="size-3.5 shrink-0" />
                  ) : (
                    <Copy aria-hidden="true" className="size-3.5 shrink-0" />
                  )}
                  <span>{copied === 'qq' ? '已复制' : '复制群号'}</span>
                </button>
                {QQ_GROUP_URL && (
                  <a
                    href={QQ_GROUP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 shrink-0 items-center rounded-lg border border-[var(--accent-secondary)]/40 bg-[var(--accent-secondary-soft)] px-3 text-xs font-semibold whitespace-nowrap text-[var(--accent-secondary)] hover:opacity-90 transition-opacity"
                  >
                    一键加群
                  </a>
                )}
              </div>
            </div>
          </section>

          {githubIssueUrl && (
            <section className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-quote)] p-3.5 sm:p-4">
              <h3 className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                <MessageSquareWarning
                  aria-hidden="true"
                  className="size-4 shrink-0 text-[var(--accent-primary)]"
                />
                <span>GitHub Issue</span>
              </h3>
              <p className="break-words text-xs leading-relaxed text-[var(--text-secondary)]">
                熟悉 GitHub 的访客可直接提交内容勘误、页面异常或改进建议。
              </p>
              <a
                href={githubIssueUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[var(--accent-secondary)]/40 bg-[var(--accent-secondary-soft)] px-3 text-center text-xs font-semibold whitespace-nowrap text-[var(--accent-secondary)] hover:opacity-90 transition-opacity"
              >
                前往 GitHub 提交 Issue
              </a>
            </section>
          )}

          <form method="dialog" className="flex justify-end">
            <button
              type="submit"
              className="min-h-10 cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors sm:text-sm"
            >
              关闭
            </button>
          </form>
        </div>
      </SiteDialog>
    </>
  )
}
