import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { isDistStale, resolveFilePath } from './serve-dist.mjs'
import { splitBookTitle } from '../src/constants.ts'
import {
  detectDeviceEnv,
  getTiebaAnchorProps,
  getTiebaAndroidIntentUrl,
  getTiebaAppSchemeUrl,
  getTiebaWebUrl,
  shouldAttemptTiebaApp,
} from '../src/utils/tiebaLink.ts'

test('resolveFilePath handles index, malformed URI encoding, null bytes, and traversal safely', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'eve-tieba-serve-'))
  try {
    const distDir = path.join(tmpRoot, 'dist')
    const siblingDir = path.join(tmpRoot, 'dist-secret')
    fs.mkdirSync(path.join(distDir, 'sub'), { recursive: true })
    fs.mkdirSync(siblingDir, { recursive: true })
    fs.writeFileSync(path.join(distDir, 'index.html'), '<h1>ok</h1>')
    fs.writeFileSync(path.join(distDir, 'sub', 'index.html'), '<h1>sub</h1>')
    fs.writeFileSync(path.join(siblingDir, 'leak.txt'), 'secret')

    assert.equal(resolveFilePath('/', distDir), path.join(distDir, 'index.html'))
    assert.equal(resolveFilePath('/sub', distDir), path.join(distDir, 'sub', 'index.html'))
    assert.equal(resolveFilePath('/%E0', distDir), null)
    assert.equal(resolveFilePath('/%ZZ', distDir), null)
    assert.equal(resolveFilePath('/index.html%00', distDir), null)
    assert.equal(resolveFilePath('/../dist-secret/leak.txt', distDir), null)
    assert.equal(resolveFilePath('../dist-secret/leak.txt', distDir), null)
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true })
  }
})

test('isDistStale detects missing dist or inputs newer than dist outputs', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'eve-tieba-stale-'))
  try {
    fs.mkdirSync(path.join(tmpRoot, 'src'), { recursive: true })
    fs.mkdirSync(path.join(tmpRoot, 'public', 'data'), { recursive: true })
    fs.mkdirSync(path.join(tmpRoot, 'dist', 'data'), { recursive: true })

    const srcFile = path.join(tmpRoot, 'src', 'App.tsx')
    const pubRanking = path.join(tmpRoot, 'public', 'data', 'ranking.json')
    const distIndex = path.join(tmpRoot, 'dist', 'index.html')
    const distRanking = path.join(tmpRoot, 'dist', 'data', 'ranking.json')

    fs.writeFileSync(srcFile, 'export {}')
    fs.writeFileSync(pubRanking, '{}')
    assert.equal(isDistStale(tmpRoot), true)

    fs.writeFileSync(distIndex, '<!doctype html>')
    fs.writeFileSync(distRanking, '{}')
    const tOld = new Date(Date.now() - 10_000)
    const tNew = new Date(Date.now() - 2_000)
    fs.utimesSync(srcFile, tOld, tOld)
    fs.utimesSync(pubRanking, tOld, tOld)
    fs.utimesSync(distIndex, tNew, tNew)
    fs.utimesSync(distRanking, tNew, tNew)
    assert.equal(isDistStale(tmpRoot), false)

    const tLatest = new Date(Date.now())
    fs.utimesSync(pubRanking, tLatest, tLatest)
    assert.equal(isDistStale(tmpRoot), true)
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true })
  }
})

test('detectDeviceEnv distinguishes independent QQ Browser from in-app QQ and desktop', () => {
  const qqBrowserUa =
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/116.0.0.0 MQQBrowser/14.2 Mobile Safari/537.36'
  const qqInAppUa =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 QQ/8.9.58.615'
  const wechatUa =
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 MicroMessenger/8.0.48'
  const desktopUa =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'

  const qqBrowserEnv = detectDeviceEnv(qqBrowserUa)
  assert.equal(qqBrowserEnv.isMobile, true)
  assert.equal(qqBrowserEnv.isInAppBrowser, false)
  assert.equal(shouldAttemptTiebaApp('app', qqBrowserEnv), true)
  assert.equal(shouldAttemptTiebaApp('web', qqBrowserEnv), false)

  const qqInAppEnv = detectDeviceEnv(qqInAppUa)
  assert.equal(qqInAppEnv.isMobile, true)
  assert.equal(qqInAppEnv.isInAppBrowser, true)
  assert.equal(shouldAttemptTiebaApp('app', qqInAppEnv), false)

  const wechatEnv = detectDeviceEnv(wechatUa)
  assert.equal(wechatEnv.isInAppBrowser, true)
  assert.equal(shouldAttemptTiebaApp('app', wechatEnv), false)

  const desktopEnv = detectDeviceEnv(desktopUa)
  assert.equal(desktopEnv.isMobile, false)
  assert.equal(desktopEnv.supportsAndroidIntent, false)
  assert.equal(shouldAttemptTiebaApp('app', desktopEnv), false)
})

