import { buildLatest, getSummary } from './summary'
import type { CategorySummary } from './data'
import { card, el, initLenis, observeReveals, wireChrome, wireMenu } from './common'
import './style.css'

/** The drawer lists top categories, then a link to the docs page. */
function renderMobileNav(categories: CategorySummary[]) {
  const host = document.getElementById('mobile-nav')
  if (!host) return
  const docs = el('a', 'mobile-nav-docs', '浏览全部资源 →')
  docs.href = 'docs.html'
  host.appendChild(docs)
  for (const s of categories.slice(0, 8)) {
    const a = el('a', '', s.cnName)
    a.href = `docs.html#${s.slug}`
    a.appendChild(el('span', 'nav-count', String(s.count)))
    host.appendChild(a)
  }
}

function renderTicker() {
  const host = document.getElementById('hero-ticker')
  if (!host) return
  const img = el('img', 'ticker-img')
  img.src = `${import.meta.env.BASE_URL}assets/repo-ticker.svg`
  img.alt = 'GitHub 上精选的 Claude Code 项目'
  img.loading = 'lazy'
  img.decoding = 'async'
  host.appendChild(img)
}

function renderStats(total: number, categoryCount: number) {
  const totalEl = document.getElementById('stat-total')
  if (totalEl) totalEl.textContent = String(total)
  const cats = document.getElementById('stat-cats')
  if (cats) cats.textContent = String(categoryCount)
  const footerCount = document.getElementById('footer-count')
  if (footerCount) footerCount.textContent = `共 ${total} 项资源 · ${categoryCount} 个分类`
}

/** Show only the latest six resources; the full list is on docs.html. */
function renderLatest() {
  const host = document.getElementById('latest')
  if (!host) return
  buildLatest(6).forEach((row, i) => {
    host.appendChild(card(row, `delay-${(i % 4) + 1}`))
  })

}

/** Overview of all 24 categories. Each tile links to that category on docs.html. */
function renderCategories(categories: CategorySummary[]) {
  const host = document.getElementById('cat-overview')
  if (!host) return
  // 最多收录的分类排前面，落地页一眼看清哪里资源多（索引仍用原始顺序）。
  const sorted = categories
    .map((s, idx) => ({ s, idx }))
    .sort((a, b) => b.s.count - a.s.count || a.idx - b.idx)
  sorted.forEach(({ s }, rank) => {
    const tile = el('a', 'cat-tile reveal')
    tile.href = `docs.html#${s.slug}`
    const idxEl = el('span', 'cat-tile-index', String(rank + 1).padStart(2, '0'))
    tile.appendChild(idxEl)
    const body = el('span', 'cat-tile-body')
    body.appendChild(el('strong', '', s.cnName))
    body.appendChild(el('small', '', s.name))
    tile.appendChild(body)
    tile.appendChild(el('span', 'cat-tile-count', `${s.count} 项`))
    tile.appendChild(el('span', 'cat-tile-arrow', '→'))
    host.appendChild(tile)
  })
}

function wireLandingSearch() {
  const input = document.getElementById('landing-q') as HTMLInputElement | null
  const goBtn = document.getElementById('landing-go') as HTMLButtonElement | null
  if (!input) return
  const go = () => {
    const q = input.value.trim()
    location.href = q ? `docs.html?q=${encodeURIComponent(q)}` : 'docs.html'
  }
  goBtn?.addEventListener('click', go)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      go()
    }
  })
}

function init() {
  const summary = getSummary()
  renderMobileNav(summary.categories)
  renderTicker()
  renderStats(summary.total, summary.categories.length)
  renderLatest()
  renderCategories(summary.categories)
  initLenis()
  wireMenu()
  wireChrome()
  observeReveals()
  wireLandingSearch()
}

init()
