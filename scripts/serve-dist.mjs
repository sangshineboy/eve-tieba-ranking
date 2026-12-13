import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn, spawnSync } from 'node:child_process'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')
const DIST_DIR = path.join(ROOT_DIR, 'dist')
const DIST_INDEX = path.join(DIST_DIR, 'index.html')
const DIST_RANKING = path.join(DIST_DIR, 'data', 'ranking.json')

const BUILD_WATCH_PATHS = [
  'index.html',
  'package.json',
  'vite.config.ts',
  'src',
  'public',
  'data/editorial.json',
  'data/public-metrics.json',
  'data/site-config.json',
  'data/snapshots',
  'scripts/build-data.mjs',
  'scripts/score.mjs',
]

const APP_ID = 'eve-tieba-ranking'
const HEALTH_PATH = '/__eve_tieba_ranking_health'
const HOST = '127.0.0.1'
const PORT = Number(process.env.PORT || 4181)
const BASE_URL = `http://${HOST}:${PORT}/`

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
}

function openBrowser(url) {
  if (process.env.NO_OPEN === '1') return
  if (process.platform === 'win32') {
    const child = spawn('cmd.exe', ['/c', 'start', '""', url], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    })
    child.unref()
  } else if (process.platform === 'darwin') {
    const child = spawn('open', [url], { detached: true, stdio: 'ignore' })
    child.unref()
  } else {
    const child = spawn('xdg-open', [url], { detached: true, stdio: 'ignore' })
    child.unref()
  }
}

function probeExistingServer() {
  return new Promise((resolve) => {
    const req = http.get(
      {
        hostname: HOST,
        port: PORT,
        path: HEALTH_PATH,
        timeout: 700,
      },
      (res) => {
        let body = ''
        res.setEncoding('utf8')
        res.on('data', (chunk) => {
          body += chunk
        })
        res.on('end', () => {
          try {
            const data = JSON.parse(body)
            if (res.statusCode === 200 && data?.app === APP_ID) {
              resolve('same-app')
              return
            }
          } catch {
            // ignore non-json response
          }
          resolve('other-service')
        })
      },
    )

    req.on('timeout', () => {
      req.destroy()
      resolve('other-service')
    })

    req.on('error', (err) => {
      if (err && err.code === 'ECONNREFUSED') {
        resolve('free')
      } else {
        resolve('other-service')
      }
    })
  })
}

function hasCommand(cmd) {
  const res = spawnSync(cmd, ['--version'], {
    cwd: ROOT_DIR,
    stdio: 'ignore',
    shell: true,
  })
  return res.status === 0
}

function detectPkgManager() {
  if (hasCommand('pnpm.cmd')) return 'pnpm.cmd'
  if (hasCommand('pnpm')) return 'pnpm'
  if (hasCommand('npm.cmd')) return 'npm.cmd'
  if (hasCommand('npm')) return 'npm'
  return null
}

function getLatestMtimeMs(targetPath) {
  if (!fs.existsSync(targetPath)) return 0
  const stat = fs.statSync(targetPath)
  if (stat.isFile()) return stat.mtimeMs
  if (!stat.isDirectory()) return 0

  let latest = 0
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    const childPath = path.join(targetPath, entry.name)
    const childMtime = entry.isDirectory()
      ? getLatestMtimeMs(childPath)
      : entry.isFile()
        ? fs.statSync(childPath).mtimeMs
        : 0
    if (childMtime > latest) latest = childMtime
  }
  return latest
}

export function isDistStale(rootDir = ROOT_DIR) {
  const distIndex = path.join(rootDir, 'dist', 'index.html')
  const distRanking = path.join(rootDir, 'dist', 'data', 'ranking.json')
  if (!fs.existsSync(distIndex) || !fs.existsSync(distRanking)) {
    return true
  }
  const builtMtime = Math.min(fs.statSync(distIndex).mtimeMs, fs.statSync(distRanking).mtimeMs)
  for (const relPath of BUILD_WATCH_PATHS) {
    const latest = getLatestMtimeMs(path.join(rootDir, relPath))
    if (latest > builtMtime) {
      return true
    }
  }
  return false
}

