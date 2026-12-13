/**
 * 百度贴吧双端智能跳转工具
 *
 * - 桌面网页端：直接在新标签页打开 https://tieba.baidu.com/p/<tid>
 * - 手机移动端：
 *   - 若在微信 / QQ / 微博 / 抖音内置浏览器（普遍拦截自定义 URL Scheme），直接跳转贴吧移动网页版，避免白屏或报错
 *   - 常规手机浏览器（Safari / Chrome / Edge / 系统浏览器等）：
 *     尝试唤起手机百度贴吧 App（com.baidu.tieba://unidispatch/pb?tid=<tid>&kz=<tid>），
 *     通过 visibilitychange / pagehide + 超时回退机制，未安装 App 或未接管时自动跳到贴吧移动网页版
 */

export type LinkOpenMode = 'auto' | 'web'

export interface DeviceEnv {
  isMobile: boolean
  isIOS: boolean
  isAndroid: boolean
  isInAppBrowser: boolean
  label: string
}

export function detectDeviceEnv(uaString?: string): DeviceEnv {
  const ua = uaString ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '')
  const isIOS = /iPhone|iPad|iPod/i.test(ua)
  const isAndroid = /Android/i.test(ua)
  const isMobile = isIOS || isAndroid || /Mobile|HarmonyOS|OpenHarmony/i.test(ua)
  const isInAppBrowser = /MicroMessenger|QQ\/|Weibo|ByteLocale|Aweme|TikTok/i.test(ua)

  let label = '桌面网页端 · 直达贴吧网页版'
  if (isMobile) {
    if (isInAppBrowser) {
      label = '移动内置浏览器 · 直达贴吧移动页'
    } else if (isIOS) {
      label = 'iOS 移动端 · 优先唤起贴吧 App'
    } else if (isAndroid) {
      label = 'Android 移动端 · 优先唤起贴吧 App'
    } else {
      label = '移动端 · 优先唤起贴吧 App'
    }
  }

  return { isMobile, isIOS, isAndroid, isInAppBrowser, label }
}

export function getTiebaWebUrl(tid: number): string {
  return `https://tieba.baidu.com/p/${tid}`
}

export function getTiebaAppSchemeUrl(tid: number): string {
  return `com.baidu.tieba://unidispatch/pb?tid=${tid}&kz=${tid}`
}

export function openTiebaThread(
  tid: number,
  options: {
    mode?: LinkOpenMode
    onStatus?: (message: string) => void
  } = {},
): 'web' | 'app-attempt' {
  const mode = options.mode ?? 'auto'
  const webUrl = getTiebaWebUrl(tid)
  const env = detectDeviceEnv()

  // 桌面端、用户手动锁定网页模式、或微信/QQ内置浏览器直接打开网页版
  if (mode === 'web' || !env.isMobile || env.isInAppBrowser) {
    window.open(webUrl, '_blank', 'noopener,noreferrer')
    if (env.isMobile && env.isInAppBrowser && mode === 'auto') {
      options.onStatus?.('内置浏览器不支持直接唤端，已为你打开贴吧移动页')
    }
    return 'web'
  }

  // 常规手机浏览器：尝试唤起百度贴吧 App，未唤起则自动回退到贴吧移动网页版
  const schemeUrl = getTiebaAppSchemeUrl(tid)
  let appOpened = false
  let fallbackTimer: number | null = null

  const cleanup = () => {
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer)
      fallbackTimer = null
    }
    document.removeEventListener('visibilitychange', onVisibilityChange)
    window.removeEventListener('pagehide', onLeave)
    window.removeEventListener('blur', onLeave)
  }

  const onLeave = () => {
    appOpened = true
    cleanup()
  }

  const onVisibilityChange = () => {
    if (document.hidden) {
      onLeave()
    }
  }

  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pagehide', onLeave)
  window.addEventListener('blur', onLeave)

  options.onStatus?.('正在尝试唤起手机百度贴吧 App…')
  window.location.href = schemeUrl

  fallbackTimer = window.setTimeout(() => {
    cleanup()
    if (!appOpened && !document.hidden) {
      options.onStatus?.('未检测到贴吧 App 响应，已自动跳转贴吧移动网页版')
      window.location.href = webUrl
    }
  }, 1350)

  return 'app-attempt'
}
