import Lenis from 'lenis'
import { buildLatest, buildSections, sectionCount, totalActive, type CategorySection, type ResourceRow } from './data'
import './style.css'

let lenis: Lenis | null = null

/** 吸顶区高度：顶部栏约 65px + 分类条约 59px，取 124px；由手动 scrollTo 的 offset 避开。 */
const ANCHOR_OFFSET = -124

const reducedMotionQuery = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null

function initLenis() {
  try {
    lenis = new Lenis({
      autoRaf: true,
      duration: 1.1,
      smoothWheel: true,
      // anchors 关闭：自动锚点会与 scroll-padding-top 叠加导致落点过低，改手动控制。
      anchors: false,
      allowNestedScroll: true,
    })
  } catch {
    lenis = null
  }
}

function scrollToTarget(target: number | string | Element) {
  const nearTop = typeof target === 'number' && target === 0
  if (reducedMotionQuery?.matches) {
    if (typeof target === 'number') window.scrollTo({ top: target })
    else {
      const elFound = typeof target === 'string' ? document.querySelector(target) : target
      if (elFound instanceof HTMLElement) window.scrollTo({ top: elFound.getBoundingClientRect().top + window.scrollY + ANCHOR_OFFSET })
    }
    return
  }
  if (lenis) {
    const opts = nearTop ? { duration: 1.1 } : { offset: ANCHOR_OFFSET, duration: 1.1 }
    lenis.scrollTo(target as never, opts)
  } else if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: 'smooth' })
  } else {
    const elFound = typeof target === 'string' ? document.querySelector(target) : target
    elFound?.scrollIntoView({ behavior: 'smooth' })
  }
}

