const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const apiBase = import.meta.env.VITE_VISITOR_API_URL
const localApiBase = 'http://127.0.0.1:4331'
const officialOrigin = (
  import.meta.env.VITE_OFFICIAL_ORIGIN || 'https://tieba.xn--eve-0i3e503eduh.top'
).replace(/\/+$/, '')
const isOfficialCustomDomain = location.origin === officialOrigin
const isOfficialGithubPages =
  location.origin === 'https://sangshineboy.github.io' &&
  location.pathname.startsWith('/eve-tieba-ranking')
const isOfficial = isOfficialCustomDomain || isOfficialGithubPages
const vercountEndpoint = 'https://events.vercount.one/api/v2/log'
const site = 'tieba'
const countSelector = '[data-eve-visitor-counts]'
const reportCooldownMs = 30 * 60 * 1000
const lastReportKey = 'eve-tieba-visitor-last-report-v1'
const uvRecordedKey = 'eve-tieba-visitor-uv-v1'
const dayKey = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10)

try {
  localStorage.removeItem('eve-privacy-choice-v2')
  localStorage.removeItem('eve-visitor-id-v1')
} catch {
  // Browsers can block local storage.
}
for (const name of [
  'eve_tieba_visitor',
  'vercount_uv_' + location.host.replace(/[^a-zA-Z0-9_-]/g, '_'),
]) {
  document.cookie = name + '=; Path=/; Max-Age=0; SameSite=Lax'
}

let counts = null
let loading = false
let memoryLastReport = null
let memoryUvRecorded = false

function readLastReport() {
  let stored = null
  try {
    const raw = localStorage.getItem(lastReportKey)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed.day === 'string' && Number.isFinite(parsed.ts)) {
        stored = { day: parsed.day, ts: parsed.ts }
      }
    }
  } catch {
    // Ignore storage read/parse errors and rely on in-memory fallback.
  }
  if (!stored) return memoryLastReport
  if (!memoryLastReport) return stored
  return stored.ts >= memoryLastReport.ts ? stored : memoryLastReport
}

function saveLastReport(day, ts) {
  memoryLastReport = { day, ts }
  try {
    localStorage.setItem(lastReportKey, JSON.stringify(memoryLastReport))
  } catch {
    // Keep in-memory fallback when localStorage is unavailable.
  }
}

function hasRecordedUv() {
  if (memoryUvRecorded) return true
  try {
    if (localStorage.getItem(uvRecordedKey) === '1') {
      memoryUvRecorded = true
      return true
    }
  } catch {
    // Ignore storage errors.
  }
  return false
}

function markUvRecorded() {
  memoryUvRecorded = true
  try {
    localStorage.setItem(uvRecordedKey, '1')
  } catch {
    // Keep in-memory fallback when localStorage is unavailable.
  }
}

function shouldReportVercount(day, now) {
  const last = readLastReport()
  if (!last) return true
  if (last.day !== day) return true
  return now - last.ts >= reportCooldownMs
}

function renderCounts() {
  const format = (value, unit) =>
    value == null ? '—' : `${value.toLocaleString('zh-CN')} ${unit}`
  const metrics = [
    `今日访问量 ${format(counts?.todayViews, '次')}`,
    `总访问量 ${format(counts?.totalViews, '次')}`,
    `总访问人数 ${format(counts?.total, '人')}`,
  ]
  document.querySelectorAll(countSelector).forEach((element) => {
    if (
      element.children.length === metrics.length &&
      metrics.every((text, index) => element.children[index].textContent === text)
    ) {
      return
    }
    element.replaceChildren(
      ...metrics.map((text) => {
        const metric = document.createElement('span')
        metric.className = 'whitespace-nowrap'
        metric.textContent = text
        return metric
      }),
    )
  })
}

function validCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : null
}

async function readJson(endpoint) {
  const response = await fetch(endpoint, {
    method: 'GET',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) throw new Error('Visitor statistics unavailable')
  return response.json()
}

async function readConfiguredCounts(base, day) {
  const data = await readJson(base.replace(/\/+$/, '') + '/api/v1/visitors/' + site)
  return {
    day,
    todayViews: data?.day === day ? validCount(data.todayViews) : null,
    totalViews: validCount(data?.totalViews),
    total: validCount(data?.total),
  }
}

function parseVercountResult(result, day) {
  if (result?.status !== 'success') throw new Error('Vercount statistics unavailable')
  return {
    day,
    todayViews: validCount(result.data?.page_pv),
    totalViews: validCount(result.data?.site_pv),
    total: validCount(result.data?.site_uv),
  }
}

async function readVercount(day) {
  const endpoint = new URL(vercountEndpoint)
  endpoint.searchParams.set('url', `${officialOrigin}/daily/${day}`)
  const result = await readJson(endpoint)
  return parseVercountResult(result, day)
}

async function postVercount(day, isNewUv) {
  const response = await fetch(vercountEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url: `${officialOrigin}/daily/${day}`,
      isNewUv,
    }),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) throw new Error('Vercount report failed')
  const result = await response.json()
  return parseVercountResult(result, day)
}

async function fetchVercount(day) {
  if (isOfficial && !document.hidden && shouldReportVercount(day, Date.now())) {
    const isNewUv = !hasRecordedUv()
    try {
      const result = await postVercount(day, isNewUv)
      saveLastReport(day, Date.now())
      if (isNewUv) markUvRecorded()
      return result
    } catch {
      // Fall back to read-only GET when POST fails.
    }
  }
  return readVercount(day)
}

async function updateCounts({ force = false } = {}) {
  const day = dayKey()
  if (loading || !/^https?:$/.test(location.protocol)) return
  if (!force && counts?.day === day) return

  const readers = []
  if (isLoopback) readers.push(() => readConfiguredCounts(localApiBase, day))
  if (apiBase && (!isLoopback || apiBase.replace(/\/+$/, '') !== localApiBase)) {
    readers.push(() => readConfiguredCounts(apiBase, day))
  }
  if (isLoopback) {
    readers.push(() => readVercount(day))
  } else if (!apiBase && isOfficial) {
    readers.push(() => fetchVercount(day))
  }

  if (readers.length === 0) return

  loading = true
  try {
    for (const read of readers) {
      try {
        const result = await read()
        if (
          [result.todayViews, result.totalViews, result.total].some((value) => value !== null)
        ) {
          if (day === dayKey()) counts = result
          break
        }
      } catch {
        // Try the next configured source, if available.
      }
    }
  } finally {
    loading = false
    renderCounts()
    if (day !== dayKey()) void updateCounts({ force: true })
  }
}

let lastDay = dayKey()
setInterval(() => {
  const day = dayKey()
  if (day === lastDay) return
  lastDay = day
  counts = null
  renderCounts()
  void updateCounts({ force: true })
}, 30000)

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) void updateCounts({ force: true })
})

new MutationObserver((records) => {
  if (
    records.some((record) =>
      Array.from(record.addedNodes).some(
        (node) =>
          node instanceof Element &&
          (node.matches(countSelector) || node.querySelector(countSelector)),
      ),
    )
  ) {
    renderCounts()
  }
}).observe(document.body, { childList: true, subtree: true })

renderCounts()
void updateCounts()
