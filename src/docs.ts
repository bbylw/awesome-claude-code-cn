import { sectionCount, type CategorySection, type ResourceRow } from './data'
import { buildLatest, getSummary } from './summary'
import { getSections } from './sections'
import { card, el, initLenis, markCurrent, observeReveals, scrollToTarget, wireChrome, wireMenu } from './common'
import './style.css'

/** Line up: desktop sidebar (fixed) + mobile horizontal strip, both list every category. */
function navLink(s: CategorySection, className: string): HTMLAnchorElement {
  const a = el('a', className, s.cnName)
  a.href = `#${s.slug}`
  a.dataset.target = s.slug
  a.appendChild(el('small', '', String(sectionCount(s))))
  return a
}

function renderSideNav(sections: CategorySection[]) {
  const side = document.getElementById('doc-side-nav')
  if (side) {
    const latest = el('a', 'doc-side-link', '最新添加')
    latest.href = '#latest-section'
    latest.dataset.target = 'latest-section'
    side.appendChild(latest)
    for (const s of sections) side.appendChild(navLink(s, 'doc-side-link'))
  }
  const strip = document.getElementById('doc-strip-nav')
  if (strip) {
    const latest = el('a', 'doc-strip-link', '最新添加')
    latest.href = '#latest-section'
    latest.dataset.target = 'latest-section'
    strip.appendChild(latest)
    for (const s of sections) strip.appendChild(navLink(s, 'doc-strip-link'))
  }
}

function renderMobileMenu(sections: CategorySection[]) {
  const host = document.getElementById('mobile-nav')
  if (!host) return
  const home = el('a', 'mobile-nav-docs', '← 返回首页')
  home.href = 'index.html'
  host.appendChild(home)
  for (const s of sections) {
    const a = el('a', '', s.cnName)
    a.href = `#${s.slug}`
    a.dataset.target = s.slug
    a.appendChild(el('span', 'nav-count', String(sectionCount(s))))
    host.appendChild(a)
  }
}

function renderLatest() {
  const host = document.getElementById('latest')
  if (!host) return
  buildLatest(6).forEach((row, i) => {
    host.appendChild(card(row, `delay-${(i % 4) + 1}`))
  })
}

function renderSections(sections: CategorySection[]) {
  const main = document.getElementById('sections')
  if (!main) return
  const fragment = document.createDocumentFragment()
  sections.forEach((section, idx) => {
    const sec = el('section', 'cat-section')
    sec.id = section.slug
    sec.dataset.categorySection = section.slug
    const container = el('div', 'doc-container')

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

/** Scroll spy: light up the current category in sidebar and mobile strip. */
function wireSpy() {
  const sideLinks = [...document.querySelectorAll<HTMLAnchorElement>('.doc-side-link')]
  const stripLinks = [...document.querySelectorAll<HTMLAnchorElement>('.doc-strip-link')]
  const setActive = (id: string) => {
    for (const l of sideLinks) l.classList.toggle('active', l.dataset.target === id)
    markCurrent(sideLinks, id)
    markCurrent(stripLinks, id)
    for (const l of stripLinks) {
      const on = l.dataset.target === id
      l.classList.toggle('active', on)
      if (on) l.scrollIntoView({ block: 'nearest', inline: 'center' })
    }
  }
  const probe = () => {
    const line = window.scrollY + 200
    let current = ''
    document.querySelectorAll<HTMLElement>('#latest-section, [data-category-section]').forEach((s) => {
      if (s.offsetTop <= line) current = s.id
    })
    if (current) setActive(current)
  }
  let ticking = false
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        ticking = false
        probe()
      })
    },
    { passive: true },
  )
  probe()
}

function wireSearch() {
  const input = document.getElementById('search') as HTMLInputElement | null
  const resultInfo = document.getElementById('search-result')
  const clearBtn = document.getElementById('search-clear') as HTMLButtonElement | null
  if (!input) return

  // Cache every card once; filtering then never re-reads the DOM for text.
  const cards = [...document.querySelectorAll<HTMLElement>('[data-search]')].map((node) => ({
    node,
    hay: node.dataset.search ?? '',
  }))
  const sections = [...document.querySelectorAll<HTMLElement>('[data-category-section]')]
  const subHeads = [...document.querySelectorAll<HTMLElement>('.subcat-title')]
  const latestSection = document.getElementById('latest-section')

  let debounce = 0
  const apply = () => {
    const q = input.value.trim().toLowerCase()
    const terms = q.split(/\s+/).filter(Boolean)
    let hits = 0
    for (const { node, hay } of cards) {
      const hit = terms.length === 0 || terms.every((t) => hay.includes(t))
      node.style.display = hit ? '' : 'none'
      if (hit && q) hits++
    }
    for (const sec of sections) {
      if (!q) {
        sec.style.display = ''
        continue
      }
      sec.style.display = sec.querySelector('[data-search]:not([style*="none"])') ? '' : 'none'
    }
    // Hide subcategory headings that lost all their cards.
    for (const head of subHeads) {
      if (!q) {
        head.style.display = ''
        continue
      }
      let sib = head.nextElementSibling
      let any = false
      while (sib && !sib.classList.contains('subcat-title')) {
        if (sib.querySelector?.('[data-search]:not([style*="none"])')) { any = true; break }
        sib = sib.nextElementSibling
      }
      head.style.display = any ? '' : 'none'
    }
    if (latestSection) latestSection.style.display = q ? 'none' : ''
    if (resultInfo) resultInfo.textContent = q ? `找到 ${hits} 项` : ''
    if (clearBtn) clearBtn.hidden = !q
    const empty = document.getElementById('search-empty')
    if (empty) empty.hidden = !(q && hits === 0)
    // Keep the query in the URL so a search can be shared or refreshed.
    const url = q ? `?q=${encodeURIComponent(input.value.trim())}` : location.pathname
    history.replaceState(null, '', url)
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

  // Restore a query from the URL (?q=技能) on load.
  const initial = new URLSearchParams(location.search).get('q')
  if (initial) {
    input.value = initial
    apply()
  }
}

function initDeepLink() {
  const hash = window.location.hash
  if (!hash || hash === '#') return
  requestAnimationFrame(() => {
    const target = document.querySelector(hash)
    if (target) scrollToTarget(target as Element)
  })
}

function init() {
  const sections = getSections()
  renderSideNav(sections)
  renderMobileMenu(sections)
  renderLatest()
  renderSections(sections)
  const summary = getSummary()
  const footerCount = document.getElementById('footer-count')
  if (footerCount) footerCount.textContent = `共 ${summary.total} 项资源 · ${sections.length} 个分类`
  initLenis()
  wireMenu()
  wireChrome()
  wireSpy()
  observeReveals()
  wireSearch()
  initDeepLink()
}

init()