/** 上游 Date Added 形如 2026-12-04:22-33-50，只显示日期部分。 */
function formatDate(raw: string): string {
  const m = raw.match(/^\d{4}-\d{2}-\d{2}/)
  return m ? m[0] : raw
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

function card(row: ResourceRow, delayClass = ''): HTMLElement {
  const wrap = el('article', `resource-card reveal ${delayClass}`.trim())
  wrap.dataset.search = `${row.name} ${row.authorName} ${row.description} ${row.categoryCn} ${row.subcategoryCn} ${row.category} ${row.subcategory}`.toLowerCase()

  const inner = row.link ? el('a', 'card-link-wrap') : el('div', 'card-link-wrap')
  if (row.link) {
    const a = inner as HTMLAnchorElement
    a.href = row.link
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    a.setAttribute('aria-label', `打开 ${row.name}（新窗口）`)
  }

  const tags = el('div', 'card-tags')
  if (row.subcategoryCn) tags.appendChild(el('span', 'tag tag-sub', row.subcategoryCn))
  tags.appendChild(el('span', 'tag tag-main', row.categoryCn || row.category))
  if (row.dateAdded) tags.appendChild(el('span', 'tag tag-date', formatDate(row.dateAdded)))
  inner.appendChild(tags)

  inner.appendChild(el('h3', 'resource-name', row.name))
  if (row.description) {
    inner.appendChild(el('p', 'resource-desc', row.description))
  }
  wrap.appendChild(inner)

  const foot = el('div', 'card-foot')
  if (row.authorName) {
    const authorLine = el('span', 'author-line')
    authorLine.appendChild(document.createTextNode('作者：'))
    if (row.authorLink) {
      const a = el('a', 'author-link', row.authorName)
      a.href = row.authorLink
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      authorLine.appendChild(a)
    } else {
      authorLine.appendChild(document.createTextNode(row.authorName))
    }
    foot.appendChild(authorLine)
  } else {
    foot.appendChild(el('span', '', row.categoryCn || row.category))
  }
  if (row.link) foot.appendChild(el('span', 'card-arrow', '打开 ↗'))
  wrap.appendChild(foot)
  return wrap
}

const TOP_NAV: Array<[string, string]> = [
  ['Start Here', '从这里开始'],
  ['Agent Orchestration', '智能体编排'],
  ['Skills', '技能'],
  ['Observability & Monitoring', '可观测性'],
  ['Status Lines', '状态栏'],
  ['Security', '安全'],
]

function appendNavLinks(host: HTMLElement | null, sections: CategorySection[], withCount: boolean) {
  if (!host) return
  const picked = TOP_NAV.map(([name, label]) => ({ section: sections.find((s) => s.name === name), label })).filter(
    (x) => x.section,
  )
  const items =
    picked.length > 0 ? picked : sections.slice(0, 6).map((s) => ({ section: s, label: s.cnName }))
  for (const { section: s, label } of items) {
    if (!s) continue
    const a = el('a', '', label)
    a.href = `#${s.slug}`
    if (withCount) a.appendChild(el('span', 'nav-count', String(sectionCount(s))))
    host.appendChild(a)
  }
}

function renderHeaderNav(sections: CategorySection[]) {
  appendNavLinks(document.getElementById('desktop-nav'), sections, false)
  appendNavLinks(document.getElementById('mobile-nav'), sections, true)
  const footerNav = document.getElementById('footer-nav')
  if (footerNav) {
    for (const s of sections) {
      const li = document.createElement('li')
      const a = el('a', '', s.cnName)
      a.href = `#${s.slug}`
      a.appendChild(el('small', '', String(sectionCount(s))))
      li.appendChild(a)
      footerNav.appendChild(li)
    }
  }
}

function renderCatNav(sections: CategorySection[]) {
  const host = document.getElementById('cat-nav')
  if (!host) return
  const latest = el('a', 'cat-link', '最新添加')
  latest.href = '#latest-section'
  latest.dataset.target = 'latest-section'
  host.appendChild(latest)
  for (const s of sections) {
    const a = el('a', 'cat-link', s.cnName)
    a.href = `#${s.slug}`
    a.dataset.target = s.slug
    a.appendChild(el('small', '', String(sectionCount(s))))
    host.appendChild(a)
  }
}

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

function renderSections(sections: CategorySection[]) {
  const main = document.getElementById('sections')
  if (!main) return
  const fragment = document.createDocumentFragment()
  sections.forEach((section, idx) => {
    const sec = el('section', 'cat-section')
    sec.id = section.slug
    sec.dataset.categorySection = section.slug
    const container = el('div', 'wrap')

    const head = el('div', 'cat-head')
    head.appendChild(el('span', 'cat-index', String(idx + 1).padStart(2, '0')))
    head.appendChild(el('h2', '', section.cnName))
    head.appendChild(el('span', 'cat-count', `共 ${sectionCount(section)} 项`))
    if (section.name !== section.cnName) head.appendChild(el('span', 'cat-en', section.name))
    container.appendChild(head)

    const addGrid = (rows: ResourceRow[]) => {
      if (rows.length === 0) return
      const grid = el('div', 'card-grid')
      rows.forEach((row, i) => grid.appendChild(card(row, `delay-${(i % 4) + 1}`)))
      container.appendChild(grid)
    }

    addGrid(section.resources)
    const renderSub = (subCnName: string, rows: ResourceRow[]) => {
      if (rows.length === 0) return
      container.appendChild(el('h3', 'subcat-title', subCnName))
      addGrid(rows)
    }
    for (const sub of section.subcategories) renderSub(sub.cnName, sub.resources)
    for (const sub of section.extraSubcategories) renderSub(sub.cnName, sub.resources)

    if (sectionCount(section) === 0) {
      container.appendChild(el('p', 'cat-empty', '（暂无条目）'))
    }
    sec.appendChild(container)
    fragment.appendChild(sec)
  })
  main.appendChild(fragment)
}

function renderHeroTicker() {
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

function wireMenu() {
  const toggle = document.getElementById('menu-toggle') as HTMLButtonElement | null
  const mobileMenu = document.getElementById('mobile-menu')
  const closeBtn = document.getElementById('close-menu') as HTMLButtonElement | null
  if (!toggle || !mobileMenu) return
  const backdrop = document.getElementById('menu-backdrop')
  const setOpen = (open: boolean) => {
    mobileMenu.classList.toggle('active', open)
    toggle.setAttribute('aria-expanded', String(open))
    mobileMenu.setAttribute('aria-hidden', String(!open))
    if (backdrop) backdrop.hidden = !open
    // 菜单打开时停住 Lenis，关闭后恢复；抽屉本身用 data-lenis-prevent 在 index.html 标注。
    if (lenis) {
      if (open) lenis.stop()
      else lenis.start()
    }
    if (open) closeBtn?.focus()
  }
  toggle.addEventListener('click', () => setOpen(true))
  closeBtn?.addEventListener('click', () => setOpen(false))
  document.getElementById('menu-backdrop')?.addEventListener('click', () => setOpen(false))
  mobileMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false))
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu.classList.contains('active')) {
      setOpen(false)
      toggle.focus()
    }
  })
  // 页内锚点手动用 Lenis scrollTo（带 offset 避开吸顶区）；点击时先关移动菜单，菜单打开时 Lenis 已 stop，需先 start。
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = (anchor as HTMLAnchorElement).getAttribute('href')
      if (!href || href.length === 1) return
      const target = document.querySelector(href)
      if (!target) return
      e.preventDefault()
      if (mobileMenu.classList.contains('active')) setOpen(false)
      scrollToTarget(target as Element)
      history.pushState(null, '', href)
    })
  })
}

