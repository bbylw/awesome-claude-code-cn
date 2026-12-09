import { buildLatest, buildSections, sectionCount, totalActive, type CategorySection } from './data'
import { card, el, initLenis, observeReveals, wireChrome, wireMenu } from './common'
import './style.css'

/** The drawer lists top categories, then a link to the docs page. */
function renderMobileNav(sections: CategorySection[]) {
  const host = document.getElementById('mobile-nav')
  if (!host) return
  const docs = el('a', 'mobile-nav-docs', '浏览全部资源 →')
  docs.href = 'docs.html'
  host.appendChild(docs)
  const first = sections.slice(0, 8)
  for (const s of first) {
    const a = el('a', '', s.cnName)
    a.href = `docs.html#${s.slug}`
    a.appendChild(el('span', 'nav-count', String(sectionCount(s))))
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

function renderStats(sections: CategorySection[]) {
  const total = document.getElementById('stat-total')
  if (total) total.textContent = String(totalActive())
  const cats = document.getElementById('stat-cats')
  if (cats) cats.textContent = String(sections.length)
  const footerCount = document.getElementById('footer-count')
  if (footerCount) footerCount.textContent = `共 ${totalActive()} 项资源 · ${sections.length} 个分类`
}

/** Show only the latest six resources; the full list is on docs.html. */
function renderLatest() {
  const host = document.getElementById('latest')
  if (!host) return
  buildLatest(6).forEach((row, i) => {
    host.appendChild(card(row, `delay-${(i % 4) + 1}`))
  })
  const svgHost = document.getElementById('recent-svg')
  if (svgHost) {
    const img = el('img', 'ticker-img')
    img.src = `${import.meta.env.BASE_URL}assets/recently-added.svg`
    img.alt = '最新添加的资源'
    img.loading = 'lazy'
    img.decoding = 'async'
    svgHost.appendChild(img)
  }
}

/** Overview of all 24 categories. Each tile links to that category on docs.html. */
function renderCategories(sections: CategorySection[]) {
  const host = document.getElementById('cat-overview')
  if (!host) return
  sections.forEach((s, idx) => {
    const tile = el('a', 'cat-tile reveal')
    tile.href = `docs.html#${s.slug}`
    const idxEl = el('span', 'cat-tile-index', String(idx + 1).padStart(2, '0'))
    tile.appendChild(idxEl)
    const body = el('span', 'cat-tile-body')
    body.appendChild(el('strong', '', s.cnName))
    body.appendChild(el('small', '', s.name))
    tile.appendChild(body)
    tile.appendChild(el('span', 'cat-tile-count', `${sectionCount(s)} 项`))
    tile.appendChild(el('span', 'cat-tile-arrow', '→'))
    host.appendChild(tile)
  })
}

function init() {
  const sections = buildSections()
  renderMobileNav(sections)
  renderTicker()
  renderStats(sections)
  renderLatest()
  renderCategories(sections)
  initLenis()
  wireMenu()
  wireChrome()
  observeReveals()
}

init()