function ensureBuilt() {
  const hasExistingDist = fs.existsSync(DIST_INDEX) && fs.existsSync(DIST_RANKING)
  if (hasExistingDist && !isDistStale(ROOT_DIR)) return true

  console.log(
    hasExistingDist
      ? '[EVE 贴吧榜] 检测到源码或榜单数据已更新，正在自动重新构建…'
      : '[EVE 贴吧榜] 未检测到构建产物 dist/index.html，正在自动执行构建…',
  )
  const pm = detectPkgManager()
  if (!pm) {
    if (hasExistingDist) {
      console.warn('[警告] 未检测到 pnpm 或 npm，无法自动重新构建，将继续使用现有 dist/。')
      return true
    }
    console.error('[错误] 未检测到 pnpm 或 npm，请先安装 Node.js / pnpm 后重试。')
    return false
  }

  const nodeModulesDir = path.join(ROOT_DIR, 'node_modules')
  if (!fs.existsSync(nodeModulesDir)) {
    console.log(`[EVE 贴吧榜] 正在使用 ${pm} 安装依赖…`)
    const inst = spawnSync(pm, ['install'], {
      cwd: ROOT_DIR,
      stdio: 'inherit',
      shell: true,
    })
    if (inst.status !== 0) {
      console.error('[错误] 依赖安装失败。')
      return false
    }
  }

  const build = spawnSync(pm, ['run', 'build'], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    shell: true,
  })
  if (build.status !== 0 || !fs.existsSync(DIST_INDEX)) {
    console.error('[错误] 自动构建失败，请检查终端输出。')
    return false
  }
  return true
}

export function resolveFilePath(urlPath, distDir = DIST_DIR) {
  let cleanPath
  try {
    cleanPath = decodeURIComponent((urlPath || '/').split('?')[0])
  } catch {
    return null
  }
  if (cleanPath.includes('\0')) {
    return null
  }
  if (cleanPath === '/' || cleanPath === '') {
    cleanPath = '/index.html'
  }
  const normalized = path.normalize(cleanPath).replace(/^(\.\.[/\\])+/, '')
  const resolvedDist = path.resolve(distDir)
  let candidate = path.resolve(resolvedDist, normalized.replace(/^[/\\]+/, ''))
  const rel = path.relative(resolvedDist, candidate)
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    return null
  }
  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    candidate = path.join(candidate, 'index.html')
    const indexRel = path.relative(resolvedDist, candidate)
    if (indexRel.startsWith('..') || path.isAbsolute(indexRel)) {
      return null
    }
  }
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate
  }
  return null
}

async function main() {
  const status = await probeExistingServer()
  if (status === 'same-app') {
    console.log(`[EVE 贴吧榜] 检测到本地服务已在 ${BASE_URL} 运行，直接复用并打开浏览器…`)
    openBrowser(BASE_URL)
    return
  }

  if (status === 'other-service') {
    console.error(
      `[错误] 本地端口 ${PORT} 已被其他程序占用，可通过环境变量 PORT 指定其他端口重试。`,
    )
    process.exit(1)
  }

  if (!ensureBuilt()) {
    process.exit(1)
  }

  const server = http.createServer((req, res) => {
    const reqUrl = req.url || '/'
    if (reqUrl.split('?')[0] === HEALTH_PATH) {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      })
      res.end(JSON.stringify({ ok: true, app: APP_ID, port: PORT }))
      return
    }

    const filePath = resolveFilePath(reqUrl)
    if (!filePath) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('404 Not Found')
      return
    }

    const ext = path.extname(filePath).toLowerCase()
    const contentType = MIME_TYPES[ext] || 'application/octet-stream'
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': ext === '.html' || ext === '.json' ? 'no-cache' : 'public, max-age=3600',
    })
    const stream = fs.createReadStream(filePath)
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      }
      res.end('500 Internal Server Error')
    })
    stream.pipe(res)
  })

  server.listen(PORT, HOST, () => {
    console.log('====================================================')
    console.log(`  EVE 贴吧榜已启动：${BASE_URL}`)
    console.log('  关闭本命令行窗口即可停止本地服务。')
    console.log('====================================================')
    openBrowser(BASE_URL)
  })
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)
if (isDirectRun) {
  main()
}