function wireSpyAndBackTop() {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.cat-link')]
  const byId = new Map(links.map((l) => [l.dataset.target ?? '', l]))
  const setActive = (id: string) => {
    for (const l of links) l.classList.toggle('active', (l.dataset.target ?? '') === id)
    byId.get(id)?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }
  const spy = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setActive(entry.target.id)
      }
    },
    { rootMargin: '-25% 0px -65% 0px', threshold: 0 },
  )
  document.querySelectorAll<HTMLElement>('#latest-section, [data-category-section]').forEach((s) => spy.observe(s))

  const backTop = document.getElementById('back-top') as HTMLButtonElement | null
  const header = document.querySelector('.site-header')
  const progress = document.getElementById('scroll-progress')
  const onScroll = () => {
    const y = window.scrollY
    if (backTop) backTop.hidden = y < 700
    header?.classList.toggle('scrolled', y > 8)
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight
      progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
  backTop?.addEventListener('click', () => scrollToTarget(0))
}

function observeReveals() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const nodes = document.querySelectorAll('.reveal')
  if (reduced || !('IntersectionObserver' in window)) {
    nodes.forEach((n) => ((n as HTMLElement).style.opacity = '1'))
    return
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          ;(entry.target as HTMLElement).style.opacity = '1'
          observer.unobserve(entry.target)
        }
      }
    },
    { threshold: 0.06, rootMargin: '0px 0px -30px 0px' },
  )
  nodes.forEach((node) => {
    ;(node as HTMLElement).style.opacity = '0'
    observer.observe(node)
  })
  requestAnimationFrame(() => {
    document.querySelectorAll('.reveal').forEach((node) => {
      const r = (node as HTMLElement).getBoundingClientRect()
      if (r.top < window.innerHeight) (node as HTMLElement).style.opacity = '1'
    })
  })
}

function wireSearch() {
  const input = document.getElementById('search') as HTMLInputElement | null
  const resultInfo = document.getElementById('search-result')
  const clearBtn = document.getElementById('search-clear') as HTMLButtonElement | null
  if (!input) return
  let debounce = 0
  const apply = () => {
    const q = input.value.trim().toLowerCase()
    const terms = q.split(/\s+/).filter(Boolean)
    let hits = 0
    document.querySelectorAll<HTMLElement>('[data-search]').forEach((node) => {
      const hay = node.dataset.search ?? ''
      const hit = terms.length === 0 || terms.every((t) => hay.includes(t))
      node.style.display = hit ? '' : 'none'
      if (hit && q) hits++
    })
    document.querySelectorAll<HTMLElement>('[data-category-section]').forEach((sec) => {
      if (!q) {
        sec.style.display = ''
        return
      }
      const anyVisible = sec.querySelector('[data-search]:not([style*="none"])')
      sec.style.display = anyVisible ? '' : 'none'
    })
    if (resultInfo) resultInfo.textContent = q ? `找到 ${hits} 项` : ''
    if (clearBtn) clearBtn.hidden = !q
    const empty = document.getElementById('search-empty')
    if (empty) empty.hidden = !(q && hits === 0)
  }
  input.addEventListener('input', () => {
    window.clearTimeout(debounce)
    debounce = window.setTimeout(apply, 120)
  })
  const clearSearch = () => {
    input.value = ''
    apply()
    input.focus()
  }
  clearBtn?.addEventListener('click', clearSearch)
  document.getElementById('search-empty-clear')?.addEventListener('click', clearSearch)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && input.value) {
      input.value = ''
      apply()
    }
  })
}

function init() {
  const sections = buildSections()
  renderHeaderNav(sections)
  renderCatNav(sections)
  renderHeroTicker()
  renderStats(sections)
  renderLatest()
  renderSections(sections)
  initLenis()
  wireMenu()
  wireSpyAndBackTop()
  observeReveals()
  wireSearch()
  const heroDesc = document.getElementById('hero-desc')
  if (heroDesc) {
    heroDesc.textContent = `当前同步 ${totalActive()} 个上游活跃条目。一个精心策划的技能、智能体、插件、钩子和其他令人惊叹的工具列表，用于增强您的 Claude Code 工作流程。`
  }
}

init()
