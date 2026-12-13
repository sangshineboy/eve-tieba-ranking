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

function ensureBuilt() {
  if (fs.existsSync(DIST_INDEX)) return true

  console.log('[EVE 贴吧榜] 未检测到构建产物 dist/index.html，正在自动执行构建…')
  const pm = detectPkgManager()
  if (!pm) {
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

function resolveFilePath(urlPath) {
  let cleanPath = decodeURIComponent((urlPath || '/').split('?')[0])
  if (cleanPath === '/' || cleanPath === '') {
    cleanPath = '/index.html'
  }
  const normalized = path.normalize(cleanPath).replace(/^(\.\.[/\\])+/, '')
  let candidate = path.join(DIST_DIR, normalized)
  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    candidate = path.join(candidate, 'index.html')
  }
  if (!candidate.startsWith(DIST_DIR)) {
    return null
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
    fs.createReadStream(filePath).pipe(res)
  })

  server.listen(PORT, HOST, () => {
    console.log('====================================================')
    console.log(`  EVE 贴吧榜已启动：${BASE_URL}`)
    console.log('  关闭本命令行窗口即可停止本地服务。')
    console.log('====================================================')
    openBrowser(BASE_URL)
  })
}

main()