test('getTiebaAnchorProps selects native Android intent, iOS scheme, or web URL properly', () => {
  const androidChromeUa =
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
  const iosSafariUa =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
  const qqBrowserUa =
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/116.0.0.0 MQQBrowser/14.2 Mobile Safari/537.36'
  const desktopUa =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

  const tid = 3734525806

  const androidChromeEnv = detectDeviceEnv(androidChromeUa)
  assert.equal(androidChromeEnv.supportsAndroidIntent, true)
  assert.equal(shouldAttemptTiebaApp('auto', androidChromeEnv), false)
  const androidProps = getTiebaAnchorProps(tid, 'app', androidChromeEnv)
  assert.equal(androidProps.strategy, 'android-intent')
  assert.equal(androidProps.href, getTiebaAndroidIntentUrl(tid))
  assert.equal(androidProps.target, undefined)
  assert.match(androidProps.href, /^intent:\/\/unidispatch\/pb\?tid=3734525806&kz=3734525806#Intent;/)
  assert.match(androidProps.href, /scheme=com\.baidu\.tieba;package=com\.baidu\.tieba;/)
  assert.match(androidProps.href, /S\.browser_fallback_url=https%3A%2F%2Ftieba\.baidu\.com%2Fp%2F3734525806;end$/)

  const androidWebProps = getTiebaAnchorProps(tid, 'web', androidChromeEnv)
  assert.equal(androidWebProps.strategy, 'web')
  assert.equal(androidWebProps.href, getTiebaWebUrl(tid))
  assert.equal(androidWebProps.target, '_blank')

  const iosEnv = detectDeviceEnv(iosSafariUa)
  assert.equal(iosEnv.supportsAndroidIntent, false)
  const iosProps = getTiebaAnchorProps(tid, 'app', iosEnv)
  assert.equal(iosProps.strategy, 'scheme')
  assert.equal(iosProps.href, getTiebaAppSchemeUrl(tid))
  assert.equal(iosProps.target, undefined)

  const qqBrowserEnv = detectDeviceEnv(qqBrowserUa)
  assert.equal(qqBrowserEnv.supportsAndroidIntent, false)
  const qqProps = getTiebaAnchorProps(tid, 'app', qqBrowserEnv)
  assert.equal(qqProps.strategy, 'scheme')
  assert.equal(qqProps.href, getTiebaAppSchemeUrl(tid))

  const desktopEnv = detectDeviceEnv(desktopUa)
  const desktopProps = getTiebaAnchorProps(tid, 'app', desktopEnv)
  assert.equal(desktopProps.strategy, 'web')
  assert.equal(desktopProps.href, getTiebaWebUrl(tid))
  assert.equal(desktopProps.target, '_blank')
})

test('splitBookTitle splits colon, book quotes, question mark, series parens, and fallback cleanly', () => {
  assert.deepEqual(
    splitBookTitle({ displayTitle: '旗舰商人的十二个故事：在星海里做买卖，也听故事' }),
    { main: '旗舰商人的十二个故事', sub: '在星海里做买卖，也听故事' },
  )
  assert.deepEqual(splitBookTitle({ displayTitle: '同人长篇小说：《光锥之内是命运》' }), {
    main: '《光锥之内是命运》',
    sub: '同人长篇小说',
  })
  assert.deepEqual(
    splitBookTitle({ displayTitle: '2008 年的 EVE 长什么样？一块硬盘留下的老照片' }),
    { main: '2008 年的 EVE 长什么样？', sub: '一块硬盘留下的老照片' },
  )
  assert.deepEqual(
    splitBookTitle({
      displayTitle: '斐德克联盟（FDK）灭灯始末与真相复盘（三帖合辑）',
      highlights: ['三帖串联十年老盟 FDK 落幕与反思'],
    }),
    { main: '斐德克联盟（FDK）灭灯始末与真相复盘', sub: '三帖串联十年老盟 FDK 落幕与反思' },
  )
  assert.deepEqual(
    splitBookTitle({
      displayTitle: 'EVE 欧服华人势力发展简史',
      highlights: ['欧服华人势力全景时间线'],
    }),
    { main: 'EVE 欧服华人势力发展简史', sub: '欧服华人势力全景时间线' },
  )
})
