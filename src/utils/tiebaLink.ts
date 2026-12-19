/**
 * 百度贴吧双端智能跳转工具
 *
 * - 默认网页模式 / 桌面网页端/ 微信、QQ 等内置浏览器：
 *   直接在新标签页打开 https://tieba.baidu.com/p/<tid>
 * - 手动选择 App 后，Android Chrome / Edge（支持原生 intent://）：
 *   直接通过原生 <a href="intent://...#Intent;scheme=com.baidu.tieba;package=com.baidu.tieba;S.browser_fallback_url=...;end">
 *   触发，不调用 preventDefault()，也不做 1.35 秒强行 JS 回退，避免 Chrome 拦截或打断系统确认弹窗后落入贴吧移动页触发 APK 下载
 * - iOS Safari 及其他手机独立浏览器：
 *   通过原生 <a href="com.baidu.tieba://unidispatch/pb?tid=<tid>&kz=<tid>"> 直接唤起，
 *   取消强行超时重定向，若未离开页面则由 UI 提供「网页版打开 / 复制链接」手动兜底
 */

export type LinkOpenMode = 'app' | 'web'

export type TiebaLinkStrategy = 'web' | 'android-intent' | 'scheme'

export interface DeviceEnv {
  isMobile: boolean
  isIOS: boolean
  isAndroid: boolean
  isInAppBrowser: boolean
  supportsAndroidIntent: boolean
  label: string
}

export interface TiebaAnchorProps {
  href: string
  target?: '_blank'
  rel?: string
  strategy: TiebaLinkStrategy
}

const NON_INTENT_ANDROID_BROWSER_RE =
  /(?:UCBrowser|Quark|MQQBrowser|baiduboxapp|baidubrowser|SogouMobileBrowser|MiuiBrowser|HuaweiBrowser|HeyTapBrowser|VivoBrowser)/i

export function detectDeviceEnv(uaString?: string): DeviceEnv {
  const ua = uaString ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '')
  const isIOS = /iPhone|iPad|iPod/i.test(ua)
  const isAndroid = /Android/i.test(ua)
  const isMobile = isIOS || isAndroid || /Mobile|HarmonyOS|OpenHarmony/i.test(ua)
  const isInAppBrowser = /(?:MicroMessenger|\bQQ\/|Weibo|ByteLocale|Aweme|TikTok)/i.test(ua)
  const supportsAndroidIntent =
    isAndroid &&
    !isInAppBrowser &&
    /Chrome\/\d+/i.test(ua) &&
    !NON_INTENT_ANDROID_BROWSER_RE.test(ua)

  let label = '桌面网页端 · 直达贴吧网页版'
  if (isMobile) {
    if (isInAppBrowser) {
      label = '移动内置浏览器 · 直达贴吧移动页'
    } else if (isIOS) {
      label = 'iOS 移动端 · 优先唤起贴吧 App'
    } else if (supportsAndroidIntent) {
      label = 'Android Chrome · Intent 直唤贴吧 App'
    } else if (isAndroid) {
      label = 'Android 移动端 · 优先唤起贴吧 App'
    } else {
      label = '移动端 · 优先唤起贴吧 App'
    }
  }

  return { isMobile, isIOS, isAndroid, isInAppBrowser, supportsAndroidIntent, label }
}

export function getTiebaWebUrl(tid: number): string {
  return `https://tieba.baidu.com/p/${tid}`
}

export function getTiebaAppSchemeUrl(tid: number): string {
  return `com.baidu.tieba://unidispatch/pb?tid=${tid}&kz=${tid}`
}

export function getTiebaAndroidIntentUrl(tid: number): string {
  const fallback = encodeURIComponent(getTiebaWebUrl(tid))
  return `intent://unidispatch/pb?tid=${tid}&kz=${tid}#Intent;scheme=com.baidu.tieba;package=com.baidu.tieba;S.browser_fallback_url=${fallback};end`
}

export function shouldAttemptTiebaApp(mode: LinkOpenMode, env: DeviceEnv): boolean {
  return mode === 'app' && env.isMobile && !env.isInAppBrowser
}

export function getTiebaAnchorProps(
  tid: number,
  mode: LinkOpenMode,
  env: DeviceEnv,
): TiebaAnchorProps {
  if (!shouldAttemptTiebaApp(mode, env)) {
    return {
      href: getTiebaWebUrl(tid),
      target: '_blank',
      rel: 'noopener noreferrer',
      strategy: 'web',
    }
  }

  if (env.supportsAndroidIntent) {
    return {
      href: getTiebaAndroidIntentUrl(tid),
      strategy: 'android-intent',
    }
  }

  return {
    href: getTiebaAppSchemeUrl(tid),
    strategy: 'scheme',
  }
}

let activeAppWatchCleanup: (() => void) | null = null

/**
 * 监听移动端原生 <a> 唤端后页面是否成功切到后台；
 * 不再自动劫持跳转贴吧 H5（避免打断系统确认弹窗或落入下载页），
 * 若一段时间后仍停留在当前页，通过 onStillHere 回调提供手动兜底入口。
 */
export function watchTiebaAppLaunch(options: {
  onStatus?: (message: string) => void
  onStillHere?: () => void
  timeoutMs?: number
}): void {
  activeAppWatchCleanup?.()

  let leftPage = false
  let timer: number | null = null

  const cleanup = () => {
    if (timer !== null) {
      window.clearTimeout(timer)
      timer = null
    }
    document.removeEventListener('visibilitychange', onVisibilityChange)
    window.removeEventListener('pagehide', onLeave)
    if (activeAppWatchCleanup === cleanup) {
      activeAppWatchCleanup = null
    }
  }

  const onLeave = () => {
    leftPage = true
    cleanup()
  }

  const onVisibilityChange = () => {
    if (document.hidden) {
      onLeave()
    }
  }

  activeAppWatchCleanup = cleanup
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pagehide', onLeave)

  options.onStatus?.('正在唤起手机百度贴吧 App…')

  timer = window.setTimeout(() => {
    cleanup()
    if (!leftPage && !document.hidden) {
      options.onStillHere?.()
    }
  }, options.timeoutMs ?? 1800)
}
